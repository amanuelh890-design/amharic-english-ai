import asyncio
import base64
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel, Field

from app.core.config import Settings, get_settings
from app.models.teaching import CEFRLevel, TeachingMode, TutorChatRequest, TutorChatResponse
from app.services.gemini_service import GeminiConfigurationError, GeminiService
from app.services.live_session_service import GeminiLiveSession
from app.services.teaching_engine import TeachingEngine

router = APIRouter()


class AskRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=4000)
    system_instruction: str | None = Field(default=None, max_length=2000)


class AskResponse(BaseModel):
    model: str
    reply: str


def get_gemini_service(settings: Settings = Depends(get_settings)) -> GeminiService:
    return GeminiService(settings=settings)


def get_teaching_engine() -> TeachingEngine:
    return TeachingEngine()


@router.get("/health", tags=["system"])
async def health_check(settings: Settings = Depends(get_settings)) -> dict[str, str | bool]:
    return {
        "status": "ok",
        "environment": settings.app_env,
        "gemini_key_configured": bool(
            settings.gemini_api_key and settings.gemini_api_key != "your_gemini_api_key_here"
        ),
    }


@router.post("/ask", response_model=AskResponse, tags=["ai"])
async def ask_gemini(
    payload: AskRequest,
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiService = Depends(get_gemini_service),
) -> AskResponse:
    try:
        reply = await gemini_service.generate_text(
            prompt=payload.prompt,
            system_instruction=payload.system_instruction,
        )
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API error: {exc}",
        ) from exc

    return AskResponse(
        model=settings.gemini_text_model,
        reply=reply,
    )


@router.post("/tutor/chat", response_model=TutorChatResponse, tags=["tutor"])
async def tutor_chat(
    payload: TutorChatRequest,
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiService = Depends(get_gemini_service),
    teaching_engine: TeachingEngine = Depends(get_teaching_engine),
) -> TutorChatResponse:
    system_instruction = teaching_engine.build_system_instruction(
        cefr_level=payload.cefr_level,
        mode=payload.mode,
        lesson_topic=payload.lesson_topic,
        student_name=payload.student_name,
        is_voice_session=False,
    )
    try:
        reply = await gemini_service.generate_text(
            prompt=payload.message,
            system_instruction=system_instruction,
        )
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini API error: {exc}",
        ) from exc

    return TutorChatResponse(
        model=settings.gemini_text_model,
        cefr_level=payload.cefr_level,
        mode=payload.mode,
        reply=reply,
    )


async def _forward_client_to_gemini(
    websocket: WebSocket,
    live_session: GeminiLiveSession,
) -> None:
    while True:
        message = await websocket.receive()
        msg_type = message.get("type")

        if msg_type == "websocket.disconnect":
            raise WebSocketDisconnect()

        if "bytes" in message and message["bytes"] is not None:
            await live_session.send_pcm_audio(message["bytes"], sample_rate=16000)
        elif "text" in message and message["text"] is not None:
            payload: dict[str, Any] = json.loads(message["text"])
            action = payload.get("action")
            if action == "text":
                text = (payload.get("text") or "").strip()
                if text:
                    await live_session.send_text(text=text, end_of_turn=True)
            elif action == "stop":
                raise WebSocketDisconnect()


async def _forward_gemini_to_client(
    websocket: WebSocket,
    live_session: GeminiLiveSession,
) -> None:
    async for event in live_session.receive_events():
        if event["type"] == "audio_chunk":
            await websocket.send_json(
                {
                    "type": "audio_chunk",
                    "mime_type": event["mime_type"],
                    "data_b64": base64.b64encode(event["data"]).decode("ascii"),
                }
            )
        else:
            await websocket.send_json(event)


@router.websocket("/ws/live")
async def live_voice_endpoint(websocket: WebSocket) -> None:
    await websocket.accept()
    settings = get_settings()
    teaching_engine = TeachingEngine()
    live_session: GeminiLiveSession | None = None

    try:
        init_raw = await asyncio.wait_for(websocket.receive_text(), timeout=15.0)
        init_data = json.loads(init_raw)

        cefr_level = CEFRLevel(init_data.get("cefr_level", CEFRLevel.PRE_A1.value))
        mode = TeachingMode(init_data.get("mode", TeachingMode.LEARNING.value))
        lesson_topic = init_data.get("lesson_topic")
        student_name = init_data.get("student_name")
        voice_name = init_data.get("voice_name") or "Puck"

        system_instruction = init_data.get("system_instruction") or (
            teaching_engine.build_system_instruction(
                cefr_level=cefr_level,
                mode=mode,
                lesson_topic=lesson_topic,
                student_name=student_name,
                is_voice_session=True,
            )
        )

        live_session = GeminiLiveSession(
            settings=settings,
            system_instruction=system_instruction,
            voice_name=voice_name,
        )
        await live_session.connect()
        await websocket.send_json(
            {
                "type": "ready",
                "model": settings.gemini_live_model,
                "cefr_level": cefr_level.value,
                "mode": mode.value,
            }
        )

        client_task = asyncio.create_task(
            _forward_client_to_gemini(websocket, live_session)
        )
        gemini_task = asyncio.create_task(
            _forward_gemini_to_client(websocket, live_session)
        )

        done, pending = await asyncio.wait(
            [client_task, gemini_task],
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in pending:
            task.cancel()
        for task in done:
            if not task.cancelled():
                exc = task.exception()
                if exc and not isinstance(exc, WebSocketDisconnect):
                    raise exc

    except ValueError as exc:
        await websocket.send_json({"type": "error", "detail": f"Invalid session parameter: {exc}"})
    except GeminiConfigurationError as exc:
        await websocket.send_json({"type": "error", "detail": str(exc)})
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"type": "error", "detail": str(exc)})
        except Exception:
            pass
    finally:
        if live_session is not None:
            await live_session.close()
        try:
            await websocket.close()
        except Exception:
            pass

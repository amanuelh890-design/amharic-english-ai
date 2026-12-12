from collections.abc import AsyncIterator
from typing import Any

from google import genai
from google.genai import types

from app.core.config import Settings
from app.services.gemini_service import GeminiConfigurationError


class GeminiLiveSession:
    """Manages a continuous bidirectional Gemini Live audio session."""

    def __init__(
        self,
        settings: Settings,
        system_instruction: str,
        voice_name: str = "Puck",
    ) -> None:
        if not settings.gemini_api_key or settings.gemini_api_key == "your_gemini_api_key_here":
            raise GeminiConfigurationError(
                "GEMINI_API_KEY is not configured in backend/.env."
            )

        self._settings = settings
        self._system_instruction = system_instruction
        self._voice_name = voice_name
        self._client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options={"api_version": "v1beta"},
        )
        self._ctx_manager: Any = None
        self._session: Any = None

    async def connect(self) -> None:
        config = types.LiveConnectConfig(
            response_modalities=["AUDIO"],
            system_instruction=types.Content(
                parts=[types.Part.from_text(text=self._system_instruction)]
            ),
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name=self._voice_name
                    )
                )
            ),
            output_audio_transcription=types.AudioTranscriptionConfig(),
        )
        self._ctx_manager = self._client.aio.live.connect(
            model=self._settings.gemini_live_model,
            config=config,
        )
        self._session = await self._ctx_manager.__aenter__()

    async def send_pcm_audio(self, pcm_bytes: bytes, sample_rate: int = 16000) -> None:
        if self._session is None:
            return
        await self._session.send_realtime_input(
            audio=types.Blob(
                data=pcm_bytes,
                mime_type=f"audio/pcm;rate={sample_rate}",
            )
        )

    async def send_text(self, text: str, end_of_turn: bool = True) -> None:
        if self._session is None:
            return
        await self._session.send_client_content(
            turns=types.Content(
                role="user",
                parts=[types.Part.from_text(text=text)],
            ),
            turn_complete=end_of_turn,
        )

    async def receive_events(self) -> AsyncIterator[dict[str, Any]]:
        """Continuously yields events across multiple conversation turns."""
        while self._session is not None:
            received_any = False
            async for response in self._session.receive():
                received_any = True
                server_content = getattr(response, "server_content", None)
                if not server_content:
                    continue

                if getattr(server_content, "interrupted", False):
                    yield {"type": "interrupted"}

                model_turn = getattr(server_content, "model_turn", None)
                if model_turn and getattr(model_turn, "parts", None):
                    for part in model_turn.parts:
                        inline_data = getattr(part, "inline_data", None)
                        if inline_data and getattr(inline_data, "data", None):
                            yield {
                                "type": "audio_chunk",
                                "mime_type": getattr(inline_data, "mime_type", "audio/pcm;rate=24000"),
                                "data": inline_data.data,
                            }

                output_transcription = getattr(server_content, "output_transcription", None)
                if output_transcription and getattr(output_transcription, "text", None):
                    yield {
                        "type": "assistant_transcript",
                        "text": output_transcription.text,
                    }

                if getattr(server_content, "turn_complete", False):
                    yield {"type": "turn_complete"}

            if not received_any:
                break

    async def close(self) -> None:
        session_cm = self._ctx_manager
        self._session = None
        self._ctx_manager = None
        if session_cm is not None:
            try:
                await session_cm.__aexit__(None, None, None)
            except Exception:
                pass

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.models.assessment import (
    GrammarCheckRequest,
    GrammarCheckResponse,
    PronunciationCoachRequest,
    PronunciationCoachResponse,
)
from app.services.assessment_service import AssessmentService
from app.services.gemini_service import GeminiConfigurationError, GeminiService

router = APIRouter(prefix="/assessment", tags=["assessment"])


def get_assessment_service(
    settings: Settings = Depends(get_settings),
) -> AssessmentService:
    return AssessmentService(gemini_service=GeminiService(settings=settings))


@router.post("/grammar", response_model=GrammarCheckResponse)
async def check_grammar(
    payload: GrammarCheckRequest,
    service: AssessmentService = Depends(get_assessment_service),
) -> GrammarCheckResponse:
    try:
        return await service.check_grammar(payload)
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Grammar assessment error: {exc}",
        ) from exc


@router.post("/pronunciation", response_model=PronunciationCoachResponse)
async def coach_pronunciation(
    payload: PronunciationCoachRequest,
    service: AssessmentService = Depends(get_assessment_service),
) -> PronunciationCoachResponse:
    try:
        return await service.coach_pronunciation(payload)
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Pronunciation coaching error: {exc}",
        ) from exc

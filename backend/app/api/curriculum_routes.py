from fastapi import APIRouter, Depends, HTTPException, status

from app.models.curriculum import Lesson, LevelSummary
from app.models.teaching import CEFRLevel
from app.services.curriculum_service import CurriculumService

router = APIRouter(prefix="/curriculum", tags=["curriculum"])


def get_curriculum_service() -> CurriculumService:
    return CurriculumService()


@router.get("/levels", response_model=list[LevelSummary])
async def list_levels(
    service: CurriculumService = Depends(get_curriculum_service),
) -> list[LevelSummary]:
    return service.list_levels()


@router.get("/levels/{cefr_level}/lessons", response_model=list[Lesson])
async def list_lessons(
    cefr_level: CEFRLevel,
    service: CurriculumService = Depends(get_curriculum_service),
) -> list[Lesson]:
    return service.list_lessons_by_level(cefr_level)


@router.get("/lessons/{lesson_id}", response_model=Lesson)
async def get_lesson(
    lesson_id: str,
    service: CurriculumService = Depends(get_curriculum_service),
) -> Lesson:
    lesson = service.get_lesson_by_id(lesson_id)
    if lesson is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lesson '{lesson_id}' not found.",
        )
    return lesson

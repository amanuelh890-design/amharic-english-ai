from pydantic import BaseModel, Field

from app.models.teaching import CEFRLevel


class VocabularyItem(BaseModel):
    english: str
    amharic: str
    pronunciation_guide: str
    example_en: str
    example_am: str


class ExerciseItem(BaseModel):
    id: str
    exercise_type: str = Field(..., description="e.g., repeat_aloud, translate, fill_blank, speak_prompt")
    prompt_en: str
    prompt_am: str
    expected_answer: str


class Lesson(BaseModel):
    id: str
    cefr_level: CEFRLevel
    order: int
    title: str
    title_am: str
    summary: str
    objectives: list[str]
    vocabulary: list[VocabularyItem]
    exercises: list[ExerciseItem]


class LevelSummary(BaseModel):
    cefr_level: CEFRLevel
    title: str
    title_am: str
    description: str
    lesson_count: int

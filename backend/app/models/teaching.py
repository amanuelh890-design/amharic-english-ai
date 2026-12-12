from enum import Enum
from pydantic import BaseModel, Field


class CEFRLevel(str, Enum):
    PRE_A1 = "pre_a1"
    A1 = "a1"
    A2 = "a2"
    B1 = "b1"
    B2 = "b2"
    C1_C2 = "c1_c2"


class TeachingMode(str, Enum):
    LEARNING = "learning"
    CONVERSATION = "conversation"
    PRONUNCIATION = "pronunciation"
    GRAMMAR = "grammar"
    VOCABULARY = "vocabulary"
    LISTENING = "listening"
    EXAMINATION = "examination"
    REVISION = "revision"


class TutorChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    cefr_level: CEFRLevel = Field(default=CEFRLevel.PRE_A1)
    mode: TeachingMode = Field(default=TeachingMode.LEARNING)
    lesson_topic: str | None = Field(default=None, max_length=200)
    student_name: str | None = Field(default=None, max_length=80)


class TutorChatResponse(BaseModel):
    model: str
    cefr_level: CEFRLevel
    mode: TeachingMode
    reply: str

from pydantic import BaseModel, Field

from app.models.teaching import CEFRLevel


class GrammarCheckRequest(BaseModel):
    sentence: str = Field(..., min_length=1, max_length=1000)
    cefr_level: CEFRLevel = Field(default=CEFRLevel.A1)


class GrammarMistake(BaseModel):
    original: str
    correction: str
    reason_en: str
    reason_am: str


class GrammarCheckResponse(BaseModel):
    has_errors: bool
    original_sentence: str
    corrected_sentence: str
    mistakes: list[GrammarMistake]
    rule_summary_en: str
    rule_summary_am: str
    extra_examples: list[str]
    practice_prompt_en: str
    practice_prompt_am: str


class PronunciationCoachRequest(BaseModel):
    target_text: str = Field(..., min_length=1, max_length=300)
    spoken_attempt: str | None = Field(
        default=None,
        max_length=300,
        description="Optional transcript of what the student said.",
    )
    cefr_level: CEFRLevel = Field(default=CEFRLevel.PRE_A1)


class PronunciationCoachResponse(BaseModel):
    target_text: str
    syllable_breakdown: str
    simple_pronunciation_guide: str
    mouth_tongue_tips_en: str
    mouth_tongue_tips_am: str
    common_amharic_speaker_pitfall: str
    qualitative_feedback_en: str
    qualitative_feedback_am: str
    practice_drill: str

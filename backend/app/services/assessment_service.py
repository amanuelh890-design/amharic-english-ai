from app.models.assessment import (
    GrammarCheckRequest,
    GrammarCheckResponse,
    PronunciationCoachRequest,
    PronunciationCoachResponse,
)
from app.services.gemini_service import GeminiService


class AssessmentService:
    """Provides structured grammar correction and honest pronunciation coaching."""

    def __init__(self, gemini_service: GeminiService) -> None:
        self._gemini = gemini_service

    async def check_grammar(
        self, request: GrammarCheckRequest
    ) -> GrammarCheckResponse:
        system_instruction = (
            "You are a patient English grammar teacher for Amharic-speaking students. "
            f"Student CEFR level: {request.cefr_level.value}. "
            "Identify grammar mistakes clearly, provide the corrected sentence, explain the rule simply "
            "in both English and clear Amharic, give 2 extra examples, and ask the student to make a new sentence. "
            "If the sentence is already correct, set has_errors to false, keep mistakes empty, praise the student, "
            "and still provide a helpful rule summary and practice prompt. Keep every JSON field concise (1 to 2 brief sentences max)."
        )
        prompt = f"Evaluate this student sentence: {request.sentence}"
        return await self._gemini.generate_structured(
            prompt=prompt,
            response_schema=GrammarCheckResponse,
            system_instruction=system_instruction,
        )

    async def coach_pronunciation(
        self, request: PronunciationCoachRequest
    ) -> PronunciationCoachResponse:
        system_instruction = (
            "You are an English pronunciation coach specializing in helping Amharic speakers. "
            f"Student CEFR level: {request.cefr_level.value}. "
            "Give clear syllable breakdowns, easy-to-read pronunciation guides, and practical mouth/tongue placement tips "
            "in both English and Amharic. Highlight common pitfalls for Amharic speakers (e.g., /p/ vs /f/, /th/ vs /s/, /v/ vs /b/). "
            "HONESTY RULE: Never invent numeric phonetic accuracy percentages. Give honest, encouraging qualitative feedback. CONCISENESS RULE: Keep every JSON field short and direct (1 to 2 brief sentences max)."
        )
        if request.spoken_attempt:
            prompt = (
                f"Target English phrase: '{request.target_text}'. "
                f"Student's spoken attempt (transcribed): '{request.spoken_attempt}'. "
                "Compare the attempt with the target and coach the student."
            )
        else:
            prompt = (
                f"Target English phrase: '{request.target_text}'. "
                "No spoken attempt yet - prepare a clear pronunciation guide and drill for the student."
            )

        return await self._gemini.generate_structured(
            prompt=prompt,
            response_schema=PronunciationCoachResponse,
            system_instruction=system_instruction,
        )


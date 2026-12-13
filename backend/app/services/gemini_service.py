import asyncio
import time
from collections.abc import Awaitable, Callable
from typing import TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel

from app.core.config import Settings

T = TypeVar("T", bound=BaseModel)
R = TypeVar("R")


class GeminiConfigurationError(Exception):
    """Raised when required Gemini configuration is missing."""


class GeminiService:
    """Async wrapper around the official Google Gen AI SDK with timing and transient retries."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        if not settings.gemini_api_key or settings.gemini_api_key == "your_gemini_api_key_here":
            self._client: genai.Client | None = None
        else:
            self._client = genai.Client(api_key=settings.gemini_api_key, http_options={"timeout": 25000})

    def is_configured(self) -> bool:
        return self._client is not None

    async def _call_with_retry(
        self,
        label: str,
        model: str,
        operation: Callable[[], Awaitable[R]],
        max_attempts: int = 2,
    ) -> R:
        last_exc: Exception | None = None
        for attempt in range(1, max_attempts + 1):
            start = time.perf_counter()
            try:
                result = await operation()
                elapsed = time.perf_counter() - start
                print(f"[Gemini] {label} | model={model} | attempt={attempt} | OK in {elapsed:.2f}s", flush=True)
                return result
            except Exception as exc:
                elapsed = time.perf_counter() - start
                print(f"[Gemini] {label} | model={model} | attempt={attempt} | FAIL in {elapsed:.2f}s: {exc}", flush=True)
                last_exc = exc
                err_text = str(exc)
                is_transient = "503" in err_text or "UNAVAILABLE" in err_text or "429" in err_text
                if not is_transient or attempt == max_attempts:
                    raise
                await asyncio.sleep(1.5 * attempt)
        assert last_exc is not None
        raise last_exc

    async def generate_text(
        self,
        prompt: str,
        system_instruction: str | None = None,
        model: str | None = None,
    ) -> str:
        if self._client is None:
            raise GeminiConfigurationError(
                "GEMINI_API_KEY is not configured in backend/.env."
            )

        target_model = model or self._settings.gemini_text_model
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=0.4,
        )

        response = await self._call_with_retry(
            label="generate_text",
            model=target_model,
            operation=lambda: self._client.aio.models.generate_content(
                model=target_model,
                contents=prompt,
                config=config,
            ),
        )
        return response.text or ""

    async def generate_structured(
        self,
        prompt: str,
        response_schema: type[T],
        system_instruction: str | None = None,
        model: str | None = None,
    ) -> T:
        if self._client is None:
            raise GeminiConfigurationError(
                "GEMINI_API_KEY is not configured in backend/.env."
            )

        target_model = model or self._settings.gemini_text_model
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=response_schema,
            thinking_config=types.ThinkingConfig(thinking_budget=0),
            max_output_tokens=512,
        )

        response = await self._call_with_retry(
            label=f"structured:{response_schema.__name__}",
            model=target_model,
            operation=lambda: self._client.aio.models.generate_content(
                model=target_model,
                contents=prompt,
                config=config,
            ),
        )
        return response_schema.model_validate_json(response.text or "{}")


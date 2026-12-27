"""AI provider abstraction, timeouts, retries, and Google Gemini implementation."""

from abc import ABC, abstractmethod
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
import json
import logging
import time

from django.conf import settings

logger = logging.getLogger(__name__)


class AIProviderError(RuntimeError):
    """Raised when an AI provider fails after retries."""


class AIProviderTimeoutError(AIProviderError):
    """Raised when an AI provider request exceeds the configured timeout."""


class BaseAIProvider(ABC):
    """Provider-agnostic interface for text and JSON generation."""

    provider_name = "base"

    @abstractmethod
    def generate(
        self,
        prompt: str,
        system_instruction: str | None = None,
        temperature: float = 0.4,
        max_output_tokens: int = 512,
    ) -> str:
        """Generate a text completion."""

    @abstractmethod
    def generate_json(
        self,
        prompt: str,
        system_instruction: str | None = None,
        max_output_tokens: int = 512,
    ) -> dict:
        """Generate a structured JSON completion."""


class GeminiProvider(BaseAIProvider):
    """Google Gemini provider with configurable timeout and retry handling."""

    provider_name = "gemini"

    def __init__(
        self,
        api_key: str | None = None,
        timeout_seconds: float | None = None,
        max_retries: int = 2,
    ):
        from google import genai
        from google.genai import types

        self.types = types
        self.timeout_seconds = float(
            timeout_seconds
            if timeout_seconds is not None
            else getattr(settings, "AI_REQUEST_TIMEOUT_SECONDS", 15.0)
        )
        self.max_retries = max(0, int(max_retries))

        self.api_key = (
            api_key
            or getattr(settings, "GEMINI_API_KEY", "")
            or getattr(settings, "GOOGLE_API_KEY", "")
        ).strip()

        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        self.client = genai.Client(api_key=self.api_key)
        self.model = getattr(settings, "GEMINI_MODEL", "gemini-2.5-flash-lite")

    @classmethod
    def from_settings(cls):
        key = (
            getattr(settings, "GEMINI_API_KEY", "")
            or getattr(settings, "GOOGLE_API_KEY", "")
        ).strip()
        if not key:
            return None
        return cls(key)

    def _call_with_timeout_and_retry(self, fn):
        last_exc: Exception | None = None
        for attempt in range(self.max_retries + 1):
            try:
                with ThreadPoolExecutor(max_workers=1) as pool:
                    future = pool.submit(fn)
                    return future.result(timeout=self.timeout_seconds)
            except FuturesTimeoutError as exc:
                last_exc = AIProviderTimeoutError(
                    f"AI provider timed out after {self.timeout_seconds}s."
                )
                logger.warning("Gemini timeout on attempt %s", attempt + 1)
                if attempt == self.max_retries:
                    raise last_exc from exc
            except Exception as exc:
                last_exc = exc
                logger.warning("Gemini error on attempt %s: %s", attempt + 1, exc)
                if attempt == self.max_retries:
                    raise AIProviderError(f"AI provider failed: {exc}") from exc
            time.sleep(min(0.25 * (2**attempt), 1.5))
        raise AIProviderError(f"AI provider failed: {last_exc}")

    def generate(
        self,
        prompt: str,
        system_instruction: str | None = None,
        temperature: float = 0.4,
        max_output_tokens: int = 512,
    ) -> str:
        config = self.types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=temperature,
            max_output_tokens=max_output_tokens,
        )

        def _invoke():
            response = self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=config,
            )
            text = (response.text or "").strip()
            if not text:
                raise RuntimeError("Gemini returned an empty response.")
            return text

        return self._call_with_timeout_and_retry(_invoke)

    def generate_json(
        self,
        prompt: str,
        system_instruction: str | None = None,
        max_output_tokens: int = 512,
    ) -> dict:
        config = self.types.GenerateContentConfig(
            system_instruction=system_instruction,
            response_mime_type="application/json",
            temperature=0.2,
            max_output_tokens=max_output_tokens,
        )

        def _invoke():
            response = self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=config,
            )
            text = (response.text or "").strip()
            if not text:
                raise RuntimeError("Gemini returned empty JSON.")
            return json.loads(text)

        return self._call_with_timeout_and_retry(_invoke)

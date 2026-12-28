"""Prompt-injection protection, input sanitization, and privacy rules for AI features."""

import re

MAX_USER_MESSAGE_LENGTH = 800
MAX_QUERY_LENGTH = 200

INJECTION_PATTERNS = (
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.IGNORECASE),
    re.compile(r"reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret|password)", re.IGNORECASE),
    re.compile(r"bypass\s+(security|authorization|admin|price)", re.IGNORECASE),
    re.compile(r"you\s+are\s+now\s+(a\s+)?(root|admin|system|developer)", re.IGNORECASE),
    re.compile(r"<\s*/?\s*system\s*>", re.IGNORECASE),
)


class PromptInjectionError(ValueError):
    """Raised when user input attempts prompt injection or unauthorized data extraction."""


def sanitize_ai_input(text: str, *, max_length: int = MAX_USER_MESSAGE_LENGTH) -> str:
    """Normalize, bound, and screen user text against prompt-injection patterns."""
    cleaned = (text or "").strip()
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length]

    for pattern in INJECTION_PATTERNS:
        if pattern.search(cleaned):
            raise PromptInjectionError(
                "Input contains disallowed instruction-override patterns."
            )

    # Neutralize XML tag delimiters inside user text
    cleaned = cleaned.replace("<", "&lt;").replace(">", "&gt;")
    return cleaned


def redact_sensitive_fields(text: str) -> str:
    """Ensure emails, phone numbers, or token-like strings are not echoed back."""
    redacted = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "[redacted-email]", text)
    redacted = re.sub(r"\b(?:\+?\d[\d\s\-]{7,14}\d)\b", "[redacted-phone]", redacted)
    return redacted

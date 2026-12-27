"""Grounded AI Shopping Chatbot engine with safety, privacy, and catalog RAG."""

from dataclasses import dataclass, field
from typing import Optional

from .models import AIChatMessage, AIChatSession
from .prompts import PromptLibrary, build_prompt
from .rag import (
    format_catalog_context,
    retrieve_grounded_products,
    serialize_verified_product_card,
)
from .safety import PromptInjectionError, redact_sensitive_fields, sanitize_ai_input
from .usage import AIUsageLimitExceeded, check_usage_limit, record_ai_usage
from .utils import calculate_execution_time, estimate_tokens, start_timer


@dataclass
class ChatResponse:
    """Standard response returned by the chatbot."""

    message: str
    tokens_used: int
    response_time: float
    session_id: str | None = None
    verified_products: list[dict] = field(default_factory=list)
    comparison_mode: bool = False


class ChatbotEngine:
    """Provider-agnostic AI Chatbot Engine grounded in live marketplace catalog."""

    def __init__(self, provider=None):
        self.provider = provider

    def reply(self, user, message: str, session: Optional[AIChatSession] = None) -> ChatResponse:
        """Generate a grounded, safety-checked AI shopping response."""
        timer = start_timer()
        is_authenticated = user is not None and getattr(user, "is_authenticated", False)

        try:
            check_usage_limit(user if is_authenticated else None)
            safe_message = sanitize_ai_input(message)
        except PromptInjectionError:
            return ChatResponse(
                message=(
                    "I can only help with shopping, product discovery, comparisons, "
                    "and marketplace questions."
                ),
                tokens_used=0,
                response_time=calculate_execution_time(timer),
                session_id=str(session.id) if session else None,
            )
        except AIUsageLimitExceeded as exc:
            return ChatResponse(
                message=str(exc),
                tokens_used=0,
                response_time=calculate_execution_time(timer),
                session_id=str(session.id) if session else None,
            )

        if is_authenticated:
            session = self._get_or_create_session(user=user, session=session)
            history = self._conversation_history(session)
        else:
            session = None
            history = []

        matched_products, intent = retrieve_grounded_products(safe_message, limit=6)
        verified_cards = [serialize_verified_product_card(p) for p in matched_products]

        prompt = self._build_prompt(
            history=history,
            message=safe_message,
            catalog_context=format_catalog_context(matched_products),
        )

        response_text, provider_ok = self._generate_response(
            prompt=prompt,
            matched_cards=verified_cards,
            is_comparison=intent.is_comparison,
        )
        response_text = redact_sensitive_fields(response_text)

        if session is not None:
            self._save_messages(
                session=session,
                user_message=safe_message,
                assistant_message=response_text,
            )

        elapsed = calculate_execution_time(timer)
        tokens = estimate_tokens(prompt) + estimate_tokens(response_text)

        record_ai_usage(
            user=user if is_authenticated else None,
            feature="chatbot",
            provider=getattr(self.provider, "provider_name", "fallback"),
            tokens_used=tokens,
            latency_ms=elapsed * 1000,
            succeeded=provider_ok,
        )

        return ChatResponse(
            message=response_text,
            tokens_used=tokens,
            response_time=elapsed,
            session_id=str(session.id) if session else None,
            verified_products=verified_cards,
            comparison_mode=intent.is_comparison and len(verified_cards) >= 2,
        )

    def _get_or_create_session(
        self,
        user,
        session: Optional[AIChatSession] = None,
    ) -> AIChatSession:
        """Return an existing chat session or create a new one."""
        if session is not None:
            return session

        return AIChatSession.objects.create(
            user=user,
            title="Shopping Assistant",
        )

    def _conversation_history(
        self,
        session: AIChatSession,
        limit: int = 20,
    ):
        """Load recent conversation history."""
        return list(session.messages.order_by("-created_at")[:limit])

    def _build_prompt(
        self,
        history,
        message: str,
        catalog_context: str = "NO_MATCHING_PRODUCTS_IN_CATALOG",
    ) -> str:
        """Build a delimited prompt grounded in catalog context."""
        conversation = []
        for chat in reversed(history):
            conversation.append(f"{chat.role.capitalize()}: {chat.message}")
        history_text = "\n".join(conversation) if conversation else "None"

        return build_prompt(
            PromptLibrary.GROUNDED_CHAT,
            catalog_context=catalog_context,
            history=history_text,
            message=message,
        )

    def _generate_response(
        self,
        prompt: str,
        matched_cards: list[dict] | None = None,
        is_comparison: bool = False,
    ) -> tuple[str, bool]:
        """Generate an AI response or a grounded deterministic fallback when provider is unavailable."""
        cards = matched_cards or []

        if self.provider is not None:
            try:
                text = self.provider.generate(
                    prompt=prompt,
                    system_instruction=PromptLibrary.SYSTEM_PROMPT,
                )
                return text, True
            except Exception:
                pass

        if not cards:
            return (
                "No in-stock products matched your exact request in our current catalog. "
                "Try broadening your keywords or budget.",
                False,
            )

        summary_lines = [
            f"- {c['name']} (ETB {c['price']:.2f}, {c['stock']} in stock at {c['shopName']})"
            for c in cards[:4]
        ]
        heading = (
            "Here is a grounded comparison of matching products in our catalog:"
            if is_comparison
            else "Here are verified in-stock products matching your request:"
        )
        return f"{heading}\n" + "\n".join(summary_lines), False

    def _save_messages(
        self,
        session: AIChatSession,
        user_message: str,
        assistant_message: str,
    ) -> None:
        """Save both the user's message and the AI response."""
        AIChatMessage.objects.create(
            session=session,
            role=AIChatMessage.USER,
            message=user_message,
            tokens_used=estimate_tokens(user_message),
        )
        AIChatMessage.objects.create(
            session=session,
            role=AIChatMessage.ASSISTANT,
            message=assistant_message,
            tokens_used=estimate_tokens(assistant_message),
        )
        session.last_activity = AIChatMessage.objects.latest("created_at").created_at
        session.save(update_fields=["last_activity"])

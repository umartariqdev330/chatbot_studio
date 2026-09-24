"""LLM provider (OpenAI).

Callers hand over a finished system prompt and message list; this file owns the
vendor SDK. Swapping providers means rewriting this file and nothing else.
"""

import logging

import openai
from django.conf import settings

from api.responses import ServiceUnavailableError

logger = logging.getLogger(__name__)

_client: openai.OpenAI | None = None


def _get_client() -> openai.OpenAI:
    global _client
    if _client is None:
        if not settings.LLM_API_KEY:
            raise ServiceUnavailableError(
                "The assistant is not configured yet. Please try again later.",
                code="llm_not_configured",
            )
        _client = openai.OpenAI(
            api_key=settings.LLM_API_KEY,
            base_url=settings.OPENAI_BASE_URL,
        )
    return _client


def generate_reply(system: str, messages: list[dict]) -> str:
    """Return the assistant's reply text for the given conversation."""
    client = _get_client()
    try:
        response = client.chat.completions.create(
            model=settings.LLM_MODEL,
            max_completion_tokens=settings.LLM_MAX_TOKENS,
            messages=[{"role": "system", "content": system}, *messages],
        )
    except openai.RateLimitError as exc:
        logger.warning("LLM rate limited: %s", exc)
        raise ServiceUnavailableError(
            "The assistant is busy right now. Please try again in a moment."
        ) from exc
    except openai.APIStatusError as exc:
        logger.exception("LLM request failed with status %s", exc.status_code)
        raise ServiceUnavailableError("The assistant could not answer. Please try again.") from exc
    except openai.APIConnectionError as exc:
        logger.exception("Could not reach the LLM provider")
        raise ServiceUnavailableError("The assistant could not answer. Please try again.") from exc

    choice = response.choices[0]
    if choice.finish_reason == "content_filter":
        logger.info("LLM declined the request (content filter)")
        return "I'm not able to help with that request."

    text = (choice.message.content or "").strip()
    if not text:
        logger.error("LLM returned no text (finish_reason=%s)", choice.finish_reason)
        raise ServiceUnavailableError("The assistant could not answer. Please try again.")
    return text

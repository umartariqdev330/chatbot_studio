"""Embedding provider (OpenAI).

The rest of the codebase only calls `embed_documents` / `embed_query`, so
swapping providers means rewriting this file and nothing else.
"""

import logging

import openai
from django.conf import settings

from api.responses import ServiceUnavailableError

logger = logging.getLogger(__name__)

# OpenAI accepts far more per call, but smaller batches keep requests quick.
BATCH_SIZE = 100

_client: openai.OpenAI | None = None


def _get_client() -> openai.OpenAI:
    global _client
    if _client is None:
        if not settings.EMBEDDING_API_KEY:
            raise ServiceUnavailableError(
                "The knowledge base is not configured yet. Please try again later.",
                code="embeddings_not_configured",
            )
        _client = openai.OpenAI(
            api_key=settings.EMBEDDING_API_KEY,
            base_url=settings.OPENAI_BASE_URL,
        )
    return _client


def embed_documents(texts: list[str]) -> list[list[float]]:
    """Embed knowledge-base chunks. Returns one vector per input, in order."""
    if not texts:
        return []
    vectors: list[list[float]] = []
    for start in range(0, len(texts), BATCH_SIZE):
        vectors.extend(_embed_batch(texts[start : start + BATCH_SIZE]))
    return vectors


def embed_query(text: str) -> list[float]:
    """Embed a user question for retrieval."""
    return _embed_batch([text])[0]


def _embed_batch(batch: list[str]) -> list[list[float]]:
    client = _get_client()
    try:
        response = client.embeddings.create(model=settings.EMBEDDING_MODEL, input=batch)
    except openai.RateLimitError as exc:
        logger.warning("Embedding provider rate limited: %s", exc)
        raise ServiceUnavailableError(
            "The knowledge base is busy right now. Please try again in a moment."
        ) from exc
    except (openai.APIStatusError, openai.APIConnectionError) as exc:
        logger.exception("Embedding request failed")
        raise ServiceUnavailableError(
            "We could not process the text right now. Please try again."
        ) from exc

    # The API does not promise ordering, so sort by the index it returns.
    items = sorted(response.data, key=lambda item: item.index)
    if len(items) != len(batch):
        logger.error("Embedding count mismatch: asked %s, got %s", len(batch), len(items))
        raise ServiceUnavailableError("We could not process the text right now.")
    return [item.embedding for item in items]

"""Vector search over a single chatbot's knowledge base.

Similarity is exact cosine distance over the stored embeddings, computed for the
chunks of one chatbot only. That filter is what guarantees knowledge isolation:
there is no code path here that reads chunks across chatbots.

Scale note: this loads one chatbot's chunks to score them, which is fine for
knowledge bases of a few thousand chunks. On MongoDB Atlas, replace the body of
`search()` with a `$vectorSearch` aggregation whose `filter` pins `chatbot_id` -
the isolation contract and the return value stay the same.
"""

import logging
import math

from django.conf import settings

from database.models import Chatbot, DocumentChunk, DocumentStatus

from . import embeddings

logger = logging.getLogger(__name__)

# Chunks below this cosine similarity are noise rather than context.
MIN_SIMILARITY = 0.2


def search(chatbot: Chatbot, query: str, top_k: int | None = None) -> list[str]:
    """Return the most relevant chunk texts for `query`, best first."""
    top_k = top_k or settings.RETRIEVAL_TOP_K

    chunks = list(
        DocumentChunk.objects.filter(
            chatbot=chatbot,
            document__status=DocumentStatus.READY,
        ).values_list("text", "embedding")
    )
    if not chunks:
        return []

    query_vector = embeddings.embed_query(query)
    scored = [(cosine_similarity(query_vector, embedding), text) for text, embedding in chunks]
    scored.sort(key=lambda item: item[0], reverse=True)

    return [text for score, text in scored[:top_k] if score >= MIN_SIMILARITY]


def cosine_similarity(left: list[float], right: list[float]) -> float:
    if len(left) != len(right):
        logger.warning("Embedding dimension mismatch: %s vs %s", len(left), len(right))
        return 0.0
    dot = sum(a * b for a, b in zip(left, right, strict=True))
    left_norm = math.sqrt(sum(a * a for a in left))
    right_norm = math.sqrt(sum(b * b for b in right))
    if not left_norm or not right_norm:
        return 0.0
    return dot / (left_norm * right_norm)

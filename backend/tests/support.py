"""Shared test helpers.

The AI providers are the only things stubbed out - everything else (MongoDB,
routing, serializers, the RAG pipeline) runs for real.
"""

from unittest.mock import patch

from django.test import TestCase

from database.models import Chatbot

# A tiny deterministic "embedding space": each keyword owns one dimension, so a
# question about a keyword scores highest against the chunk containing it.
KEYWORDS = ["refund", "shipping", "warranty", "password"]


def fake_embedding(text: str) -> list[float]:
    lowered = text.lower()
    vector = [1.0 if word in lowered else 0.0 for word in KEYWORDS]
    # Keep a non-zero vector so cosine similarity is always defined.
    return vector if any(vector) else [0.0, 0.0, 0.0, 1e-6]


def fake_embed_documents(texts):
    return [fake_embedding(text) for text in texts]


def fake_embed_query(text):
    return fake_embedding(text)


class ApiTestCase(TestCase):
    """Base case that stubs the embedding provider and processes files inline."""

    def setUp(self):
        super().setUp()
        patches = [
            patch("api.services.embeddings.embed_documents", side_effect=fake_embed_documents),
            patch("api.services.embeddings.embed_query", side_effect=fake_embed_query),
            # Run document processing synchronously so tests are deterministic.
            patch(
                "api.controllers.document.services.start_processing",
                side_effect=_process_now,
            ),
        ]
        for item in patches:
            item.start()
            self.addCleanup(item.stop)

    def create_chatbot(self, name="Support Bot", system_prompt="Be helpful."):
        return Chatbot.objects.create(
            name=name, description="Test bot", system_prompt=system_prompt
        )

    def assertOk(self, response, status=200):
        self.assertEqual(response.status_code, status, response.content)
        body = response.json()
        self.assertTrue(body["success"], body)
        return body["data"]

    def assertFailed(self, response, status, code=None):
        self.assertEqual(response.status_code, status, response.content)
        body = response.json()
        self.assertFalse(body["success"], body)
        if code:
            self.assertEqual(body["error"]["code"], code, body)
        return body["error"]


def _process_now(document_id, name, content):
    from api.controllers.document import services

    services.process_document(document_id, name, content)

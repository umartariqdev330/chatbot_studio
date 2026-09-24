from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile

from api.services import retrieval
from database.models import Document, DocumentChunk, DocumentStatus

from .support import ApiTestCase


class RetrievalTests(ApiTestCase):
    def add_document(self, chatbot, name, body):
        self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/",
            {"files": SimpleUploadedFile(name, body, content_type="text/plain")},
        )

    def test_retrieval_ranks_the_relevant_chunk_first(self):
        chatbot = self.create_chatbot()
        self.add_document(chatbot, "refund.txt", b"Our refund window is 30 days.")
        self.add_document(chatbot, "shipping.txt", b"Standard shipping takes five days.")

        results = retrieval.search(chatbot, "How do I get a refund?")
        self.assertTrue(results)
        self.assertIn("refund window", results[0])

    def test_irrelevant_chunks_are_filtered_out(self):
        chatbot = self.create_chatbot()
        self.add_document(chatbot, "shipping.txt", b"Standard shipping takes five days.")

        results = retrieval.search(chatbot, "Tell me about the warranty")
        self.assertEqual(results, [])

    def test_empty_knowledge_base_returns_nothing_without_calling_the_provider(self):
        chatbot = self.create_chatbot()
        with patch("api.services.embeddings.embed_query") as embed:
            self.assertEqual(retrieval.search(chatbot, "anything"), [])
        embed.assert_not_called()

    def test_chunks_from_unready_documents_are_ignored(self):
        chatbot = self.create_chatbot()
        self.add_document(chatbot, "refund.txt", b"Our refund window is 30 days.")

        Document.objects.update(status=DocumentStatus.PROCESSING)
        self.assertEqual(retrieval.search(chatbot, "refund"), [])

        Document.objects.update(status=DocumentStatus.READY)
        self.assertTrue(retrieval.search(chatbot, "refund"))

    def test_top_k_limits_the_result_count(self):
        chatbot = self.create_chatbot()
        for index in range(5):
            self.add_document(chatbot, f"refund{index}.txt", b"Refund details here.")

        self.assertEqual(len(retrieval.search(chatbot, "refund", top_k=2)), 2)

    def test_cosine_similarity_basics(self):
        self.assertAlmostEqual(retrieval.cosine_similarity([1.0, 0.0], [1.0, 0.0]), 1.0)
        self.assertAlmostEqual(retrieval.cosine_similarity([1.0, 0.0], [0.0, 1.0]), 0.0)
        self.assertEqual(retrieval.cosine_similarity([0.0, 0.0], [1.0, 0.0]), 0.0)
        # Mismatched dimensions must not raise.
        self.assertEqual(retrieval.cosine_similarity([1.0], [1.0, 0.0]), 0.0)


class KnowledgeIsolationTests(ApiTestCase):
    """A chatbot must never see another chatbot's knowledge base."""

    def setUp(self):
        super().setUp()
        self.bot_a = self.create_chatbot(name="Bot A")
        self.bot_b = self.create_chatbot(name="Bot B")
        self.client.post(
            f"/api/chatbots/{self.bot_a.pk}/documents/",
            {"files": SimpleUploadedFile("a.txt", b"Bot A refund policy is 30 days.")},
        )
        self.client.post(
            f"/api/chatbots/{self.bot_b.pk}/documents/",
            {"files": SimpleUploadedFile("b.txt", b"Bot B refund policy is 90 days.")},
        )

    def test_each_chatbot_retrieves_only_its_own_chunks(self):
        results_a = retrieval.search(self.bot_a, "refund policy")
        results_b = retrieval.search(self.bot_b, "refund policy")

        self.assertEqual(results_a, ["Bot A refund policy is 30 days."])
        self.assertEqual(results_b, ["Bot B refund policy is 90 days."])

    def test_chat_prompt_never_carries_the_other_chatbots_knowledge(self):
        with patch("api.services.llm.generate_reply", return_value="ok") as llm:
            self.client.post(
                f"/api/chatbots/{self.bot_a.pk}/chat/",
                {"message": "What is the refund policy?"},
                content_type="application/json",
            )

        prompt = llm.call_args.kwargs["messages"][-1]["content"]
        self.assertIn("Bot A refund policy", prompt)
        self.assertNotIn("Bot B refund policy", prompt)

    def test_chunks_are_stamped_with_their_owning_chatbot(self):
        owners = {chunk.chatbot_id for chunk in DocumentChunk.objects.all()}
        self.assertEqual(owners, {self.bot_a.pk, self.bot_b.pk})

    def test_deleting_one_chatbot_leaves_the_others_knowledge_intact(self):
        self.client.delete(f"/api/chatbots/{self.bot_a.pk}/")
        self.assertEqual(retrieval.search(self.bot_b, "refund policy"), [
            "Bot B refund policy is 90 days."
        ])

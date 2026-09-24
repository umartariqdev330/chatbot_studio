import json
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile

from api.responses import ServiceUnavailableError
from api.services.extraction import chunk_text, clean_text, extract_text
from database.models import Document, DocumentChunk, DocumentStatus

from .support import ApiTestCase


def upload_file(name, body=b"The refund policy allows returns within 30 days."):
    return SimpleUploadedFile(name, body, content_type="text/plain")


class DocumentUploadTests(ApiTestCase):
    def test_upload_processes_file_into_chunks(self):
        chatbot = self.create_chatbot()

        response = self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/",
            {"files": upload_file("policy.txt")},
        )
        data = self.assertOk(response, 201)
        self.assertEqual(len(data), 1)

        document = Document.objects.get(pk=data[0]["_id"])
        self.assertEqual(document.status, DocumentStatus.READY)
        self.assertEqual(document.chunk_count, 1)
        self.assertEqual(document.error, "")
        self.assertEqual(DocumentChunk.objects.filter(document=document).count(), 1)
        self.assertEqual(DocumentChunk.objects.get().chatbot_id, chatbot.pk)

    def test_upload_multiple_files(self):
        chatbot = self.create_chatbot()
        response = self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/",
            {"files": [upload_file("a.txt"), upload_file("b.md", b"Shipping takes 5 days.")]},
        )
        data = self.assertOk(response, 201)
        self.assertEqual(len(data), 2)
        self.assertEqual(Document.objects.filter(status=DocumentStatus.READY).count(), 2)

    def test_unsupported_file_type_is_rejected_before_anything_is_stored(self):
        chatbot = self.create_chatbot()
        response = self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/",
            {"files": SimpleUploadedFile("virus.exe", b"MZ", content_type="application/exe")},
        )
        self.assertFailed(response, 400, "unsupported_file")
        self.assertEqual(Document.objects.count(), 0)

    def test_oversized_file_is_rejected(self):
        chatbot = self.create_chatbot()
        with self.settings(MAX_UPLOAD_SIZE=10):
            response = self.client.post(
                f"/api/chatbots/{chatbot.pk}/documents/",
                {"files": upload_file("big.txt", b"x" * 50)},
            )
        self.assertFailed(response, 400, "file_too_large")
        self.assertEqual(Document.objects.count(), 0)

    def test_a_bad_file_in_a_batch_rejects_the_whole_batch(self):
        chatbot = self.create_chatbot()
        response = self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/",
            {"files": [upload_file("good.txt"), SimpleUploadedFile("bad.exe", b"x")]},
        )
        self.assertFailed(response, 400, "unsupported_file")
        self.assertEqual(Document.objects.count(), 0)

    def test_empty_upload_is_rejected(self):
        chatbot = self.create_chatbot()
        response = self.client.post(f"/api/chatbots/{chatbot.pk}/documents/", {})
        self.assertFailed(response, 400, "no_files")

    def test_embedding_failure_marks_the_document_failed_not_ready(self):
        chatbot = self.create_chatbot()
        with patch(
            "api.services.embeddings.embed_documents",
            side_effect=ServiceUnavailableError("Embedding provider is down."),
        ):
            response = self.client.post(
                f"/api/chatbots/{chatbot.pk}/documents/", {"files": upload_file("policy.txt")}
            )
        self.assertOk(response, 201)

        document = Document.objects.get()
        self.assertEqual(document.status, DocumentStatus.FAILED)
        self.assertEqual(document.error, "Embedding provider is down.")
        self.assertEqual(DocumentChunk.objects.count(), 0)

    def test_unreadable_file_is_marked_failed(self):
        chatbot = self.create_chatbot()
        response = self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/",
            {"files": SimpleUploadedFile("broken.pdf", b"not really a pdf")},
        )
        self.assertOk(response, 201)
        document = Document.objects.get()
        self.assertEqual(document.status, DocumentStatus.FAILED)
        self.assertTrue(document.error)


class DocumentListDeleteTests(ApiTestCase):
    def test_list_documents_for_a_chatbot_only(self):
        first = self.create_chatbot()
        second = self.create_chatbot(name="Other Bot")
        Document.objects.create(chatbot=first, name="mine.txt", size=5)
        Document.objects.create(chatbot=second, name="theirs.txt", size=5)

        data = self.assertOk(self.client.get(f"/api/chatbots/{first.pk}/documents/"))
        self.assertEqual([item["name"] for item in data], ["mine.txt"])

    def test_delete_document_removes_its_chunks(self):
        chatbot = self.create_chatbot()
        self.client.post(
            f"/api/chatbots/{chatbot.pk}/documents/", {"files": upload_file("policy.txt")}
        )
        document = Document.objects.get()

        response = self.client.delete(f"/api/chatbots/{chatbot.pk}/documents/{document.pk}/")
        self.assertOk(response)
        self.assertEqual(Document.objects.count(), 0)
        self.assertEqual(DocumentChunk.objects.count(), 0)

    def test_cannot_delete_another_chatbots_document(self):
        owner = self.create_chatbot()
        intruder = self.create_chatbot(name="Intruder")
        document = Document.objects.create(chatbot=owner, name="secret.txt", size=5)

        response = self.client.delete(f"/api/chatbots/{intruder.pk}/documents/{document.pk}/")
        self.assertFailed(response, 404, "not_found")
        self.assertEqual(Document.objects.count(), 1)


class ExtractionTests(ApiTestCase):
    def test_extract_plain_text_and_json_and_csv(self):
        self.assertEqual(extract_text("a.txt", b"hello"), "hello")
        self.assertIn('"a": 1', extract_text("a.json", json.dumps({"a": 1}).encode()))
        self.assertEqual(extract_text("a.csv", b"x,y\n1,2"), "x, y\n1, 2")

    def test_clean_text_collapses_whitespace(self):
        self.assertEqual(clean_text("a   b\n\n\n\nc  "), "a b\n\nc")

    def test_chunk_text_splits_long_text_with_overlap(self):
        text = "sentence. " * 500
        with self.settings(CHUNK_SIZE=200, CHUNK_OVERLAP=50):
            chunks = chunk_text(text)
        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk) <= 200 for chunk in chunks))

    def test_short_text_is_a_single_chunk(self):
        self.assertEqual(chunk_text("short text"), ["short text"])

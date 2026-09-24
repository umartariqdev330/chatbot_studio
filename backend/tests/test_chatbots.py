from database.models import Chatbot, Document, DocumentChunk

from .support import ApiTestCase


class ChatbotApiTests(ApiTestCase):
    def test_create_chatbot(self):
        response = self.client.post(
            "/api/chatbots/",
            {
                "name": "Support Bot",
                "description": "Answers billing questions.",
                "system_prompt": "You are a support agent.",
            },
            content_type="application/json",
        )
        data = self.assertOk(response, 201)
        self.assertTrue(data["_id"])
        self.assertEqual(data["name"], "Support Bot")
        self.assertEqual(data["system_prompt"], "You are a support agent.")
        self.assertEqual(data["document_count"], 0)
        self.assertEqual(Chatbot.objects.count(), 1)

    def test_create_requires_name_and_system_prompt(self):
        response = self.client.post(
            "/api/chatbots/",
            {"name": "   ", "system_prompt": ""},
            content_type="application/json",
        )
        error = self.assertFailed(response, 400, "validation_error")
        self.assertIn("name", error["details"])
        self.assertIn("system_prompt", error["details"])

    def test_list_chatbots_includes_document_count(self):
        chatbot = self.create_chatbot()
        Document.objects.create(chatbot=chatbot, name="a.txt", size=10)
        Document.objects.create(chatbot=chatbot, name="b.txt", size=10)
        self.create_chatbot(name="Empty Bot")

        data = self.assertOk(self.client.get("/api/chatbots/"))
        counts = {item["name"]: item["document_count"] for item in data}
        self.assertEqual(counts, {"Support Bot": 2, "Empty Bot": 0})

    def test_get_chatbot(self):
        chatbot = self.create_chatbot()
        data = self.assertOk(self.client.get(f"/api/chatbots/{chatbot.pk}/"))
        self.assertEqual(data["_id"], str(chatbot.pk))

    def test_update_chatbot(self):
        chatbot = self.create_chatbot()
        response = self.client.patch(
            f"/api/chatbots/{chatbot.pk}/",
            {"name": "Renamed", "system_prompt": "New rules."},
            content_type="application/json",
        )
        data = self.assertOk(response)
        self.assertEqual(data["name"], "Renamed")
        chatbot.refresh_from_db()
        self.assertEqual(chatbot.system_prompt, "New rules.")

    def test_delete_chatbot_removes_its_knowledge_base(self):
        chatbot = self.create_chatbot()
        document = Document.objects.create(chatbot=chatbot, name="a.txt", size=10)
        DocumentChunk.objects.create(
            chatbot=chatbot, document=document, position=0, text="hi", embedding=[1.0]
        )

        response = self.client.delete(f"/api/chatbots/{chatbot.pk}/")
        self.assertOk(response)
        self.assertEqual(Chatbot.objects.count(), 0)
        self.assertEqual(Document.objects.count(), 0)
        self.assertEqual(DocumentChunk.objects.count(), 0)

    def test_unknown_chatbot_id_is_a_clean_404(self):
        response = self.client.get("/api/chatbots/6560000000000000000000aa/")
        self.assertFailed(response, 404, "not_found")

    def test_malformed_chatbot_id_is_a_clean_404(self):
        response = self.client.get("/api/chatbots/not-an-object-id/")
        error = self.assertFailed(response, 404, "not_found")
        self.assertEqual(error["message"], "This chatbot does not exist.")

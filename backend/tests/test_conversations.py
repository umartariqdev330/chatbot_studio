from database.models import Conversation, Message

from .support import ApiTestCase


class ConversationApiTests(ApiTestCase):
    def test_create_conversation(self):
        chatbot = self.create_chatbot()
        data = self.assertOk(
            self.client.post(f"/api/chatbots/{chatbot.pk}/conversations/"), 201
        )
        self.assertTrue(data["_id"])
        self.assertEqual(data["chatbot_id"], str(chatbot.pk))
        self.assertEqual(Conversation.objects.count(), 1)

    def test_list_conversations_is_scoped_to_the_chatbot(self):
        first = self.create_chatbot()
        second = self.create_chatbot(name="Other")
        Conversation.objects.create(chatbot=first)
        Conversation.objects.create(chatbot=second)

        data = self.assertOk(self.client.get(f"/api/chatbots/{first.pk}/conversations/"))
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["chatbot_id"], str(first.pk))

    def test_get_conversation_returns_messages_in_order(self):
        chatbot = self.create_chatbot()
        conversation = Conversation.objects.create(chatbot=chatbot)
        Message.objects.create(conversation=conversation, role="user", content="Hi")
        Message.objects.create(conversation=conversation, role="assistant", content="Hello")

        data = self.assertOk(self.client.get(f"/api/conversations/{conversation.pk}/"))
        self.assertEqual(data["_id"], str(conversation.pk))
        self.assertEqual(
            [(m["role"], m["content"]) for m in data["messages"]],
            [("user", "Hi"), ("assistant", "Hello")],
        )

    def test_unknown_conversation_is_404(self):
        response = self.client.get("/api/conversations/6560000000000000000000aa/")
        self.assertFailed(response, 404, "not_found")

    def test_deleting_a_chatbot_removes_its_conversations_and_messages(self):
        chatbot = self.create_chatbot()
        conversation = Conversation.objects.create(chatbot=chatbot)
        Message.objects.create(conversation=conversation, role="user", content="Hi")

        self.client.delete(f"/api/chatbots/{chatbot.pk}/")
        self.assertEqual(Conversation.objects.count(), 0)
        self.assertEqual(Message.objects.count(), 0)

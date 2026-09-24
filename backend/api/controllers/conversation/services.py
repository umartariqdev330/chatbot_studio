"""Conversations belong to a chatbot; messages belong to a conversation."""

from api.services.lookups import get_chatbot, get_conversation
from database.models import Conversation
from database.serializers import ConversationDetailSerializer, ConversationSerializer


def list_conversations(chatbot_id) -> list[dict]:
    chatbot = get_chatbot(chatbot_id)
    conversations = Conversation.objects.filter(chatbot=chatbot)
    return ConversationSerializer(conversations, many=True).data


def create_conversation(chatbot_id) -> dict:
    chatbot = get_chatbot(chatbot_id)
    conversation = Conversation.objects.create(chatbot=chatbot)
    return ConversationSerializer(conversation).data


def get_conversation_detail(conversation_id) -> dict:
    conversation = get_conversation(conversation_id)
    return ConversationDetailSerializer(conversation).data

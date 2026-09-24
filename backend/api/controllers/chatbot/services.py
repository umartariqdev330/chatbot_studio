"""Chatbot configuration: create, read, update, delete."""

from django.db.models import Count

from api.services.lookups import get_chatbot
from database.models import Chatbot, Document
from database.serializers import (
    ChatbotCreateSerializer,
    ChatbotSerializer,
    ChatbotUpdateSerializer,
)


def list_chatbots() -> list[dict]:
    chatbots = list(Chatbot.objects.all())
    counts = _document_counts()
    for chatbot in chatbots:
        chatbot.document_count = counts.get(chatbot.pk, 0)
    return ChatbotSerializer(chatbots, many=True).data


def get_chatbot_detail(chatbot_id) -> dict:
    chatbot = get_chatbot(chatbot_id)
    return _serialize(chatbot)


def create_chatbot(data: dict) -> dict:
    serializer = ChatbotCreateSerializer(data=data)
    serializer.is_valid(raise_exception=True)
    chatbot = serializer.save()
    return _serialize(chatbot)


def update_chatbot(chatbot_id, data: dict) -> dict:
    chatbot = get_chatbot(chatbot_id)
    serializer = ChatbotUpdateSerializer(chatbot, data=data, partial=True)
    serializer.is_valid(raise_exception=True)
    return _serialize(serializer.save())


def delete_chatbot(chatbot_id) -> None:
    """Cascades to the chatbot's documents, chunks, conversations and messages."""
    get_chatbot(chatbot_id).delete()


def _serialize(chatbot: Chatbot) -> dict:
    chatbot.document_count = Document.objects.filter(chatbot=chatbot).count()
    return ChatbotSerializer(chatbot).data


def _document_counts() -> dict:
    """One grouped query instead of a count per chatbot."""
    rows = Document.objects.values("chatbot").annotate(total=Count("pk"))
    return {row["chatbot"]: row["total"] for row in rows}

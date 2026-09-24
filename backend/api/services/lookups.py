"""Shared object lookups.

Every controller needs to resolve a chatbot (and check that nested resources
belong to it), so those lookups live here instead of being repeated.
"""

from bson import ObjectId
from bson.errors import InvalidId

from api.responses import NotFoundError
from database.models import Chatbot, Conversation, Document


def _object_id(value) -> ObjectId | None:
    """Parse an id from the URL. A malformed id simply means 'not found'."""
    try:
        return ObjectId(str(value))
    except (InvalidId, TypeError):
        return None


def get_chatbot(chatbot_id) -> Chatbot:
    object_id = _object_id(chatbot_id)
    if object_id is None:
        raise NotFoundError("This chatbot does not exist.")
    try:
        return Chatbot.objects.get(pk=object_id)
    except Chatbot.DoesNotExist:
        raise NotFoundError("This chatbot does not exist.") from None


def get_document(document_id, chatbot: Chatbot) -> Document:
    """Scoped to the chatbot, so one chatbot cannot touch another's files."""
    object_id = _object_id(document_id)
    if object_id is None:
        raise NotFoundError("This document does not exist.")
    try:
        return Document.objects.get(pk=object_id, chatbot=chatbot)
    except Document.DoesNotExist:
        raise NotFoundError("This document does not exist.") from None


def get_conversation(conversation_id, chatbot: Chatbot | None = None) -> Conversation:
    """When `chatbot` is given, the conversation must belong to it."""
    object_id = _object_id(conversation_id)
    if object_id is None:
        raise NotFoundError("This conversation does not exist.")
    filters = {"pk": object_id}
    if chatbot is not None:
        filters["chatbot"] = chatbot
    try:
        return Conversation.objects.get(**filters)
    except Conversation.DoesNotExist:
        raise NotFoundError("This conversation does not exist.") from None

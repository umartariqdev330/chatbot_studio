from rest_framework import serializers

from database.models import Conversation

from .base import ObjectIdField
from .message_serializers import MessageSerializer


class ConversationSerializer(serializers.ModelSerializer):
    _id = ObjectIdField()
    chatbot_id = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ["_id", "chatbot_id", "created_at", "updated_at"]

    def get_chatbot_id(self, conversation) -> str:
        return str(conversation.chatbot_id)


class ConversationDetailSerializer(ConversationSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ConversationSerializer.Meta):
        fields = [*ConversationSerializer.Meta.fields, "messages"]

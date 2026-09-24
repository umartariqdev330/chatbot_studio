from rest_framework import serializers

from database.models import Message

from .base import ObjectIdField


class MessageSerializer(serializers.ModelSerializer):
    _id = ObjectIdField()

    class Meta:
        model = Message
        fields = ["_id", "role", "content", "created_at"]


class ChatRequestSerializer(serializers.Serializer):
    """Body of POST /api/chatbots/{id}/chat/."""

    message = serializers.CharField(max_length=8000, trim_whitespace=True)
    conversation_id = serializers.CharField(required=False, allow_blank=True)

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError("Message cannot be blank.")
        return value.strip()

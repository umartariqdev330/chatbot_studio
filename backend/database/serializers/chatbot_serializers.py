from rest_framework import serializers

from database.models import Chatbot

from .base import ObjectIdField


class ChatbotSerializer(serializers.ModelSerializer):
    """Read shape. `document_count` saves the frontend a second request."""

    _id = ObjectIdField()
    document_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Chatbot
        fields = [
            "_id",
            "name",
            "description",
            "system_prompt",
            "document_count",
            "created_at",
            "updated_at",
        ]


class ChatbotCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chatbot
        fields = ["name", "description", "system_prompt"]

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Name cannot be blank.")
        return value.strip()

    def validate_system_prompt(self, value):
        if not value.strip():
            raise serializers.ValidationError("System prompt cannot be blank.")
        return value


class ChatbotUpdateSerializer(ChatbotCreateSerializer):
    """Same rules as create, but every field is optional (PATCH)."""

    class Meta(ChatbotCreateSerializer.Meta):
        extra_kwargs = {
            "name": {"required": False},
            "description": {"required": False},
            "system_prompt": {"required": False},
        }

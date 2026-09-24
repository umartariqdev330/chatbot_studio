from django.db import models

from .chatbot import Chatbot


class Conversation(models.Model):
    """A chat thread. Always belongs to exactly one chatbot."""

    chatbot = models.ForeignKey(Chatbot, on_delete=models.CASCADE, related_name="conversations")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "conversations"
        ordering = ["-created_at"]

    def __str__(self):
        return f"conversation {self.pk}"

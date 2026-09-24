from django.db import models
from django_mongodb_backend.fields import ArrayField

from .chatbot import Chatbot
from .document import Document


class DocumentChunk(models.Model):
    """A slice of a document plus its embedding. This is the vector store.

    `chatbot` is denormalised from `document` on purpose: every retrieval query
    filters on it directly, which is what keeps knowledge bases isolated.
    """

    chatbot = models.ForeignKey(Chatbot, on_delete=models.CASCADE, related_name="chunks")
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name="chunks")
    position = models.PositiveIntegerField()
    text = models.TextField()
    embedding = ArrayField(models.FloatField())
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "document_chunks"
        ordering = ["document", "position"]

    def __str__(self):
        return f"{self.document_id}#{self.position}"

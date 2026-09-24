from django.db import models


class Chatbot(models.Model):
    """A configurable assistant. Its knowledge base and conversations hang off it."""

    name = models.CharField(max_length=120)
    description = models.TextField(blank=True, default="")
    system_prompt = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "chatbots"
        ordering = ["-created_at"]

    def __str__(self):
        return self.name

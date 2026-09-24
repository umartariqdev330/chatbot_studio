from rest_framework import serializers

from database.models import Document

from .base import ObjectIdField


class DocumentSerializer(serializers.ModelSerializer):
    _id = ObjectIdField()

    class Meta:
        model = Document
        fields = [
            "_id",
            "name",
            "size",
            "status",
            "error",
            "chunk_count",
            "created_at",
            "updated_at",
        ]

from rest_framework import serializers


class ObjectIdField(serializers.Field):
    """Renders MongoDB's native `_id` as a string. Read-only by design."""

    def __init__(self, **kwargs):
        kwargs.setdefault("read_only", True)
        kwargs.setdefault("source", "pk")
        super().__init__(**kwargs)

    def to_representation(self, value):
        return str(value)

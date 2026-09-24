from rest_framework.decorators import api_view

from api.responses import success
from database.serializers import ChatRequestSerializer

from . import services


@api_view(["POST"])
def chat(request, chatbot_id):
    serializer = ChatRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    result = services.send_message(
        chatbot_id=chatbot_id,
        message=serializer.validated_data["message"],
        conversation_id=serializer.validated_data.get("conversation_id") or None,
    )
    return success(result)

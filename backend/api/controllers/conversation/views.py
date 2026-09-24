from rest_framework import status
from rest_framework.decorators import api_view

from api.responses import success

from . import services


@api_view(["GET", "POST"])
def conversation_list(request, chatbot_id):
    if request.method == "POST":
        conversation = services.create_conversation(chatbot_id)
        return success(conversation, status.HTTP_201_CREATED)
    return success(services.list_conversations(chatbot_id))


@api_view(["GET"])
def conversation_detail(request, conversation_id):
    return success(services.get_conversation_detail(conversation_id))

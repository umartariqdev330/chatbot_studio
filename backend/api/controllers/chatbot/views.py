from rest_framework import status
from rest_framework.decorators import api_view

from api.responses import success

from . import services


@api_view(["GET", "POST"])
def chatbot_list(request):
    if request.method == "POST":
        chatbot = services.create_chatbot(request.data)
        return success(chatbot, status.HTTP_201_CREATED)
    return success(services.list_chatbots())


@api_view(["GET", "PATCH", "DELETE"])
def chatbot_detail(request, chatbot_id):
    if request.method == "PATCH":
        return success(services.update_chatbot(chatbot_id, request.data))
    if request.method == "DELETE":
        services.delete_chatbot(chatbot_id)
        return success(None)
    return success(services.get_chatbot_detail(chatbot_id))

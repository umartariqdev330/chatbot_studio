from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import FormParser, MultiPartParser

from api.responses import success

from . import services


@api_view(["GET", "POST"])
@parser_classes([MultiPartParser, FormParser])
def document_list(request, chatbot_id):
    if request.method == "POST":
        files = request.FILES.getlist("files")
        documents = services.upload_documents(chatbot_id, files)
        return success(documents, status.HTTP_201_CREATED)
    return success(services.list_documents(chatbot_id))


@api_view(["DELETE"])
def document_detail(request, chatbot_id, document_id):
    services.delete_document(chatbot_id, document_id)
    return success(None)

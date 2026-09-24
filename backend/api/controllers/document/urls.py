from django.urls import path

from . import views

urlpatterns = [
    path(
        "chatbots/<str:chatbot_id>/documents/",
        views.document_list,
        name="document-list",
    ),
    path(
        "chatbots/<str:chatbot_id>/documents/<str:document_id>/",
        views.document_detail,
        name="document-detail",
    ),
]

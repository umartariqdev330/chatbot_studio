from django.urls import path

from . import views

urlpatterns = [
    path(
        "chatbots/<str:chatbot_id>/conversations/",
        views.conversation_list,
        name="conversation-list",
    ),
    path(
        "conversations/<str:conversation_id>/",
        views.conversation_detail,
        name="conversation-detail",
    ),
]

from django.urls import path

from . import views

urlpatterns = [
    path("chatbots/<str:chatbot_id>/chat/", views.chat, name="chat"),
]

from django.urls import path

from . import views

urlpatterns = [
    path("chatbots/", views.chatbot_list, name="chatbot-list"),
    path("chatbots/<str:chatbot_id>/", views.chatbot_detail, name="chatbot-detail"),
]

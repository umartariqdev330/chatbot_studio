"""Every controller owns its own routes; this file just wires them together."""

from django.urls import include, path

urlpatterns = [
    path("", include("api.controllers.chatbot.urls")),
    path("", include("api.controllers.document.urls")),
    path("", include("api.controllers.conversation.urls")),
    path("", include("api.controllers.chat.urls")),
]

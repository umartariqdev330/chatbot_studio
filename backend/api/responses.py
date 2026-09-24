"""One response shape for the whole API, and one place that turns errors into it.

Success:  {"success": true,  "data": {...}}
Failure:  {"success": false, "error": {"code": "...", "message": "...", "details": {...}}}
"""

import logging

from django.http import Http404
from rest_framework import status as http_status
from rest_framework.exceptions import APIException, NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

logger = logging.getLogger(__name__)


class ApiError(Exception):
    """An error whose message is safe to show the user.

    Services raise this; the handler below turns it into a response. Anything
    else that escapes a view is logged and reported as a generic failure.
    """

    def __init__(self, message, code="error", status=http_status.HTTP_400_BAD_REQUEST):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status = status


class NotFoundError(ApiError):
    def __init__(self, message, code="not_found"):
        super().__init__(message, code, http_status.HTTP_404_NOT_FOUND)


class ServiceUnavailableError(ApiError):
    """An upstream dependency (LLM, embeddings) failed."""

    def __init__(self, message, code="service_unavailable"):
        super().__init__(message, code, http_status.HTTP_503_SERVICE_UNAVAILABLE)


def success(data, status=http_status.HTTP_200_OK):
    return Response({"success": True, "data": data}, status=status)


def error(message, code="error", status=http_status.HTTP_400_BAD_REQUEST, details=None):
    body = {"code": code, "message": message}
    if details:
        body["details"] = details
    return Response({"success": False, "error": body}, status=status)


def exception_handler(exc, context):
    """DRF hook. Keeps internal details in the log, not in the response body."""
    if isinstance(exc, ApiError):
        return error(exc.message, exc.code, exc.status)

    if isinstance(exc, ValidationError):
        return error(
            "Some of the information sent was invalid.",
            "validation_error",
            http_status.HTTP_400_BAD_REQUEST,
            details=exc.detail,
        )

    if isinstance(exc, (Http404, NotFound)):
        return error("We could not find what you were looking for.", "not_found", 404)

    if isinstance(exc, APIException):
        response = drf_exception_handler(exc, context)
        return error(str(exc.detail), getattr(exc, "default_code", "error"), response.status_code)

    logger.exception("Unhandled error in %s", context.get("view"))
    return error(
        "Something went wrong on our side. Please try again.",
        "internal_error",
        http_status.HTTP_500_INTERNAL_SERVER_ERROR,
    )

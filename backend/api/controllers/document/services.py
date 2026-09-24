"""Knowledge-base files: upload, process into embeddings, list, delete.

Processing runs off the request thread so the frontend can poll `status`.
"""

import logging
import threading

from django.db import connections

from api.responses import ApiError
from api.services import embeddings
from api.services.extraction import chunk_text, clean_text, extract_text, validate_upload
from api.services.lookups import get_chatbot, get_document
from database.models import Document, DocumentChunk, DocumentStatus
from database.serializers import DocumentSerializer

logger = logging.getLogger(__name__)


def list_documents(chatbot_id) -> list[dict]:
    chatbot = get_chatbot(chatbot_id)
    documents = Document.objects.filter(chatbot=chatbot)
    return DocumentSerializer(documents, many=True).data


def upload_documents(chatbot_id, files) -> list[dict]:
    """Validate everything first, then accept the batch and start processing."""
    chatbot = get_chatbot(chatbot_id)
    if not files:
        raise ApiError("No files were uploaded.", code="no_files")

    uploads = []
    for upload in files:
        validate_upload(upload.name, upload.size)
        uploads.append((upload.name, upload.size, upload.read()))

    documents = []
    for name, size, content in uploads:
        document = Document.objects.create(
            chatbot=chatbot, name=name, size=size, status=DocumentStatus.PENDING
        )
        start_processing(document.pk, name, content)
        documents.append(document)

    return DocumentSerializer(documents, many=True).data


def delete_document(chatbot_id, document_id) -> None:
    """Removes the file and its chunks, so it stops influencing answers."""
    chatbot = get_chatbot(chatbot_id)
    get_document(document_id, chatbot).delete()


def start_processing(document_id, name: str, content: bytes) -> None:
    """Run `process_document` in the background.

    A thread keeps the deployment free of a broker. If you move to multiple
    workers with restarts, swap this for a Celery/RQ task - `process_document`
    itself is already a plain function that takes ids and bytes.
    """
    thread = threading.Thread(
        target=_process_in_thread, args=(document_id, name, content), daemon=True
    )
    thread.start()


def _process_in_thread(document_id, name: str, content: bytes) -> None:
    try:
        process_document(document_id, name, content)
    finally:
        # The thread has its own DB connection; don't leak it.
        connections.close_all()


def process_document(document_id, name: str, content: bytes) -> None:
    """Extract, clean, chunk, embed and store. Status ends at READY or FAILED."""
    try:
        document = Document.objects.get(pk=document_id)
    except Document.DoesNotExist:
        logger.warning("Document %s vanished before processing", document_id)
        return

    _set_status(document, DocumentStatus.PROCESSING)
    try:
        text = clean_text(extract_text(name, content))
        if not text:
            raise ApiError(f"'{name}' contains no readable text.", code="empty_document")

        chunks = chunk_text(text)
        vectors = embeddings.embed_documents(chunks)

        DocumentChunk.objects.bulk_create(
            [
                DocumentChunk(
                    chatbot_id=document.chatbot_id,
                    document=document,
                    position=position,
                    text=chunk,
                    embedding=embedding,
                )
                for position, (chunk, embedding) in enumerate(zip(chunks, vectors, strict=True))
            ]
        )
        document.chunk_count = len(chunks)
        document.error = ""
        _set_status(document, DocumentStatus.READY, fields=["chunk_count", "error"])
    except ApiError as exc:
        _fail(document, exc.message)
    except Exception:
        logger.exception("Processing failed for document %s", document_id)
        _fail(document, "We could not process this file.")


def _set_status(document: Document, status: str, fields: list[str] | None = None) -> None:
    document.status = status
    document.save(update_fields=["status", "updated_at", *(fields or [])])


def _fail(document: Document, message: str) -> None:
    # Drop any partial chunks so a failed file never feeds retrieval.
    DocumentChunk.objects.filter(document=document).delete()
    document.error = message
    document.chunk_count = 0
    _set_status(document, DocumentStatus.FAILED, fields=["error", "chunk_count"])

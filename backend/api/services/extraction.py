"""Turning an uploaded file into clean text chunks.

Pure functions: nothing here touches the database or the network.
"""

import csv
import io
import json
import logging
import re

from django.conf import settings

from api.responses import ApiError

logger = logging.getLogger(__name__)

PLAIN_TEXT_EXTENSIONS = {".txt", ".md", ".csv", ".json"}
SUPPORTED_EXTENSIONS = {".pdf", ".docx", *PLAIN_TEXT_EXTENSIONS}


def file_extension(name: str) -> str:
    _, dot, suffix = name.rpartition(".")
    return f".{suffix.lower()}" if dot else ""


def validate_upload(name: str, size: int) -> None:
    """Raise ApiError if the file cannot be accepted."""
    extension = file_extension(name)
    if extension not in SUPPORTED_EXTENSIONS:
        raise ApiError(
            f"'{name}' is not a supported file type. "
            f"Allowed: {', '.join(sorted(SUPPORTED_EXTENSIONS))}.",
            code="unsupported_file",
        )
    if size <= 0:
        raise ApiError(f"'{name}' is empty.", code="empty_file")
    if size > settings.MAX_UPLOAD_SIZE:
        limit_mb = settings.MAX_UPLOAD_SIZE // (1024 * 1024)
        raise ApiError(f"'{name}' is larger than {limit_mb} MB.", code="file_too_large")


def extract_text(name: str, content: bytes) -> str:
    """Extract raw text from a supported file. Raises ApiError if unreadable."""
    extension = file_extension(name)
    try:
        if extension == ".pdf":
            return _extract_pdf(content)
        if extension == ".docx":
            return _extract_docx(content)
        if extension == ".json":
            return _extract_json(content)
        if extension == ".csv":
            return _extract_csv(content)
        return _decode(content)
    except ApiError:
        raise
    except Exception as exc:
        logger.exception("Could not extract text from %s", name)
        raise ApiError(f"We could not read '{name}'.", code="extraction_failed") from exc


def clean_text(text: str) -> str:
    """Collapse the whitespace noise that extraction leaves behind."""
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def chunk_text(text: str) -> list[str]:
    """Split text into overlapping chunks, preferring paragraph boundaries."""
    size = settings.CHUNK_SIZE
    overlap = min(settings.CHUNK_OVERLAP, size - 1)

    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = start + size
        if end < len(text):
            # Back off to the last paragraph or sentence break in this window.
            window = text[start:end]
            split_at = max(window.rfind("\n\n"), window.rfind(". "))
            if split_at > size // 2:
                end = start + split_at + 1
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = end - overlap
    return chunks


def _decode(content: bytes) -> str:
    return content.decode("utf-8", errors="replace")


def _extract_pdf(content: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(content))
    return "\n\n".join(page.extract_text() or "" for page in reader.pages)


def _extract_docx(content: bytes) -> str:
    import docx

    document = docx.Document(io.BytesIO(content))
    return "\n".join(paragraph.text for paragraph in document.paragraphs)


def _extract_json(content: bytes) -> str:
    # Pretty-print so the structure survives chunking as readable lines.
    return json.dumps(json.loads(_decode(content)), indent=2, ensure_ascii=False)


def _extract_csv(content: bytes) -> str:
    rows = csv.reader(io.StringIO(_decode(content)))
    return "\n".join(", ".join(row) for row in rows)

# API

Base path: `/api/`. Local default: `http://localhost:8000/api`.

The frontend expects `NEXT_PUBLIC_API_URL` to include the `/api` prefix.

## Envelope

```json
{ "success": true, "data": {} }
```

```json
{ "success": false, "error": { "code": "…", "message": "…", "details": {} } }
```

No authentication header is required. Every route is public. See [SECURITY.md](SECURITY.md).

## Chatbots

| Method | Path | Body |
|---|---|---|
| `GET` | `/api/chatbots/` | — |
| `POST` | `/api/chatbots/` | `{ "name", "description?", "system_prompt" }` |
| `GET` | `/api/chatbots/{id}/` | — |
| `PATCH` | `/api/chatbots/{id}/` | any of the create fields |
| `DELETE` | `/api/chatbots/{id}/` | — |

Chatbot object:

```json
{
  "_id": "…",
  "name": "Admissions bot",
  "description": "",
  "system_prompt": "You answer only from uploaded admissions pages.",
  "document_count": 2,
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

## Documents

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/chatbots/{id}/documents/` | List |
| `POST` | `/api/chatbots/{id}/documents/` | Multipart field `files` |
| `DELETE` | `/api/chatbots/{id}/documents/{document_id}/` | Deletes the document and its chunks |

Accepted types: `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, `.json`. Default max size is 20 MB (`MAX_UPLOAD_SIZE`).

```json
{
  "_id": "…",
  "name": "policy.pdf",
  "size": 120034,
  "status": "ready",
  "error": "",
  "chunk_count": 14,
  "created_at": "…",
  "updated_at": "…"
}
```

`status` is `pending`, `processing`, `ready`, or `failed`.

## Conversations

| Method | Path |
|---|---|
| `GET`, `POST` | `/api/chatbots/{id}/conversations/` |
| `GET` | `/api/conversations/{id}/` |

A conversation is `{ _id, chatbot_id, created_at, updated_at }`. The detail route adds `messages`: `{ _id, role, content, created_at }` with `role` of `user` or `assistant`.

## Chat

`POST /api/chatbots/{id}/chat/`

```json
{ "message": "What is the refund window?", "conversation_id": "optional" }
```

`message` max length is 8000 characters. Omitting `conversation_id` starts a thread.

```json
{
  "success": true,
  "data": {
    "conversation_id": "…",
    "message": {
      "_id": "…",
      "role": "assistant",
      "content": "…",
      "created_at": "…"
    }
  }
}
```

Without `LLM_API_KEY`, document processing fails and chat responds with HTTP 503. Chatbot and document screens still work.

## Errors worth handling in a client

| Situation | Result |
|---|---|
| Unknown chatbot or document id | Failure envelope, not an empty success |
| Upload type or size rejected | Failure envelope from `extraction.validate_upload` |
| Model provider down or unconfigured | 503 on chat and on processing |

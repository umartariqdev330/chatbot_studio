# Database

Application data is MongoDB, database name `rag_chatbot` unless `MONGODB_DATABASE` is set. Connection string: `MONGODB_URI` (default `mongodb://localhost:27017/`).

Django's migrations run against this database through `django-mongodb-backend`. Primary keys are ObjectIds and appear as `_id` in the API.

## Collections

### `chatbots`

| Field | Type | Notes |
|---|---|---|
| `name` | string | Required |
| `description` | string | Optional |
| `system_prompt` | string | Role and domain for this bot |
| `created_at`, `updated_at` | datetime | |

### `documents`

| Field | Type | Notes |
|---|---|---|
| `chatbot` | reference | Owning bot |
| `name` | string | Original filename |
| `size` | int | Bytes |
| `status` | string | `pending`, `processing`, `ready`, `failed` |
| `error` | string | Set when status is `failed` |
| `chunk_count` | int | |
| `created_at`, `updated_at` | datetime | |

### `document_chunks`

| Field | Type | Notes |
|---|---|---|
| `chatbot` | reference | Denormalized so retrieval does not join through a foreign bot |
| `document` | reference | |
| `position` | int | Order inside the file |
| `text` | string | The passage |
| `embedding` | float array | `text-embedding-3-small` by default |
| `created_at` | datetime | |

Retrieval loads chunks for one chatbot whose document status is `ready`, then ranks them in process. There is no separate vector collection.

### `conversations`

| Field | Type | Notes |
|---|---|---|
| `chatbot` | reference | |
| `created_at`, `updated_at` | datetime | |

### `messages`

| Field | Type | Notes |
|---|---|---|
| `conversation` | reference | |
| `role` | string | `user` or `assistant` |
| `content` | string | |
| `created_at` | datetime | |

## Relationships

```text
chatbots 1 ── * documents 1 ── * document_chunks
chatbots 1 ── * conversations 1 ── * messages
document_chunks.chatbot ──► chatbots     (same id as the parent document's bot)
```

Deleting a document deletes its chunks. Deleting a chatbot removes the bot that those rows point at. Callers should treat bot deletion as deleting its documents, conversations, and messages.

## Indexing expectations

The hot query is chunks by chatbot. An index on `document_chunks.chatbot` matches that filter. Message history is the latest N rows for one conversation.

## What is intentionally absent

There is no `users` collection. Ownership is not represented. Any client that can reach MongoDB, or the unauthenticated API in front of it, can read every bot. See [SECURITY.md](SECURITY.md).

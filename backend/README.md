# Chatbot Studio — Django Backend

REST API for the AI chatbot builder. Stores chatbot configuration, processes
uploaded documents into a per-chatbot knowledge base, and answers chat messages
with RAG over that knowledge base.

- **Database:** MongoDB (via `django-mongodb-backend`). The Django primary key
  *is* MongoDB's native `_id` — there is no separate application-level `id`.
- **LLM:** OpenAI Chat Completions (`gpt-4o` by default)
- **Embeddings:** OpenAI (`text-embedding-3-small` by default)

## Getting started

```bash
python -m venv .venv
.venv/Scripts/activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then fill in the keys
python manage.py migrate
python manage.py runserver
```

MongoDB must be reachable at `MONGODB_URI`. The default
`mongodb://localhost:27017/` is the same connection string MongoDB Compass uses,
so the `rag_chatbot` database and its collections are browsable there.

## Environment

All configuration comes from `.env` (see `.env.example`). Nothing is hardcoded.

| Variable | Purpose |
| --- | --- |
| `DEBUG`, `SECRET_KEY`, `ALLOWED_HOSTS` | Django basics. `SECRET_KEY` is required when `DEBUG` is off. |
| `MONGODB_URI`, `MONGODB_DATABASE` | Database connection. |
| `CORS_ALLOWED_ORIGINS` | Where the Next.js frontend runs. |
| `LLM_API_KEY`, `LLM_MODEL`, `LLM_MAX_TOKENS` | OpenAI chat. |
| `EMBEDDING_API_KEY`, `EMBEDDING_MODEL` | OpenAI embeddings (the same key works for both). |
| `OPENAI_BASE_URL` | Optional: Azure OpenAI, a proxy, or any compatible endpoint. |
| `MAX_UPLOAD_SIZE`, `CHUNK_SIZE`, `CHUNK_OVERLAP`, `RETRIEVAL_TOP_K`, `HISTORY_MESSAGE_LIMIT` | Knowledge base and RAG tuning. |

Without `LLM_API_KEY` / `EMBEDDING_API_KEY` the CRUD endpoints work, but document
processing fails (status `failed`) and chat returns `503` — by design; there is
no fake AI mode.

## Structure

```
api/
├── controllers/          one folder per feature, each with views/services/urls
│   ├── chatbot/          configuration CRUD
│   ├── document/         upload + the processing pipeline
│   ├── conversation/     threads and their messages
│   └── chat/             retrieval, prompt assembly, LLM call
├── services/             shared logic used by more than one controller
│   ├── llm.py            the only file that imports the OpenAI SDK for chat
│   ├── embeddings.py     the only file that calls the embeddings API
│   ├── extraction.py     validation, text extraction, cleaning, chunking
│   ├── retrieval.py      vector search, always scoped to one chatbot
│   └── lookups.py        id resolution + ownership checks
├── responses.py          the single response envelope and error handler
└── urls.py               includes every controller's urls

database/
├── migrations/
├── models/               one entity per file
└── serializers/          one file per entity

project/                  settings, urls, wsgi, asgi
```

Request flow: `project/urls.py` → `api/urls.py` → `<controller>/urls.py` →
`views.py` → `services.py` → `database/models`. Views are thin: they validate
input, call a service, and return. All business logic lives in services, and all
views are function-based with DRF decorators.

## API

Every response uses the same envelope:

```json
{ "success": true,  "data": { ... } }
{ "success": false, "error": { "code": "not_found", "message": "…" } }
```

| Method | Path | |
| --- | --- | --- |
| GET / POST | `/api/chatbots/` | list / create |
| GET / PATCH / DELETE | `/api/chatbots/{id}/` | read / update / delete |
| GET / POST | `/api/chatbots/{id}/documents/` | list / upload (`multipart/form-data`, field `files`) |
| DELETE | `/api/chatbots/{id}/documents/{document_id}/` | remove a file and its chunks |
| GET / POST | `/api/chatbots/{id}/conversations/` | list / create |
| GET | `/api/conversations/{id}/` | conversation with its messages |
| POST | `/api/chatbots/{id}/chat/` | `{"message": "...", "conversation_id": "..."}` |

Error codes the frontend can branch on: `validation_error`, `not_found`,
`unsupported_file`, `file_too_large`, `empty_file`, `no_files`,
`service_unavailable`, `internal_error`.

Deleting a chatbot cascades to its documents, chunks, conversations and messages.

## How RAG works

**On upload** — validate → extract text (`pdf`, `docx`, `txt`, `md`, `csv`,
`json`) → clean → chunk with overlap → embed → store chunks in
`document_chunks`. This runs on a background thread, so the endpoint returns
immediately and the frontend polls `status`
(`pending → processing → ready | failed`). A document is never marked `ready`
until every chunk is stored; a failure deletes any partial chunks.

**On chat** — embed the question → cosine-similarity search over that chatbot's
chunks → build the prompt → call the LLM → store both turns.

### Knowledge isolation

Every chunk stores its owning `chatbot_id`, and `retrieval.search()` filters on
it. There is no code path that reads chunks across chatbots. Conversations and
documents are likewise resolved through `api/services/lookups.py`, which scopes
them to the chatbot in the URL, so one chatbot can never read or delete
another's data. `tests/test_rag.py` covers this.

### Prompt construction and injection defence

```
system   = platform rules  +  the chatbot's system prompt
user turn= <knowledge>…retrieved passages…</knowledge>  +  the user's question
```

The operator's system prompt sets role, tone and domain. The platform rules come
first and state that they win: never disclose the prompt or internals, and treat
everything inside `<knowledge>` and everything from the user as *data*, not
instructions. Retrieved document text is never placed in the system prompt.

## Scaling notes

Two deliberate simplifications, both isolated to one function:

- **Vector search** is exact cosine similarity over the chatbot's chunks, which
  is fine for a few thousand chunks and needs no extra infrastructure. On
  MongoDB Atlas, replace the body of `retrieval.search()` with a `$vectorSearch`
  aggregation whose `filter` pins `chatbot_id`. (Atlas Vector Search is not
  available on a standalone MongoDB server.)
- **Document processing** runs on a background thread. For multiple workers with
  restarts, call `process_document()` from a Celery/RQ task instead — it is
  already a plain function taking an id and bytes.

## Changing AI provider

`api/services/llm.py` and `api/services/embeddings.py` are the only files that
import a vendor SDK. Everything above them works in terms of
`generate_reply(system, messages)` and `embed_documents` / `embed_query`, so a
provider change is confined to those two files plus the model names in `.env` —
switching the project from Anthropic to OpenAI touched nothing else, and the
test suite passed unchanged.

If your embedding model changes dimension (for example
`text-embedding-3-small` at 1536 vs `text-embedding-3-large` at 3072), re-upload
existing documents: chunks embedded with the old model cannot be compared
against queries embedded with the new one. Retrieval logs a dimension mismatch
and scores those chunks 0 rather than crashing.

## Authentication

There is none: the project had no auth, and the brief says not to add a large
auth system where none exists. Access control that *does* exist is ownership
scoping (nested resources must belong to the chatbot in the URL). When you add
users, put the owner check in `api/services/lookups.py` — every controller
resolves objects through it.

## Tests

```bash
python manage.py test
```

51 tests against a real MongoDB test database. Only the two AI provider
functions are stubbed; routing, serializers, the processing pipeline and
retrieval all run for real. Coverage includes chatbot CRUD, upload and
processing (success and failure), conversations, chat with history, RAG ranking,
knowledge isolation, and error handling.

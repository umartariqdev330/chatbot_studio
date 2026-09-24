# Chatbot Studio

A full-stack **RAG (Retrieval-Augmented Generation) chatbot builder**. Create
custom AI chatbots, give each one a system prompt and its own knowledge base of
uploaded documents, then chat with it. Answers are grounded in the documents
you uploaded to that chatbot.

## Features

- **Create and manage chatbots:** name, description and a custom system prompt
  that sets each bot's role, tone and domain.
- **Per-chatbot knowledge base:** upload `pdf`, `docx`, `txt`, `md`, `csv` and
  `json` files (up to 20 MB each). They are processed in the background into
  searchable chunks.
- **RAG chat:** each question is answered with the most relevant passages from
  that chatbot's documents, plus recent conversation history.
- **Knowledge isolation:** a chatbot can only ever search its own documents.
- **Conversation history:** threads and messages are stored and can be reopened.
- **Markdown replies:** the chat UI renders formatted answers (tables, lists,
  code).

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Django 6, Django REST Framework |
| Database | MongoDB (via `django-mongodb-backend`) |
| LLM | OpenAI Chat Completions (`gpt-4o` by default) |
| Embeddings | OpenAI (`text-embedding-3-small` by default) |
| File parsing | `pypdf`, `python-docx` |

## How it works

```
┌──────────────┐   REST (JSON)   ┌──────────────────┐      ┌──────────┐
│   Next.js    │ ──────────────▶ │  Django REST API │ ───▶ │ MongoDB  │
│   frontend   │ ◀────────────── │                  │      └──────────┘
└──────────────┘                 │                  │      ┌──────────┐
                                 │                  │ ───▶ │  OpenAI  │
                                 └──────────────────┘      └──────────┘
```

**When you upload a document:**
validate → extract text → clean → split into overlapping chunks → embed each
chunk → store the chunks and embeddings in MongoDB. The document status goes
`pending → processing → ready` (or `failed`), and the frontend polls until it
finishes.

**When you send a message:**
embed the question → cosine-similarity search over *that chatbot's* chunks →
build the prompt (platform rules + the chatbot's system prompt + retrieved
passages + chat history) → call the LLM → save both messages.

Retrieved document text is passed as data inside a `<knowledge>` block, never
placed in the system prompt, to defend against prompt injection from uploaded
files.

## Project structure

```
Rag/
├── backend/     Django REST API: models, RAG pipeline, LLM + embeddings
│   ├── api/         controllers (chatbot, document, conversation, chat) and shared services
│   ├── database/    MongoDB models and serializers
│   ├── project/     Django settings and URL config
│   └── tests/       API and RAG test suite
└── frontend/    Next.js UI: dashboard, chatbot editor, uploads, chat
    └── src/         app routes, components, hooks, API services, types
```

## Getting started

### Prerequisites

- Python 3.12+
- Node.js 20+
- MongoDB running locally (default `mongodb://localhost:27017/`) or a remote URI
- An OpenAI API key

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # then set LLM_API_KEY and check MONGODB_URI
python manage.py migrate
python manage.py runserver        # http://localhost:8000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local        # NEXT_PUBLIC_API_URL=http://localhost:8000/api
npm run dev                       # http://localhost:3000
```

Open http://localhost:3000, create a chatbot, upload a few documents, wait for
them to show **ready**, and start chatting.

## Configuration

The backend reads everything from `backend/.env`. The most important settings:

| Variable | Purpose |
| --- | --- |
| `LLM_API_KEY` | OpenAI API key (also used for embeddings unless `EMBEDDING_API_KEY` is set) |
| `LLM_MODEL`, `EMBEDDING_MODEL` | Model names |
| `MONGODB_URI`, `MONGODB_DATABASE` | Database connection |
| `CORS_ALLOWED_ORIGINS` | Frontend origin (default `http://localhost:3000`) |
| `CHUNK_SIZE`, `CHUNK_OVERLAP`, `RETRIEVAL_TOP_K` | RAG tuning |

Without an API key, the chatbot and document management screens still work,
but document processing fails and chat returns `503`.

## API overview

All endpoints are under `/api/` and return `{"success": true, "data": ...}` or
`{"success": false, "error": {"code", "message"}}`.

| Method | Path | Description |
| --- | --- | --- |
| GET / POST | `/chatbots/` | List / create chatbots |
| GET / PATCH / DELETE | `/chatbots/{id}/` | Read / update / delete a chatbot |
| GET / POST | `/chatbots/{id}/documents/` | List / upload documents |
| DELETE | `/chatbots/{id}/documents/{document_id}/` | Delete a document and its chunks |
| GET / POST | `/chatbots/{id}/conversations/` | List / create conversations |
| GET | `/conversations/{id}/` | A conversation with its messages |
| POST | `/chatbots/{id}/chat/` | Send a message and get a reply |

## Running tests

```bash
cd backend
python manage.py test
```

The tests run against a real MongoDB test database; only the OpenAI calls are
stubbed.

## More documentation

- [backend/README.md](backend/README.md): architecture, the RAG pipeline,
  prompt construction, scaling notes and how to switch AI providers.
- [frontend/README.md](frontend/README.md): UI structure, how the frontend
  talks to the API, and file upload handling.

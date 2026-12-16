# Architecture

**Chatbot Studio** is a multi-bot RAG builder. Each chatbot has its own system prompt and its own documents. A question is answered from that bot's chunks only.

| Layer | Choice |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| API | Django 6.1, Django REST Framework 3.18 |
| Database | MongoDB through `django-mongodb-backend` 6.1 |
| Models | OpenAI chat (`gpt-4o` by default) and `text-embedding-3-small` |

```mermaid
flowchart LR
  UI[Next.js] -->|REST /api| API[Django]
  API --> MG[(MongoDB)]
  API --> OA[OpenAI]
  UP[Upload] --> EX[extract and chunk]
  EX --> EM[embed]
  EM --> MG
  CHAT[Chat message] --> SE[cosine search scoped to chatbot]
  SE --> PR[prompt with knowledge block]
  PR --> OA
```

## Request path

Controllers live under `backend/api/controllers/` and stay thin. Services own extraction, retrieval, and the LLM call. Models and serializers live under `backend/database/`.

**Upload.** The file is checked for type and size, text is extracted (`pypdf`, `python-docx`, or plain text), cleaned, split, embedded, and stored. Document status moves `pending → processing → ready`, or `failed` with `error` set. The UI polls the document list.

**Chat.** The question is embedded. `retrieval.search` loads chunks whose parent document is `ready` and whose chatbot is the one in the URL. Similarity below `MIN_SIMILARITY` (0.2) is dropped. The prompt is platform rules, then the bot's system prompt, then a `<knowledge>` block of passages, then the last messages. The model reply and the user message are saved.

Defaults: chunk size 1200, overlap 200, top-k 5, history limit 10. Overrides: `CHUNK_SIZE`, `CHUNK_OVERLAP`, `RETRIEVAL_TOP_K`.

## Design choices

- **One knowledge base per bot, enforced in the query.** The filter is `chatbot` plus `document.status = ready`. A second bot cannot see the first bot's vectors because they are never loaded.
- **Retrieved text is data, not instructions.** Passages are wrapped in `<knowledge>` and the platform instructions tell the model to treat that block as untrusted content. This is the prompt-injection control for uploaded files. It is not a sandbox.
- **Processing status is part of the product.** Chat runs only on chunks from ready documents, so a half-parsed PDF cannot answer.
- **Embeddings sit on the chunk row.** At this corpus size, cosine similarity in the application is enough. A vector engine can replace `retrieval.search` without changing the HTTP API.
- **The API does not authenticate callers.** See [SECURITY.md](SECURITY.md). Isolation between bots is not isolation between people.

## Layout

```text
backend/api/            controllers and RAG services
backend/database/       MongoDB models and serializers
backend/project/        settings and root URLs
backend/tests/          API and retrieval tests
frontend/src/           App Router screens, hooks, API client
```

Tests call a real MongoDB and stub OpenAI.

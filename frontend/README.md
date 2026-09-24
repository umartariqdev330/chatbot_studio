# Chatbot Studio — Frontend

Next.js (App Router) + TypeScript + Tailwind CSS frontend for an AI chatbot builder.
Users create chatbots, write a system prompt, upload knowledge-base files, and chat.

It talks to the Django REST API in [`../backend`](../backend). There is no mock
layer any more — every screen reads and writes real data.

## Getting started

Start the backend first (see `../backend/README.md`), then:

```bash
npm install
npm run dev      # http://localhost:3000
```

## Environment

`.env.local` (copy from `.env.example`):

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

The backend must allow this origin — its `CORS_ALLOWED_ORIGINS` defaults to
`http://localhost:3000`.

## Structure

```
src/
├── app/                      routes (App Router)
│   ├── dashboard/            chatbot list, delete
│   ├── chatbots/new/         creation form + file selection
│   └── chatbots/[id]/        details, /edit, /chat
├── components/
│   ├── layout/               AppShell, Sidebar, Navbar
│   ├── ui/                   Button, Field, Card, Modal, Badge, States, icons
│   ├── chatbots/             ChatbotCard, ChatbotForm, SystemPromptEditor
│   ├── documents/            FileUploader, FileList, DocumentCard
│   └── chat/                 ChatWindow, MessageBubble, ChatInput, Markdown
├── hooks/                    useFetch, useChatbots, useChatbot, useDocuments, useChat
├── services/                 the only place that talks to the API
│   ├── api.ts                fetch/XHR, envelope unwrapping, ApiError
│   ├── mappers.ts            wire format <-> app types
│   └── chatbots.ts, documents.ts, chat.ts
├── lib/                      formatting and file validation
└── types/                    shared data contracts
```

State is local React state. Chatbot configuration, the knowledge base, and the
conversation are deliberately kept in separate hooks rather than one large object.

## How it talks to Django

Components never call `fetch`. Everything goes through `src/services/`, which
handles the two differences between the API and the UI's own types:

**The envelope.** Every backend response is `{"success": true, "data": …}` or
`{"success": false, "error": {"code", "message"}}`. [`api.ts`](src/services/api.ts)
unwraps it and throws an `ApiError` carrying the backend's message and code, so
callers only ever see the payload. Backend messages are already user-safe, so
they are shown as-is; anything unrecognised falls back to a generic message.

**The field names.** The API speaks snake_case and MongoDB `_id`; the UI speaks
camelCase and `id`. [`mappers.ts`](src/services/mappers.ts) is the only file that
knows both, so a backend field rename touches one file.

| API | UI |
| --- | --- |
| `_id` | `id` |
| `system_prompt` | `systemPrompt` |
| `document_count` | `documentCount` |
| `created_at` / `updated_at` | `createdAt` / `updatedAt` |
| `{conversation_id, message}` | `{conversationId, message}` |

## Endpoints used

| Method | Path |
| --- | --- |
| GET / POST | `/chatbots/` |
| GET / PATCH / DELETE | `/chatbots/{id}/` |
| GET / POST | `/chatbots/{id}/documents/` (upload is `multipart/form-data`, field `files`) |
| DELETE | `/chatbots/{id}/documents/{document_id}/` |
| POST | `/chatbots/{id}/chat/` |
| GET | `/conversations/{id}/` |

## File uploads

Validated in the browser before sending: `.pdf .docx .txt .csv .json .md`, max
20 MB each — the same rules the backend enforces, so bad files never leave the
page. The frontend never reads document contents; it only selects and sends.

After upload the backend processes files asynchronously, so the chatbot page
polls `/documents/` every 3s while any file is still `pending` or `processing`,
and stops once everything is `ready` or `failed`.

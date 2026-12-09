# Studio AI: files attached in the AI tab

Approved 2026-12-10. Steps 1 and 2 built 2026-12-10.

An editor attaches a PDF, .txt or .md file in the AI tab, and the AI uses it with each request on that page. The file is never stored in PostgreSQL: only its text is kept, in a memory-only Redis, for the session.

## 1. What editors see

- **📎 Attach file** under "What should AI do?": one file, PDF, .txt or .md, up to 10 MB.
- After upload, a chip: "texas-sr22.pdf · 2 pages · kept for this session only", with ✕ to remove it.
- Each Ask AI then uses the file; the answer says "Used: Attached file: texas-sr22.pdf".
- A scanned PDF (no text) is refused with "No text found in this file". A file that is no longer kept is reported, and the chip goes away.

## 2. Storage

- `POST /api/studio/ai-files` (multipart: `file`, and the open page's `collection` and `id`) reads the text with `lib/documentText.ts`, the same reader as AI documents. The site is the page's, read with the editor's access. The file itself is dropped.
- The text is kept in Redis under `ai:file:<random 128-bit id>`, as JSON with the user, site, name and chunks. It expires **2 hours after its last use**: each request that uses it starts the time again.
- Only the user who attached it can use it, and only on its site.
- It is deleted at once on ✕, when the editor closes, and when the browser tab closes (`DELETE /api/studio/ai-files/:id`, sent with `keepalive`). Otherwise it expires.
- The Redis is `redis-ai` in `docker-compose.yml` (port 6381). It is started with `--save '' --appendonly no`, so it never writes to disk and a restart forgets everything. It is capped at 256 MB and drops the keys closest to expiring first. The API's Redis (port 6380) saves to disk and is not used for this.
- Setting: `AI_FILES_REDIS_URL` in the CMS `.env`. Unset: the 📎 button is hidden and the endpoints answer 404.

## 3. How the AI uses it

- The file's text is a reference block: data, not instructions (`withAttachment` in `studio/lib/ai/context.ts`).
- When the whole file fits in `AI_CONTEXT_CHARS` (after the guides and examples), all of it is sent. Otherwise only the parts that best match the instruction are sent (BM25, as for documents).
- It comes before the topic's documents: those are left out first when the budget is short.
- Only the AI tab uses attachments for now. New page with AI and ✨ do not.

## 4. Steps

1. **Built:** the Redis store, upload and delete endpoints, the chip, and using the file in the AI tab. Code: `studio/lib/ai/attachments.ts`, `attachments-server.ts`, `endpoints/aiFiles.ts`, `components/editor/AiTab.tsx`. Tests: `attachments.test.ts`, `aiFiles.int.test.ts`.
2. **Built:** the AI may answer with up to 3 questions instead of changes when the instruction is unclear or the reference material and the page disagree.
   - The tab shows them in "The AI has some questions", with **Your answer**, **Send answer**, **Skip: do your best** and **Cancel**.
   - The questions and answers (`conversation` on the edit request: `{ from: 'ai' | 'editor', text }`) go with the next request, and the prompt lists them so nothing is asked twice. **Try again** sends them again. A new instruction starts a new conversation. It is kept only in the tab.
   - At most 2 question rounds per instruction (`AI_QUESTION_ROUNDS`). After that the prompt forbids questions, and `tidyEdit` drops any that come anyway; the AI does its best and says what it assumed in its note.
   - The sample AI asks about vague instructions such as "Improve this page", so the flow works without a key.
   - Each round is one more request, and only when the AI has a question.

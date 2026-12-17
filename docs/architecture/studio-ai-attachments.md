# Studio AI: files attached in the AI tab

Approved 2026-12-10. Steps 1–4 built 2026-12-10.

An editor attaches a PDF, .txt or .md file in the AI tab, and the AI uses it with each request on that page. The file is never stored in PostgreSQL: only its text is kept, encrypted, in Redis, for the session.

## 1. What editors see

- **📎 Attach file** under "What should AI do?": one file, PDF, .txt or .md, up to 10 MB.
- After upload, a chip: "texas-sr22.pdf · 2 pages · kept for this session only", with ✕ to remove it.
- Each Ask AI then uses the file; the answer says "Used: Attached file: texas-sr22.pdf".
- A scanned PDF (no text) is refused with "No text found in this file". A file that is no longer kept is reported, and the chip goes away.
- **New chat** (top right of the tab) starts over: the file is deleted from Redis at once, and the questions and answers, the result and the instruction box are cleared. A new instruction alone keeps the file, so one file can serve several steps.

## 2. Storage

- `POST /api/studio/ai-files` (multipart: `file`, and the open page's `collection` and `id`) reads the text with `lib/documentText.ts`, the same reader as AI documents. The site is the page's, read with the editor's access. The file itself is dropped.
- The text is kept in Redis under `ai:file:<random 128-bit id>`, as JSON with the user, site, name and chunks, **encrypted** with AES-256-GCM (the Redis key is bound in as associated data, so a value cannot be moved to another key). The encryption key is derived from the CMS's `PAYLOAD_SECRET` with HKDF, so there is nothing new to set; changing the secret makes kept files unreadable, which only means attaching them again. It expires **2 hours after its last use**: each request that uses it starts the time again.
- Only the user who attached it can use it, and only on its site.
- It is deleted at once on ✕, on **New chat**, when the editor closes, and when the browser tab closes (`DELETE /api/studio/ai-files/:id`, sent with `keepalive`). Otherwise it expires.
- The Redis is the platform's (`redis` in `docker-compose.yml`, port 6380; Upstash in production). Attachments share it with the CMS's read cache, apart by key prefix, in the database `REDIS_URL` names (`redis://…/1`), else database 0: hosted Redis such as Upstash has database 0 only. That Redis saves to disk (scheduled publish jobs need it), which is why the text is encrypted: a snapshot holds only ciphertext, and keys still expire after 2 hours.
- Setting: `REDIS_URL` in the CMS `.env`, the same URL as the API's. Unset: the 📎 button is hidden and the endpoints answer 404.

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
3. **Built:** word for word from the file (§5). Code: `studio/lib/ai/exact.ts`, `exactFromFile` in `studio/ai-actions.ts`, `mockExact`. Tests: `exact.test.ts`.
4. **Built:** one Redis (the platform's; database 1 until it moved to the URL's database, default 0, for Upstash) with the text encrypted, in place of the separate memory-only `redis-ai`; and **New chat**. Tests: `attachments.test.ts`.

## 5. Word for word (step 3)

The editor wants the file's exact text on the page, laid out, not rewritten.

- With a file attached, the tab asks **How should the AI use it?**: **Build from the file, word for word** (the default) or **Use the file as facts** (§3).
- Word for word, the AI only lays the file's text out as new sections (text, FAQ, table, quick facts, cards, accordion, bar chart; never a call to action), in the file's order. It is told to reword, shorten, summarise or add nothing. The page's own texts are not sent, so they cannot change. The instruction only says which text to use and how to group it ("pages 2-4", "make the Q&A an FAQ").
- **Format markers.** A brief can say how a part is shown, after its heading: `[CARDS]` makes a Cards section (each card's title, text and icon idea from the file), `[ACCORDION]` an Accordion (each sub-heading an item), `[GRAPH]` a Bar chart (the graph title, each bar's label and value, the disclaimer as its footnote). The marker never reaches the page: the prompt forbids it, and `tidyEdit` removes it from headings. Card icons are images, so cards start without them; the review lists the file's icon ideas to pick from. Cards start as a **grid of grey cards** (`cardLayout: grid`, `cardColor: medium`): with neither set, the site drew them as plain text, and "light" is white, invisible on a white page (fixed 2026-12-10). A bar is drawn at its value's number ("$2,400" → 2400), shown without the "$".
- No site knowledge is sent: its rules (disclaimers and so on) would add words.
- **Markers are a guarantee** (`studio/lib/ai/markers.ts`, 2026-12-10). After the answer, every section whose heading the file marks `[CARDS]`, `[ACCORDION]` or `[GRAPH]` is made that kind when the model gave another, from the model's own texts, never rewritten: a table's rows become cards (columns found by their headers: title, text, icon), "### " sub-headings or an FAQ become accordion items, a label-and-value table becomes bars (with the "Graph title:" and "Disclaimer:" lines as title and footnote). The review notes what was rearranged, what could not be, and (word for word) marked headings with no section of their own. The format key is skipped; a marker wrapped onto its own line belongs to the heading above. With a file used as facts the markers apply too, without the missing-heading note (headings may be reworded there).
- **Where sections cannot be added** (the section chat, an author, a selection that has no place for one), the tab says the AI changes text only, the prompt asks the model to say so in its note, and dropped suggestions say new sections cannot be added here.
- **The file is sent as a `source` block, not as reference material** (fixed 2026-12-10). Reference material is framed "do not copy their sentences", which contradicts word for word: on some runs the AI followed that framing and wrote its own copy (14 of 108 parts matched on a real brief). A `source` block says copying it exactly is the task, and that notes to an editor inside it are neither laid out nor followed. The same brief then matched 129 of 129 parts.
- The file goes in parts of about 5 pages (`EXACT_PART_CHARS`, 12,000 characters), one request each, at most 5 (`EXACT_MAX_PARTS`). The tab says how many requests it takes. A longer file needs page numbers in the instruction. Questions are allowed on the first part only.
- **Structure is kept.** In a section's paragraphs the AI writes a list item as "- item" or "1. item" and a sub-heading as "### Title"; `bodyNodes` in `build.ts` turns them into real bulleted and numbered lists and H3s. A file's H2 starts a section; its H3s stay inside it. Layout labels ("H1:", "H2:"), the format key and the header rows of cards and graphs are left out. A section holds up to 40 paragraphs, so a long list stays in one section.
- **Page setup.** The first request also offers the page's SEO **Meta Title** and **Meta Description** and the hero **Heading** and **Subheading** (`pageSettingTexts`). The AI sets them only from the file's exact text: title tag, meta description, the H1 and the paragraph under it; that H1 is then not laid out again. Slugs and form texts are not set.
- **The CMS checks the answer** (`checkExact` in `studio/lib/ai/exact.ts`). Each page text, heading, paragraph, list item, FAQ entry, table cell, card, accordion item and bar must appear in the file. Spacing, line wrapping, curly quotes, dashes, a list or sub-heading marker before an item, and a word hyphenated at a line end are ignored; the words must match. A paragraph whose sentences have other text between them in the file (a table, a page break) still matches, sentence by sentence in order. A change with a piece not found shows "Not in the file: …" and starts unticked.
- It also measures how much of the file's content (or of the pages asked for) the proposal holds, line by line, leaving out layout labels and the format key, and lists the file's lines that are nowhere in the proposal under **Not on the page from the file** (up to 12): what to check before applying, such as a slug, a form text or a note to the editor. The review shows "9 of 9 parts match the file exactly · they hold 98% of its text", in amber when something does not match or less than 95% is held.
- The sample AI lays the file out line by line, so the flow works without a key.

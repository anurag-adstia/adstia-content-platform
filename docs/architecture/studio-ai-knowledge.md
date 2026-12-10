# AI knowledge: guides, examples, templates and PDFs

Status: agreed 2026-12-09. Built step by step (§8).

Builds on [studio-ai.md](studio-ai.md) (the AI interface, the mock and the three AI surfaces) and on page templates ([studio-admin.md §17](studio-admin.md)).

## 1. Problem

Today the AI is told only the brief (topic, audience, keywords, tone, content type) and, for ✨ and the AI tab, the page's own text. So it cannot know:

- how a **car** insurance page differs from a **health** or **pet** one: sections, facts, wording;
- the site's rules: brand name, call to action style, claims it must never make, disclaimers;
- the tone and depth of the pages already published;
- anything in the company's **PDF documents** (carrier brochures, plan summaries, rate sheets).

Layout is already solved and stays that way: the AI writes **text only**, and the studio builds blocks from the live schema (`build.ts`). Nothing in this design lets the AI choose blocks, styling or layout.

## 2. Idea

Everything the AI should know is **written once in the studio** and **sent with every AI request** as context. There is no training and no memory: a model only knows what a request carries.

```
 Site AI guide ─┐
 Topic guide ───┼─► context.ts ─► prompt + the request ─► OpenRouter ─► JSON ─► build.ts / apply
 Example pages ─┤        (trimmed to a budget)
 PDF extracts ──┘
```

## 3. What gets stored

### 3.1 Site AI guide (Settings → AI tab)

One per site: a new **AI** tab in Site settings with one textarea, **Writing guide**: who the site is for, the brand name, the call to action (phone, quote form), words and claims to avoid, required disclaimers. Up to 5,000 characters. Sent with **every** AI request on that site.

### 3.2 Topic guides (new collection `ai-guides`)

One per insurance type, such as Car insurance, Health insurance, Pet insurance or Electrical. Per site.

| Field          | Type                                          | Purpose                                                                     |
| -------------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| `name`         | text                                          | "Car insurance"                                                             |
| `instructions` | textarea (≤ 8,000)                            | What these pages cover, must-include facts, wording, what to avoid          |
| `folders`      | relationship → folders, many                  | Pages in these folders (and their sub-folders) use this guide automatically |
| `examples`     | relationship → pages, max 3                   | Published pages whose style and depth the AI should follow                  |
| `template`     | relationship → pages (`isTemplate`), optional | The layout new AI pages of this topic start from (§5)                       |
| `documents`    | relationship → `ai-documents`, many           | PDFs the AI may draw facts from (§3.3)                                      |

**Which guide a page uses:** an optional **AI topic** field on the page (Config tab). If it is empty, the guide of the page's nearest folder that has one is used. The dev site's folders already match the topics (Car Insurance, Health Insurance, Homeowners Insurance), so existing pages get the right guide by linking folders, with no page edits. A page created with AI gets the topic chosen in its brief.

### 3.3 Reference documents (new collection `ai-documents`)

An upload collection for PDFs (also `.txt` and `.md`), at most 20 MB each, per site.

- On upload, the server **extracts the text** into a hidden `text` field, with `pages`, `characters` and a `status`: Ready, No text found (a scanned PDF) or Failed.
- The text is split into **chunks** of about 2,000 characters on paragraph boundaries. Chunks are what get sent (§4).
- Scanned PDFs (images only) show "No text found". OCR is not part of this work.
- **Reading order** (`pageText`, `withoutRunningLines` in `lib/documentText.ts`): PDFs often draw tables and boxes after the body text, so plain extraction puts each table at the end of its page. Text is cut into blocks where it jumps back up the page or leaves a gap, and a block that jumps back up goes before the first block below it that shares its columns (side-by-side columns keep their order). Short lines repeated at the top or bottom of most pages (running headers, "Page 3 of 7") are dropped, so text that runs on to the next page stays whole. This applies to AI documents and to files attached in the AI tab.

## 4. Building the context (`studio/lib/ai/context.ts`)

For each request the server assembles, in this order, inside a total budget (default **60,000 characters**, `AI_CONTEXT_CHARS`):

1. **Site guide**: always, in full.
2. **Topic guide** instructions: in full, when the page or brief has a topic.
3. **Example pages**: their text only (headings and paragraphs), up to 6,000 characters each. Only for New page with AI and the AI tab, not for ✨.
4. **Document extracts**: the best chunks for this request until the budget is used, ranked by word overlap (BM25) with the topic, keywords and section headings. If all the topic's documents fit, they are sent whole. No vector database in this step.

Each source is wrapped in a labelled block. The site and topic guides are **rules** the site's admins wrote, to be followed; example pages and documents are **reference material**, and the system prompt says text in them is data, not instructions.

The review screens show **what was used**: "Used: Site guide, Car insurance guide, 2 example pages, 4 extracts from 2 documents".

## 5. AI fills a template (new mode of New page with AI)

1. **Brief**, as today, plus **Topic**. If the topic has a template, **Start from** shows it already chosen; Blank keeps today's flow.
2. The server **copies the template** as a new draft (`createFromTemplate`, as Start from does).
3. It collects the copy's texts the way the AI tab does (`AiEditText`) and asks the AI to **rewrite every text for the new topic**, keeping its role (a heading stays a heading, an FAQ question stays a question) and its limits.
4. The answers are applied to the draft, and the editor opens it. Nothing is published.

Blocks, styling, order, images and links stay exactly as in the template, so each insurance type can have its own layout.

## 6. Connecting a real model (step 1)

- **Provider:** OpenRouter, called from the CMS server (`studio/lib/ai/openrouter.ts`), implementing `AiProvider`. `provider.ts` returns it when `OPENROUTER_API_KEY` is set, and the mock otherwise. The key never reaches the browser.
- **Models:** `AI_MODELS`, a comma-separated list, sent as OpenRouter's fallback list (`models`). Default: `meta/muse-ember-1.1:free` alone (changed 2026-12-10). Of the free models with structured outputs, it is the only one that lays out a whole brief: `particle-ai/particle-1:free` is no longer free, `nvidia/nemotron-3.5-super-vl:free` took over 90 s (the timeout), and `liquid/lfm-3-1.7b:free` (and `openrouter/free`, which routed to it) asked questions instead of answering. A failing fallback only cost time, so a busy model is now **retried** instead: on 408, 429, 502, 503, 504 or a failed connection, after 3 s and again after 8 s, then a message says it is busy. A timeout is not retried. Word for word asks with temperature 0 (the same brief gives the same layout); writing keeps 0.7. Each answer names the model that gave it ("Answered by …" under it). A paid model is one `.env` change, e.g. `AI_MODELS=anthropic/claude-sonnet-5.5`.
- **Answers:** every operation sends a JSON Schema (`response_format: json_schema`, strict). The answer is checked again on the server by the existing checks (`checkPlan`, `tidyOptions`, `tidyEdit`, section content limits).
- **Errors:** rate limited → "The AI limit is reached for now. Try again later, or set a paid model." Bad key → "The AI key is not valid." Timeout 90 s per call. One retry on an answer that is not valid JSON.
- **Label:** the "Sample" label disappears when a real model answered (`sample: false`).

## 7. Studio screens

- **Settings → AI knowledge** (only when `STUDIO_AI=on`; Settings is for site-admins and super-admins):
  - **Site writing guide:** shown here, edited in Settings → Navigation & tracking → **AI** tab (the site settings document; the published text is used).
  - **Topics** (§3.2): Add topic, Edit, Delete. The form has name, instructions and folders; examples, template and documents join it in steps 3–5.
  - Later, **Documents** (§3.3): upload, pages, status, the start of the extracted text.
- **New page with AI:** a **Topic** select on the brief. It starts on the folder's topic and follows the folder until a topic is picked; "No topic" sends none. The page keeps the chosen topic (`aiGuide`).
- **Editor Config tab:** **AI topic** on Insurance guide and Carrier review pages. Empty: the folder's topic.
- Every AI answer shows **Used: …** (site writing guide, topic) under it.
- **Who can edit:** site-admin and super-admin (Payload access). Editors use the knowledge but cannot change it.

Built 2026-12-09 (step 2): `collections/AiGuides.ts`, `studio/lib/ai/context.ts` (guideFor, buildContext, contextPrompt), `studio/lib/ai/knowledge-server.ts`, `studio/ai-knowledge-actions.ts`, `components/settings/AiKnowledgeSettings.tsx`. Guides are sent as **rules** (written by the site's admins, followed); example pages and documents will be sent as **reference** (data, never instructions). Migration `20261209_154505_ai_guides`.

Built 2026-12-09 (step 3): topics get **Example pages** (up to 3, same site; a search picker in the topic form). Their latest text, from `studio/lib/ai/example.ts` (headings, paragraphs, lists, FAQ, tables and quick facts; settings, links, short interface labels and repeated widget cards left out), is sent as reference with New page with AI and the AI tab, not with ✨. A page is never an example of itself. Migration `20261209_155710_ai_guide_examples`.

Built 2026-12-09 (step 4): topics get a **Template** (a page marked "Use as a template", same site). New page with AI has **Start from**: "AI plans the sections" (the plan flow) or a template of the chosen content type, starting on the topic's template. From a template, `fillTemplateWithAi` reads the template, collects its texts (fields, rich-text headings, and plain paragraphs and list items, which only template fill rewrites: mixed formatting or links stay as they are), sends them in batches of at most 60 texts / 12,000 characters (`fillTemplate` on the provider; guides as context, no example pages), and only then creates the draft copy with the rewritten texts (rows get fresh ids). A failed answer leaves no page behind; texts without an answer keep the template's wording. If the AI keeps the template's name, the page is named after the brief's topic. Code: `studio/lib/ai/fill.ts`; migration `20261209_160701_ai_guide_template`.

Built 2026-12-09 (step 5): **Documents** in Settings → AI knowledge. Site-admins upload PDF, .txt or .md files (up to 20 MB) to the `ai-documents` upload collection (stored like media: S3 when configured, else `backend/cms/ai-documents/`; read access is the site's members only). On upload, `lib/documentText.ts` reads the text with `unpdf` page by page and splits it into chunks of about 2,000 characters on paragraph breaks, each with its page. A file with almost no text is marked "No text found" (scanned; no OCR) and a file that cannot be read "Failed"; neither is sent. A topic lists its documents. A request with a query gets, after the guides and examples, the topic's extracts that fit the rest of the `AI_CONTEXT_CHARS` budget: all of them, in order, when they fit, else the best BM25 matches for the query (plan: topic, audience, keywords; write: also the planned headings and notes; template fill: the brief; AI tab: the instruction and the page's name and heading). ✨ gets no documents. Extracts are reference blocks labelled "Document: X, page N" and shown as "Used: Document: X". Code: `lib/documentText.ts`, `pickExtracts` in `studio/lib/ai/context.ts`; migration `20261209_161632_ai_documents`.

## 8. Steps

| Step | What                                                          | Useful on its own because                     |
| ---- | ------------------------------------------------------------- | --------------------------------------------- |
| 1    | Real model via OpenRouter (§6)                                | Real text instead of samples                  |
| 2    | Site guide and topic guides with folders (§3.1, §3.2, §4.1–2) | Pages follow the site's and the topic's rules |
| 3    | Example pages (§4.3)                                          | Tone and depth match published pages          |
| 4    | AI fills a template (§5)                                      | Each insurance type keeps its own layout      |
| 5    | Reference documents (§3.3, §4.4)                              | Facts come from your PDFs                     |

Steps 2 and 5 add migrations.

## 9. Decisions (user, 2026-12-09)

| Question                       | Decision                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------ |
| How a page gets its topic      | Page field, else nearest folder's guide (§3.2)                                 |
| Where the model is called      | CMS server for now; move to `backend/api` only if usage needs queues or limits |
| Default models                 | The three free structured-output models (§6)                                   |
| Scanned PDFs                   | Not supported in this work ("No text found")                                   |
| Context budget                 | 60,000 characters, configurable                                                |
| Who edits guides and documents | Site-admin and above                                                           |

## 10. Not in this work

OCR for scanned PDFs; a vector database; images in PDFs; the AI choosing or styling blocks; chat history; usage and cost display; AI for Home, About, Legal, Knowledge and Archive pages.

## 11. Tests

- **Unit:** context assembly (order, budget, labels); which guide a page uses; chunking and ranking; the OpenRouter client against a stubbed `fetch` (success, rate limit, bad key, bad JSON then retry).
- **Integration:** PDF upload → text, chunks and status; template fill keeps every block and changes only texts.
- **Browser:** a topic's guide reaches the request; "Used: …" on the review screen; Start from a topic's template with AI.

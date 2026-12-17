# AI in the studio (UI first, mock responses)

Status: agreed 2026-12-08. Step 3 (New page with AI) is built first, on its own branch.

## 1. Goal

Cut the time it takes to **create** a page and to **edit** one. The backend (models, prompts,
keys, limits) comes later; this work builds the studio UI and one typed interface that the
backend will plug into, with a mock behind it so every flow can be clicked through today.

## 2. Decisions (user, 2026-12-08)

| Question               | Decision                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| Which features         | Three surfaces on one shared base (§4–§6), chosen for where time goes |
| Order                  | New page with AI first, then ✨ on text fields, then the AI tab       |
| No backend yet         | Mock responses through the real interface, labelled as samples        |
| Applying results       | Review, then Apply; nothing reaches a page unseen                     |
| Visibility             | Behind `STUDIO_AI=on` in the CMS env; off by default (production)     |
| Storage / render speed | A separate task, measured first; not part of this work                |

## 3. Shared base (step 0)

- **Switch.** `STUDIO_AI` (`on` | `off`, default `off`) in `backend/cms/src/env.ts`. Off: no AI
  UI is rendered and every AI server action refuses.
- **Interface.** `studio/lib/ai/types.ts` defines `AiProvider`. Each operation takes plain,
  serialisable input and returns **content**, never Payload field data:
  - `planPage(brief) → AiPagePlan` (name, meta title/description, hero text, sections);
  - `writePage(brief, plan) → AiPageContent` (text for each planned section);
  - later: `assistText` (§5) and `editPage` (§6).
- **One swap point.** `studio/lib/ai/provider.ts` returns the provider. Today: the mock
  (`mock.ts`, about 1 s delay, deterministic sample text built from the brief). Later: a client
  for the AI backend (the CMS server; `backend/api` was removed 2026-12-10). The UI does not
  change.
- **Server actions only.** The browser calls `studio/ai-actions.ts`; those check the switch and
  the editor's session first. A real backend's keys therefore never reach the browser.
- **Builder.** `studio/lib/ai/build.ts` turns content into page fields with the live studio
  schema: Lexical rich text in the exact shape Payload stores, section groups, embedded blocks
  started from the block's own defaults (`newBlock`). A block the schema does not allow in that
  place is left out. So any backend only writes text, and drafts are always valid page data.
- **Labelling.** While the mock answers, every result says "Sample — AI is not connected".

## 4. New page with AI (step 3, built first)

**Where.** Content → Create new → Page. With the switch on, the dialog has
"✨ Start with AI instead"; the AI dialog has "Start blank instead" back. Typed name, slug,
content type and folder carry over. The brief has its own optional Slug: left empty, the
address is made from the page name the AI suggests. A typed slug is checked, and its address
looked up, before the AI writes, so a taken address is said at once.

**Content types.** Insurance guide and Carrier review (the article layout, nearly all new
pages). Other types keep the normal dialog; the AI option says why it is unavailable.

**Flow.**

1. **Brief.** Topic (required), audience, keywords (comma separated), tone, content type,
   folder. "Plan page →".
2. **Plan (review).** Editable: page name, SEO title (with a 60-character counter), SEO
   description (160), hero heading and subheading. Sections as a list: heading, kind (Text,
   FAQ, Table, Quick facts, Call to action, Cards, Accordion, Bar chart), short note; move up/down, remove, add. "Re-plan"
   asks again with the same brief; "← Back" returns to the brief.
3. **Create.** "Write draft and open" → `writePage` → builder → `createPage` with the fields, as
   a **draft** → the editor opens on the new page. Nothing is published.

**Where the content goes** (article templates):

| Plan                      | Page field                                                                                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| name                      | `name` (the address is made from it, as today)                                                                                                                        |
| SEO title / description   | `metaTitle`, `metaDescription`                                                                                                                                        |
| hero heading / subheading | `heroSection.heading`, `heroSection.subheading`                                                                                                                       |
| sections                  | one `contentSections` group (block defaults) with one `contentSection` block per section: `anchor` from the heading, `content` = H2 + paragraphs (+ the kind's block) |

Section kinds, embedded in the section's rich text as real pages do:

| Kind           | Embedded block                                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Text           | none                                                                                                                  |
| FAQ            | `faq` (questions + rich-text answers)                                                                                 |
| Table          | `simpleTable` (header cells, rows)                                                                                    |
| Quick facts    | `quickFacts` (bullet list)                                                                                            |
| Call to action | `ctaBox` (heading, subheading; other fields from its defaults)                                                        |
| Cards          | `illustratedCard` (title, rich-text paragraph; no icon: icons are images the editor picks, the AI only suggests them) |
| Accordion      | `accordian` (title, rich-text answer per item)                                                                        |
| Bar chart      | `chartBarHorizontal` (title, bars with label and number, footnote; values shown)                                      |

**States.** Planning and writing show progress and can be cancelled (the result is then
ignored). Errors show "Try again" and keep everything typed. Signed out / switch off: a clear
message, no retry loop.

## 5. ✨ on text fields (next)

A button on `text` and `textarea` fields: Rewrite, Shorten, Expand, Fix grammar, Change tone;
page name and SEO fields also "Generate from page". 2–3 alternatives; pick one → `setValue`
(autosave, backup and Undo as a manual edit). ⌘J on the focused field. Rich text is left out
(formatting and links would be lost); it gets AI through the AI tab.

Settled when building it (2026-12-08):

- **Where.** Pages and authors (not site settings). Single-line `text` (not tag lists) and
  `textarea`, not read-only. Fields that hold data rather than prose are skipped by name: URLs,
  paths, anchors, ids, emails, phones, addresses, dates, codes, tags, symbols, languages
  (`assistable()` in `lib/ai/assist.ts`). An author's `name` is skipped; a page's `name` is not.
- **Button.** "✨" at the right of the field's label; ⌘J / Ctrl+J in the field opens it too.
- **Actions.** "Write from page" (always); Rewrite, Shorten, Expand, Fix grammar and Change tone
  (Friendly, Expert, Plain and simple, Persuasive) when the field has text.
- **Context sent.** The action, the field (label, name, one line or many, length limit), its
  text, where it is ("FAQ › Question"), and a small page summary (name, content type, hero
  heading, SEO description). Never the whole page.
- **Results.** Up to 3 alternatives under the field, each with its length; over a hard
  `maxLength` → cannot be used; over the SEO advice (title 60, description 160) → a warning
  only. "Use" replaces the text, then "Undo" for 10 s puts the old text back. "Try again",
  "Other actions"; ✕ or Escape closes it. The panel opens inline under the field (the rail is narrow and scrolls: nothing to clip). Sample label as everywhere (§3).
- **Interface.** `assistText(request) → { options }` on `AiProvider`; server action
  `assistTextWithAi` checks the switch, the session and the request first.

## 6. AI tab in the editor (after)

A right-rail tab beside Edit / Info / History / Config. Scope: whole page or the selected block.
Instruction box plus quick picks ("Add an FAQ section", "Write SEO title and description",
"Shorten all headings", "Add a call to action"). The answer is a list of changes (field: before →
after, new sections) with checkboxes; Apply selected / Try again / Discard. Apply goes through
`setValue` / `changeList`, one Undo for the whole apply. Changes naming a missing field or a
block not allowed there are dropped with a note. This also covers "generate a section".

Settled when building it (2026-12-08):

- **Where.** Pages and authors, when `STUDIO_AI=on`: an "AI" tab (sparkles icon) after Config.
- **Scope.** "Whole page", or the selected block (or row) and everything inside it, when one is
  selected. The tab follows the selection.
- **What AI can change.**
  1. **Text fields** in the scope: the same fields ✨ offers (§5), empty ones included (so "Write
     SEO title and description" can fill them).
  2. **Headings in rich text** (an article section's H2): the heading's text only, and only when
     it is plain text (no links); its formatting is kept.
  3. **New article sections** (Text, FAQ, Table, Quick facts, Call to action, Cards, Accordion,
     Bar chart), built exactly as
     in §4 (one `contentSection` with H2, paragraphs and the kind's block). They go after the
     selected section, else at the end of the last section group. Only on pages whose content
     type has content sections.
     Never: deleting or moving blocks, rich-text paragraphs, settings, references.
- **Request.** The instruction, the scope's name, the page summary (§5), and the editable texts,
  each with an opaque id ("t1", "t2"…), label, place, text and length limit. At most 200 texts
  of 5,000 characters. The server never sees field paths, and its answer can only name those ids.
- **Answer.** `editPage(request) → { changes, note? }`: `{ kind: 'text', id, text }` or
  `{ kind: 'section', section: { kind, heading }, content }`. Unknown ids, unchanged text,
  repeats and sections where none can be added are dropped, and the review says how many.
  At most 30 changes.
- **Review.** Each change is a card with a checkbox (all on): a text change shows its place and
  label, the old text struck through and the new one; a new section shows its kind, heading,
  first paragraph and what its block holds ("3 questions"). Apply selected (n) / Try again /
  Discard.
- **Apply.** Text through `setValue`; a heading as a new rich-text value; sections inserted with
  `changeList`. A text that changed since the request is left alone and reported. One "Undo" (10 s)
  puts back every top-level field the apply touched. The first new section is selected, so the
  preview scrolls to it.
- **Quick picks.** Add an FAQ section, Add a call to action, Write SEO title and description,
  Shorten all headings, Fix grammar, Make it friendlier. A pick fills the instruction box and
  asks at once; the box can be edited and asked again (⌘Enter).

## 7. Not in this work

Chat history, streaming answers, usage limits and cost display (the interface leaves room);
AI for Home, About, Legal, Knowledge and Archive pages; storage and render performance (§2).

## 8. Tests

- Unit: the mock is deterministic; plan edits (move, remove, add) keep ids; which fields get ✨,
  length limits, request checks and answer tidying (`assist.test.ts`).
- Integration (real Payload config): for every section kind, the builder's output is saved by
  Payload **as published** (full validation), and its rich text round-trips through Lexical
  unchanged.
- Browser (✨): Rewrite → Use → Undo; ⌘J; tone; Escape; Cancel; Write from page on an empty SEO
  title with its counter; switch off → no ✨.
- Browser: switch off → no AI UI; on → brief → plan → edit plan → create → the editor opens
  the draft with the sections in the preview.

## 9. AI chat for one section (built 2026-12-10)

The AI tab's chat, bound to one block or row, so an editor can work on a section without leaving the Edit panel.

- **Where.** In the Edit panel, **✨ AI for this section** under the block's title opens a chat box above its fields. In the preview, **✨ AI** on the selected block's bar (studio-admin.md §24, action `ai`) opens the same box. Greyed out when the block has no texts the AI can edit: the tooltip says so, and that text with links is not edited by AI yet (the AI tab skips it too, so links are never lost).
- **Only that block.** The AI is sent only the texts inside the block (`collectTexts` with the block's path as scope), and the server keeps only changes to texts it was sent (`tidyEdit`). New sections cannot be added (`canAddSections: false`), files cannot be attached, and nothing is deleted or moved. Everything else is the AI tab's: review with ticks, questions (2 rounds), stale texts left as they are, Undo for 10 s, the draft only.
- **Bound to its block.** The header says "AI for: Content Section 3". The chat follows its block by row id when rows move, and closes when the block is deleted (or its group moves). Selecting another block keeps the chat, with "Show Content Section 3"; ✨ on another block starts a new chat there, asking first when a review or questions are waiting. **New chat** starts over; ✕ closes it (asking the same).
- **Quick picks:** Rewrite this section, Shorten, Add more detail, Fix grammar, Make it friendlier.
- Code: `AiTab` with `section` (`components/editor/AiTab.tsx`), `Editor.tsx` (`sectionChat`), `studio/lib/ai/sectionChat.ts` (following the block), `BlockBar` in the web app's `StudioBridge.tsx`.
- Not in this step: adding items inside a block (an FAQ question, a card); attaching a file.

## 10. New page with AI builds real page sections (built 2026-12-17)

AI pages are made of the same Page sections as every other page, instead of the old template fields (`heroSection`, `contentSections`).

- **Layout:** "Start from" in New page with AI offers the content type's templates and **Default layout**. It starts at the topic's template, else the page type's starter page, else Default layout. Default layout is a Hero, then (article types) an Article body with one section group, or (other types) the Content Sections: an article page renders as the old fields did.
- **With a template**, two choices:
  - **AI plans new sections in this layout** (default): the plan is reviewed as before; its sections take the place of the template's sample Content Sections: in the first Article body group that has some (else its first group), else where the template's own Content Sections are, else right after the Hero. Other blocks (Carrier Cards, Sources, other groups) keep their places. *Also rewrite the template's other texts* (ticked by default) sends the texts the plan did not write (CTAs, FAQs, other groups) to the template fill (§5 of studio-ai-knowledge.md); if that fails, the page is still made and the editor is told.
  - **Keep the template's sections, rewrite the text only**: the template fill, as before.
- **Hero and SEO** come from the plan: the first Hero (or Home Hero) block's heading and subheading, the meta title and description. A layout with no Hero says the heading was not placed.
- **Unchanged:** existing AI pages in the old fields still show and edit as before; the AI tab adds sections to either kind of page.
- **Code:** `studio/lib/ai/layout.ts` (`buildAiPage`, `placeSections`, `isWritten`), `createPageWithAi` (`from`, `rewriteOthers`), `AiPageDialog`. Tests: `studio/aiLayout.int.test.ts`, `studio/ai.int.test.ts`, `studio/fill.int.test.ts`.

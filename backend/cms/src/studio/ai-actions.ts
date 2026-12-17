'use server';

import { env } from '@/env';
import { checkAssist, tidyOptions } from '@/studio/lib/ai/assist';
import { buildAiPage, isWritten } from '@/studio/lib/ai/layout';
import { checkEdit, tidyEdit } from '@/studio/lib/ai/edit';
import { applyFill, fillBatches, fillTexts, tidyFill } from '@/studio/lib/ai/fill';
import { checkBrief, checkPlan } from '@/studio/lib/ai/input';
import type { Attachment } from '@/studio/lib/ai/attachments';
import { attachments } from '@/studio/lib/ai/attachments-server';
import { followMarkers, markedHeadings } from '@/studio/lib/ai/markers';
import {
  checkExact,
  EXACT_MAX_PARTS,
  exactParts,
  pagesIn,
  pageSettingTexts,
} from '@/studio/lib/ai/exact';
import { withAttachment } from '@/studio/lib/ai/context';
import { aiContextFor, aiContextForDoc } from '@/studio/lib/ai/knowledge-server';
import { AiFailure } from '@/studio/lib/ai/openrouter';
import { aiEnabled, aiProvider } from '@/studio/lib/ai/provider';
import type {
  AiAssistAnswer,
  AiContext,
  AiPageBrief,
  AiPageEdit,
  AiPageEditChange,
  AiPageEditRequest,
  AiPagePlan,
  AiResult,
} from '@/studio/lib/ai/types';
import type { StudioCms } from '@/studio/lib/cms';
import { actionEditor } from '@/studio/lib/cms';
import { createFromTemplate } from '@/studio/lib/duplicate';
import { slugAddressTaken, typedSlug } from '@/studio/lib/new-page-slug';
import { getSchema } from '@/studio/lib/schema-server';
import { contentTypeOf, resolveContentType, type StudioPageType } from '@/studio/lib/pageTypes';
import { SIGNED_OUT, UNREACHABLE, positiveId } from '@/studio/lib/action-result';

/**
 * AI server actions (docs/architecture/studio-ai.md §3–§6). Each checks the STUDIO_AI switch
 * and the editor's session first; the page is created with the editor's own session, so the
 * CMS checks access as for any new page.
 */

const OFF = 'AI is turned off for this studio.';
const FAILED = 'AI could not answer. Try again.';

/** A provider error: its own message when it is meant for the editor, else a general one. */
function failed(error: unknown): { ok: false; message: string } {
  if (error instanceof AiFailure) return { ok: false, message: error.message };
  console.error('[studio ai]', error);
  return { ok: false, message: FAILED };
}

/** The open document a ✨ or AI tab request is about (for its topic and site). */
type DocInput = { collection: 'pages' | 'authors'; id: number } | null | undefined;

/**
 * The site knowledge for a new page (studio-ai-knowledge.md §4): the site's writing guide and
 * exactly the topic chosen in the brief (the dialog starts on the folder's topic, so "No topic"
 * means none). Knowledge that cannot be loaded is left out rather than failing the request.
 */
async function newPageContext(
  cms: StudioCms,
  siteId: unknown,
  guide: number | null | undefined,
  options: { examples?: boolean; query?: string } = {},
): Promise<AiContext | undefined> {
  if (!positiveId(siteId)) return undefined;
  const { examples = true, query } = options;
  return aiContextFor(
    cms,
    siteId,
    { guide: guide ?? null, folder: null },
    { examples, query },
  ).catch((error) => {
    console.error('[studio ai] knowledge', error);
    return undefined;
  });
}

/** What a new page is about, to pick the topic's document extracts by (§4.4). */
const briefQuery = (brief: AiPageBrief, plan?: AiPagePlan) =>
  [
    brief.topic,
    brief.audience,
    brief.keywords.join(' '),
    ...(plan?.sections.map((section) => `${section.heading} ${section.notes}`) ?? []),
  ].join(' ');

/**
 * ✨ gets the guides; the AI tab also the topic's example pages (§4.3) and, by `query`, its
 * document extracts (§4.4).
 */
async function docContext(
  cms: StudioCms,
  doc: DocInput,
  examples: boolean,
  query?: string,
): Promise<AiContext | undefined> {
  return aiContextForDoc(cms, doc, { examples, query }).catch((error) => {
    console.error('[studio ai] knowledge', error);
    return undefined;
  });
}

/**
 * The brief with its content type (a page type id, or an older page type key) resolved on the
 * site: AI writes pages of article types (dynamic-pages.md §7), as an insurance guide or, for a
 * carrier review type, a carrier review. Without a site the brief is checked as it is.
 */
async function briefOnSite(
  cms: NonNullable<Awaited<ReturnType<typeof actionEditor>>>,
  siteId: number | undefined,
  brief: unknown,
): Promise<
  { ok: true; brief: unknown; pageType: StudioPageType | null } | { ok: false; message: string }
> {
  if (!siteId || !brief || typeof brief !== 'object') return { ok: true, brief, pageType: null };
  const raw = brief as Record<string, unknown>;
  const type = await resolveContentType(cms, siteId, raw.template);
  if (!type?.article) {
    return { ok: false, message: 'AI can draft pages of article types, such as Insurance guide.' };
  }
  return {
    ok: true,
    brief: { ...raw, template: type.carrierReview ? 'carrier' : 'insurance' },
    pageType: type,
  };
}

/**
 * Adds the file attached in the AI tab (studio-ai-attachments.md) to the context: the parts that
 * match the request, as reference (data, not instructions). It comes before the topic's
 * documents: those are left out first when the budget is short.
 */
async function attachedContext(
  cms: StudioCms,
  doc: DocInput,
  id: string,
  query: string,
  context: AiContext | undefined,
): Promise<{ ok: true; context: AiContext; file: Attachment } | { ok: false; message: string }> {
  const store = attachments();
  const gone = {
    ok: false as const,
    message: 'The attached file is no longer kept (2 hours after its last use). Attach it again.',
  };
  if (!store || !doc) return gone;
  const values = (await cms.page({ collection: doc.collection, id: doc.id })) as Record<
    string,
    unknown
  > | null;
  const site = values?.site;
  const siteId = typeof site === 'object' && site ? (site as { id?: unknown }).id : site;
  const user = await cms.me();
  if (typeof siteId !== 'number' || !user) return gone;
  const file = await store.load(id, Number(user.id), siteId).catch(() => null);
  if (!file) return gone;

  return { ok: true, context: withAttachment(context, file, query, env.AI_CONTEXT_CHARS), file };
}

/**
 * "Build from the file, word for word" (studio-ai-attachments.md §5): the file's text (or the
 * pages the instruction names) is laid out as new sections, a part of about 5 pages per
 * request, with no site knowledge (its rules would add words). Each piece of the answer is then
 * checked against the file, and the share of the file it holds is measured.
 */
async function exactFromFile(
  request: AiPageEditRequest,
  file: Attachment,
): Promise<AiResult<AiPageEdit & { dropped: number }>> {
  if (!request.canAddSections) {
    return {
      ok: false,
      message:
        'New sections cannot be added to this page, so the file cannot be laid out here. ' +
        'Choose "Use the file as facts" instead.',
    };
  }
  const pages = pagesIn(request.instruction);
  const parts = exactParts(file.chunks, pages);
  if (!parts.length) {
    return { ok: false, message: 'Those pages are not in the file. Check the page numbers.' };
  }
  if (parts.length > EXACT_MAX_PARTS) {
    return {
      ok: false,
      message:
        `This file is too long to lay out at once (${parts.length} requests; at most ` +
        `${EXACT_MAX_PARTS}). Name the pages in your instruction, e.g. "pages 1-20".`,
    };
  }
  const provider = aiProvider();
  // A brief's page setup and H1 can set these page texts, word for word; asked once.
  const settings = pageSettingTexts(request.texts);
  const changes: AiPageEditChange[] = [];
  const set = new Set<string>();
  const notes: string[] = [];
  let dropped = 0;
  try {
    for (const [index, part] of parts.entries()) {
      const pagesText =
        part.from === part.to ? `page ${part.from}` : `pages ${part.from}–${part.to}`;
      const asked: AiPageEditRequest = {
        ...request,
        texts: index === 0 ? settings : [],
        exact: { part: index + 1, parts: parts.length, pages: pagesText },
      };
      const context: AiContext = {
        blocks: [
          {
            kind: 'source',
            label: `Attached file: ${file.name}, ${pagesText}`,
            text: part.text,
          },
        ],
        used: [`Attached file: ${file.name}`],
      };
      const tidy = tidyEdit(await provider.editPage(asked, context), asked);
      if (tidy.questions?.length) {
        if (index === 0) {
          return {
            ok: true,
            data: { changes: [], dropped: 0, questions: tidy.questions },
            sample: provider.sample,
            models: provider.models(),
            used: [`Attached file: ${file.name}`],
          };
        }
        continue;
      }
      for (const change of tidy.changes) {
        if (change.kind === 'text') {
          if (set.has(change.id)) continue;
          set.add(change.id);
        }
        changes.push(change);
      }
      dropped += tidy.dropped;
      if (tidy.note) notes.push(tidy.note);
    }
  } catch (error) {
    return failed(error);
  }
  const fileText = parts.map((part) => part.text).join('\n\n');
  // The brief's [CARDS], [ACCORDION] and [GRAPH] are kept even where the model did not.
  const followed = followMarkers(changes, markedHeadings(fileText));
  notes.push(...followed.notes);
  const check = checkExact(followed.changes, fileText);
  return {
    ok: true,
    data: {
      changes: followed.changes.map((change, index) =>
        check.missing[index]!.length ? { ...change, notInFile: check.missing[index] } : change,
      ),
      dropped,
      ...(notes.length ? { note: notes.join(' ') } : {}),
      exact: {
        matched: check.matched,
        total: check.total,
        coverage: check.coverage,
        parts: parts.length,
        ...(check.unused.length ? { unused: check.unused.slice(0, 12) } : {}),
      },
    },
    sample: provider.sample,
    models: provider.models(),
    used: [`Attached file: ${file.name}`],
  };
}

const usedOf = (context: AiContext | undefined) =>
  context?.used.length ? { used: context.used } : {};

/** Step 1 → 2 of New page with AI: a plan to review. `place` is the site the page is for. */
export async function planPageWithAi(
  brief: unknown,
  place?: { siteId: number },
): Promise<AiResult<AiPagePlan>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  const onSite = await briefOnSite(cms, place?.siteId, brief);
  if (!onSite.ok) return onSite;
  const checked = checkBrief(onSite.brief);
  if (!checked.ok) return checked;
  const context = await newPageContext(cms, place?.siteId, checked.value.guide, {
    query: briefQuery(checked.value),
  });
  const provider = aiProvider();
  try {
    return {
      ok: true,
      data: await provider.planPage(checked.value, context),
      sample: provider.sample,
      models: provider.models(),
      ...usedOf(context),
    };
  } catch (error) {
    return failed(error);
  }
}

/**
 * A template New page may start from: on this site, marked as a template, of the brief's content
 * type. Its data, or what to tell the editor.
 */
async function templatePage(
  cms: StudioCms,
  siteId: number,
  from: number,
  pageType: StudioPageType | null,
): Promise<{ ok: true; doc: Record<string, unknown> } | { ok: false; message: string }> {
  const doc = (await cms.page({ collection: 'pages', id: from })) as Record<string, unknown> | null;
  const siteOfDoc = typeof doc?.site === 'object' ? (doc.site as { id?: unknown })?.id : doc?.site;
  if (!doc || doc.isTemplate !== true || siteOfDoc !== siteId) {
    return { ok: false, message: 'This template can no longer be found. Pick another.' };
  }
  if (contentTypeOf(doc.pageType) !== String(pageType?.id)) {
    return { ok: false, message: 'This template is of another content type.' };
  }
  return { ok: true, doc };
}

/**
 * Step 3: write the reviewed plan, build the page in real page sections (studio-ai.md §10) and
 * create the draft. With `from`, the sections go into that template's layout, and (unless
 * `rewriteOthers` is false) its other texts are rewritten for the brief too.
 */
export async function createPageWithAi(input: {
  siteId: number;
  folder: number | null;
  /** Typed in New page; empty or left out: made from the plan's page name. */
  slug?: string | null;
  brief: unknown;
  plan: unknown;
  /** The template whose layout the page takes; null or left out: the default layout. */
  from?: number | null;
  /** Rewrite the template's texts the plan does not write (CTAs, FAQs…). Default: yes. */
  rewriteOthers?: boolean;
}): Promise<AiResult<{ id: number; skipped: string[] }>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  if (!positiveId(input?.siteId)) return { ok: false, message: 'Bad request.' };
  const plan = checkPlan(input.plan);
  if (!plan.ok) return plan;
  const typed = typedSlug(input.slug);
  if (!typed.ok) return typed;
  const folder = positiveId(input.folder) ? input.folder : null;
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  const onSite = await briefOnSite(cms, input.siteId, input.brief);
  if (!onSite.ok) return onSite;
  const brief = checkBrief(onSite.brief);
  if (!brief.ok) return brief;
  // A taken address is said before the AI writes, not after.
  const taken = typed.slug && (await slugAddressTaken(cms, input.siteId, folder, typed.slug));
  if (taken) return { ok: false, message: taken };
  const template = positiveId(input.from)
    ? await templatePage(cms, input.siteId, input.from, onSite.pageType)
    : null;
  if (template && !template.ok) return template;

  const context = await newPageContext(cms, input.siteId, brief.value.guide, {
    query: briefQuery(brief.value, plan.value),
  });
  const provider = aiProvider();
  let content;
  try {
    content = await provider.writePage(brief.value, plan.value, context);
  } catch (error) {
    return failed(error);
  }

  const schema = await getSchema(cms);
  const starter = template?.doc ?? null;
  const built = buildAiPage(schema, plan.value, content, {
    body:
      starter && Array.isArray(starter.body) ? (starter.body as Record<string, unknown>[]) : null,
    article: onSite.pageType?.article ?? true,
    allowedBlocks: onSite.pageType?.allowedBlocks ?? [],
  });
  let fields = built.fields;
  const skipped = [...built.skipped];

  // The template's other texts (CTAs, FAQs, card intros) rewritten for the brief: the plan
  // wrote its sections, the Hero and SEO. A failed answer keeps the template's texts.
  if (starter && input.rewriteOthers !== false) {
    const doc = { ...starter, ...fields, name: plan.value.name };
    const { texts, targets } = fillTexts(schema, doc);
    const others = texts.filter(
      (text) => !isWritten(targets.get(text.id)?.path ?? '', built.written),
    );
    const answers: { id: string; text: string }[] = [];
    try {
      const batches = fillBatches(others);
      for (const [index, batch] of batches.entries()) {
        const answer = await provider.fillTemplate(
          {
            brief: brief.value,
            template: String(starter.name ?? ''),
            texts: batch,
            part: { index: index + 1, of: batches.length },
          },
          context,
        );
        answers.push(...tidyFill(answer, batch));
      }
      fields = { ...fields, ...applyFill(schema, doc, answers, targets).fields };
    } catch {
      skipped.push("the template's other texts (CTAs, FAQs…): not rewritten, edit them by hand");
    }
  }

  try {
    const own = {
      // After the built fields: these are never the AI's to set.
      site: input.siteId,
      name: plan.value.name,
      slug: typed.slug,
      pageType: onSite.pageType?.id,
      folder,
      // The topic chosen in the brief stays with the page (✨ and the AI tab use it).
      ...(brief.value.guide ? { aiGuide: brief.value.guide } : {}),
    };
    if (starter) {
      const copied = await createFromTemplate(cms, {
        siteId: input.siteId,
        from: Number(starter.id),
        name: own.name,
        slug: own.slug,
        template: String(onSite.pageType?.id),
        folder,
        data: { ...fields, ...(brief.value.guide ? { aiGuide: brief.value.guide } : {}) },
      });
      if (!copied.ok) {
        return { ok: false, message: copied.fieldErrors[0]?.message ?? copied.message };
      }
      return {
        ok: true,
        data: { id: copied.id, skipped },
        sample: provider.sample,
        models: provider.models(),
      };
    }
    const result = await cms.create<{ id: number }>(
      'pages',
      { ...fields, ...own },
      { draft: true },
    );
    if (result.ok) {
      return {
        ok: true,
        data: { id: result.doc.id, skipped },
        sample: provider.sample,
        models: provider.models(),
      };
    }
    const fieldMessage = result.fieldErrors[0]?.message;
    return {
      ok: false,
      message:
        result.status === 403
          ? 'You may not create pages on this site.'
          : (fieldMessage ?? result.message),
    };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

/**
 * ✨ on a text field (§5): alternatives for the field's text. Nothing is saved here: the editor
 * applies the one chosen, as if typed.
 */
export async function assistTextWithAi(
  request: unknown,
  doc?: DocInput,
): Promise<AiResult<AiAssistAnswer>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  const checked = checkAssist(request);
  if (!checked.ok) return checked;
  const context = await docContext(cms, doc, false);
  const provider = aiProvider();
  try {
    const answer = await provider.assistText(checked.value, context);
    return {
      ok: true,
      data: {
        options: tidyOptions(answer?.options, checked.value.text, checked.value.field.multiline),
      },
      sample: provider.sample,
      models: provider.models(),
      ...usedOf(context),
    };
  } catch (error) {
    return failed(error);
  }
}

/**
 * The AI tab (§6): proposed changes to the texts sent, and new sections. Nothing is saved here:
 * the editor reviews them, and applies the ones chosen as edits.
 */
export async function editPageWithAi(
  request: unknown,
  doc?: DocInput,
  attachment?: string | null,
  /** With an attachment: lay its text out word for word (§5), or use it as facts. */
  fileMode: 'exact' | 'facts' = 'facts',
): Promise<AiResult<AiPageEdit & { dropped: number }>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  const checked = checkEdit(request);
  if (!checked.ok) return checked;
  const query = `${checked.value.instruction} ${checked.value.page.name} ${checked.value.page.heading}`;
  let context = await docContext(cms, doc, true, query);
  let fileText: string | null = null;
  if (attachment) {
    const attached = await attachedContext(cms, doc, attachment, query, context);
    if (!attached.ok) return attached;
    if (fileMode === 'exact') return exactFromFile(checked.value, attached.file);
    context = attached.context;
    fileText = attached.file.chunks.map((chunk) => chunk.text).join('\n\n');
  }
  const provider = aiProvider();
  try {
    const answer = await provider.editPage(checked.value, context);
    const tidy = tidyEdit(answer, checked.value);
    // With a file used as facts, its markers still say how a part is shown.
    const followed = fileText ? followMarkers(tidy.changes, markedHeadings(fileText), false) : null;
    const note = [tidy.note, ...(followed?.notes ?? [])].filter(Boolean).join(' ');
    return {
      ok: true,
      data: followed ? { ...tidy, changes: followed.changes, ...(note ? { note } : {}) } : tidy,
      sample: provider.sample,
      models: provider.models(),
      ...usedOf(context),
    };
  } catch (error) {
    return failed(error);
  }
}

/**
 * New page with AI from a template (studio-ai-knowledge.md §5): the template's texts are
 * rewritten for the brief first, then the page is created as a draft copy of the template with
 * those texts, so a failed answer leaves nothing behind. Blocks, layout, images and links are
 * the template's.
 */
export async function fillTemplateWithAi(input: {
  siteId: number;
  folder: number | null;
  /** Typed in New page; empty or left out: made from the page's name. */
  slug?: string | null;
  from: number;
  brief: unknown;
}): Promise<AiResult<{ id: number; rewritten: number; total: number }>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  if (!positiveId(input?.siteId) || !positiveId(input?.from)) {
    return { ok: false, message: 'Bad request.' };
  }
  const typed = typedSlug(input.slug);
  if (!typed.ok) return typed;
  const folder = positiveId(input.folder) ? input.folder : null;
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };
  const onSite = await briefOnSite(cms, input.siteId, input.brief);
  if (!onSite.ok) return onSite;
  const brief = checkBrief(onSite.brief);
  if (!brief.ok) return brief;
  // A taken address is said before the AI writes, not after.
  const taken = typed.slug && (await slugAddressTaken(cms, input.siteId, folder, typed.slug));
  if (taken) return { ok: false, message: taken };

  const template = await templatePage(cms, input.siteId, input.from, onSite.pageType);
  if (!template.ok) return template;
  const doc = template.doc;

  const schema = await getSchema(cms);
  const { texts, targets } = fillTexts(schema, doc);
  // The template is the model of layout and style here: the guides, not example pages.
  const context = await newPageContext(cms, input.siteId, brief.value.guide, {
    examples: false,
    query: briefQuery(brief.value),
  });
  const provider = aiProvider();
  const batches = fillBatches(texts);
  const answers: { id: string; text: string }[] = [];
  try {
    for (const [index, batch] of batches.entries()) {
      const answer = await provider.fillTemplate(
        {
          brief: brief.value,
          template: String(doc.name ?? ''),
          texts: batch,
          part: { index: index + 1, of: batches.length },
        },
        context,
      );
      answers.push(...tidyFill(answer, batch));
    }
  } catch (error) {
    return failed(error);
  }

  const filled = applyFill(schema, doc, answers, targets);
  // The AI's name for the page, unless it kept the template's (its address is taken).
  const proposed = typeof filled.fields.name === 'string' ? filled.fields.name.trim() : '';
  const name =
    proposed &&
    proposed.toLowerCase() !==
      String(doc.name ?? '')
        .trim()
        .toLowerCase()
      ? proposed
      : brief.value.topic.charAt(0).toUpperCase() + brief.value.topic.slice(1);
  try {
    const result = await createFromTemplate(cms, {
      siteId: input.siteId,
      from: input.from,
      name,
      slug: typed.slug,
      template: String(onSite.pageType?.id),
      folder,
      data: {
        ...filled.fields,
        ...(brief.value.guide ? { aiGuide: brief.value.guide } : {}),
      },
    });
    if (!result.ok) return { ok: false, message: result.fieldErrors[0]?.message ?? result.message };
    return {
      ok: true,
      data: { id: result.id, rewritten: filled.rewritten, total: texts.length },
      sample: provider.sample,
      models: provider.models(),
      ...usedOf(context),
    };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

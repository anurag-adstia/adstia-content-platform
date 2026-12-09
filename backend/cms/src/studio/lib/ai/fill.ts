import type { StudioSchema } from '@adstia/sdk';

import { copyPageFields } from '@/studio/lib/lists';
import { setIn, topKeyOf } from '@/studio/lib/values';

import { planApply } from './apply';
import { collectTexts, type EditTarget } from './edit';
import { mockPlan } from './mock';
import type { AiEditText, AiFillAnswer, AiFillRequest, AiPageBrief } from './types';

/**
 * AI fills a template (studio-ai-knowledge.md §5): the template's texts (fields, rich-text
 * headings, plain paragraphs and list items) go to the AI in batches; the answers replace them
 * in a copy of the template's data. Blocks, settings, images and links are never touched.
 * Pure: the server action reads the template and creates the page.
 */

type Data = Record<string, unknown>;

/** The most texts of one template sent (in batches). */
export const MAX_FILL_TEXTS = 400;
/** One batch: at most this many characters of text, and this many texts. */
const BATCH_CHARS = 12_000;
const BATCH_TEXTS = 60;

export function fillTexts(schema: StudioSchema, doc: Data) {
  return collectTexts(schema, doc, null, 'pages', {
    paragraphs: true,
    skipEmpty: true,
    max: MAX_FILL_TEXTS,
  });
}

/** The texts in batches, in page order. */
export function fillBatches(texts: AiEditText[]): AiEditText[][] {
  const batches: AiEditText[][] = [];
  let batch: AiEditText[] = [];
  let size = 0;
  for (const text of texts) {
    if (batch.length && (size + text.text.length > BATCH_CHARS || batch.length >= BATCH_TEXTS)) {
      batches.push(batch);
      batch = [];
      size = 0;
    }
    batch.push(text);
    size += text.text.length;
  }
  if (batch.length) batches.push(batch);
  return batches;
}

/** The answers that can be used: ids sent, new text, within a hard limit, each once. */
export function tidyFill(answer: unknown, sent: AiEditText[]): { id: string; text: string }[] {
  const byId = new Map(sent.map((text) => [text.id, text]));
  const raw =
    typeof answer === 'object' && answer !== null && Array.isArray((answer as AiFillAnswer).texts)
      ? (answer as AiFillAnswer).texts
      : [];
  const seen = new Set<string>();
  const out: { id: string; text: string }[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const target = typeof item.id === 'string' ? byId.get(item.id) : undefined;
    if (!target || seen.has(target.id) || typeof item.text !== 'string') continue;
    let text = target.multiline ? item.text.trim() : item.text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (target.maxLength && !target.heading && text.length > target.maxLength * 1.5) continue;
    if (text.length > 5000) text = text.slice(0, 5000);
    seen.add(target.id);
    out.push({ id: target.id, text });
  }
  return out;
}

/**
 * The template's data with the answers in place: the changed top-level fields (to override in
 * the copy) and how many texts were rewritten.
 */
export function applyFill(
  schema: StudioSchema,
  doc: Data,
  answers: { id: string; text: string }[],
  targets: ReadonlyMap<string, EditTarget>,
): { fields: Data; rewritten: number } {
  const plan = planApply(
    schema,
    doc,
    answers.map((answer) => ({ kind: 'text' as const, ...answer })),
    targets,
    { kind: 'new-group' },
  );
  let work = doc;
  for (const step of plan.steps) {
    if (step.kind === 'set') work = setIn(work, step.path, step.value);
  }
  const keys = [
    ...new Set(plan.steps.map((step) => topKeyOf(step.kind === 'set' ? step.path : step.listPath))),
  ];
  // Rows get fresh ids: the copy's rows must not reuse the template's.
  const fields = copyPageFields(schema, Object.fromEntries(keys.map((key) => [key, work[key]])));
  return { fields, rewritten: plan.applied };
}

/**
 * The sample answer (no AI connected): the page's name, hero heading and SEO texts come from the
 * brief, as the sample plan would have them; every other text is left as the template has it.
 */
export function mockFill(request: AiFillRequest): AiFillAnswer {
  const plan = mockPlan(request.brief as AiPageBrief);
  const byLabel: Record<string, string> = {
    Name: plan.name,
    'Page name': plan.name,
    'Meta title': plan.metaTitle,
    'SEO title': plan.metaTitle,
    'Meta description': plan.metaDescription,
    'SEO description': plan.metaDescription,
  };
  let heading = false;
  return {
    texts: request.texts.flatMap((text) => {
      if (byLabel[text.label]) return [{ id: text.id, text: byLabel[text.label]! }];
      if (!heading && text.label === 'Heading' && /hero/i.test(text.place)) {
        heading = true;
        return [{ id: text.id, text: plan.heroHeading }];
      }
      return [];
    }),
  };
}

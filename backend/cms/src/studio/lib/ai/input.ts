import {
  AI_SECTION_KINDS,
  AI_TONES,
  isAiPageTemplate,
  type AiPageBrief,
  type AiPagePlan,
  type AiPlannedSection,
  type AiSectionKind,
  type AiTone,
} from './types';

/**
 * The brief and the reviewed plan come back from the browser: checked here, on the server,
 * before they reach a provider or the builder (studio-ai.md §3).
 */

export const MAX_SECTIONS = 20;
const TOPIC_MAX = 200;
const SHORT_MAX = 200;
const LONG_MAX = 500;
const MAX_KEYWORDS = 10;

type Checked<T> = { ok: true; value: T } | { ok: false; message: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const str = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** "a, b ,, c" or ["a", "b"] → ["a", "b", "c"], at most ten. */
export function keywordsOf(value: unknown): string[] {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  return [...new Set(list.map((item) => str(item, 60).toLowerCase()).filter(Boolean))].slice(
    0,
    MAX_KEYWORDS,
  );
}

export function checkBrief(input: unknown): Checked<AiPageBrief> {
  if (!isRecord(input)) return { ok: false, message: 'Bad request.' };
  const topic = str(input.topic, TOPIC_MAX);
  if (topic.length < 3) return { ok: false, message: 'Say what the page is about.' };
  const template = String(input.template ?? '');
  if (!isAiPageTemplate(template)) {
    return { ok: false, message: 'AI can draft Insurance guide and Carrier review pages.' };
  }
  const tone = (AI_TONES as readonly string[]).includes(String(input.tone))
    ? (input.tone as AiTone)
    : AI_TONES[0];
  return {
    ok: true,
    value: {
      topic,
      audience: str(input.audience, SHORT_MAX),
      keywords: keywordsOf(input.keywords),
      tone,
      template,
      guide:
        typeof input.guide === 'number' && Number.isSafeInteger(input.guide) && input.guide > 0
          ? input.guide
          : null,
    },
  };
}

export function checkPlan(input: unknown): Checked<AiPagePlan> {
  if (!isRecord(input) || !Array.isArray(input.sections)) {
    return { ok: false, message: 'Bad request.' };
  }
  const name = str(input.name, SHORT_MAX);
  if (!name) return { ok: false, message: 'Give the page a name.' };
  if (input.sections.length === 0) return { ok: false, message: 'Add at least one section.' };
  if (input.sections.length > MAX_SECTIONS) {
    return { ok: false, message: `A page can have up to ${MAX_SECTIONS} sections.` };
  }
  const sections: AiPlannedSection[] = [];
  const ids = new Set<string>();
  for (const raw of input.sections) {
    if (!isRecord(raw)) return { ok: false, message: 'Bad request.' };
    const heading = str(raw.heading, SHORT_MAX);
    if (!heading) return { ok: false, message: 'Every section needs a heading.' };
    const id = str(raw.id, 40);
    if (!id || ids.has(id)) return { ok: false, message: 'Bad request.' };
    ids.add(id);
    const kind = (AI_SECTION_KINDS as readonly string[]).includes(String(raw.kind))
      ? (raw.kind as AiSectionKind)
      : 'text';
    sections.push({ id, kind, heading, notes: str(raw.notes, LONG_MAX) });
  }
  return {
    ok: true,
    value: {
      name,
      metaTitle: str(input.metaTitle, SHORT_MAX),
      metaDescription: str(input.metaDescription, LONG_MAX),
      heroHeading: str(input.heroHeading, SHORT_MAX),
      heroSubheading: str(input.heroSubheading, LONG_MAX),
      sections,
    },
  };
}

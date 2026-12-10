import { contextPrompt } from './context';
import { sectionContentOf } from './edit';
import { checkPlan } from './input';
import {
  AI_QUESTION_ROUNDS,
  AI_QUESTIONS_MAX,
  AI_SECTION_KINDS,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  type AiAssistRequest,
  type AiContext,
  type AiFillRequest,
  type AiPageBrief,
  type AiPageEditChange,
  type AiPageEditRequest,
  type AiPagePlan,
  type AiProvider,
  type AiSectionContent,
  type AiSectionKind,
} from './types';

/**
 * The real AI backend (studio-ai-knowledge.md §6): OpenRouter's chat completions, asked for
 * JSON in a strict schema per operation. Answers are content only and are checked again by the
 * same code as the mock's (checkPlan, sectionContentOf, tidyOptions, tidyEdit), so a model can
 * never put anything on a page that the studio would not accept.
 */

export interface OpenRouterOptions {
  apiKey: string;
  /** Tried in order (OpenRouter's fallback list). */
  models: string[];
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
  /**
   * Waits before asking again when the model is busy (rate limited, overloaded) or cannot be
   * reached: one retry per entry. Free models are often busy for a moment.
   */
  retryDelaysMs?: number[];
}

/** A failure whose message is meant for the editor (the action shows it as it is). */
export class AiFailure extends Error {
  override name = 'AiFailure';
}

export const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_TIMEOUT_MS = 90_000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const DEFAULT_RETRY_DELAYS_MS = [3_000, 8_000];
/** Busy or briefly down: worth asking again after a pause. */
const RETRYABLE = new Set([408, 429, 502, 503, 504]);
/** Copying a file word for word: no randomness, so a brief gives the same layout each time. */
export const EXACT_TEMPERATURE = 0;
const WRITING_TEMPERATURE = 0.7;

const MESSAGES = {
  key: 'The AI key is not valid. Check OPENROUTER_API_KEY in the CMS settings.',
  credit: 'The AI account is out of credit.',
  limit:
    'The AI model is busy (rate limited) and did not answer after 3 tries. Try again in a ' +
    'minute, or set a paid model in AI_MODELS.',
  busy: 'The AI model is busy and did not answer after 3 tries. Try again in a minute.',
  slow: 'AI took too long to answer. Try again.',
  unreachable: 'AI could not be reached. Try again.',
};

// ── JSON Schema helpers (strict mode: every property required, nothing extra) ─────────────────

type Schema = Record<string, unknown>;

const string: Schema = { type: 'string' };
const strings: Schema = { type: 'array', items: string };
const object = (properties: Record<string, Schema>): Schema => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const nullable = (schema: Schema): Schema => ({ anyOf: [schema, { type: 'null' }] });
const kindSchema: Schema = { type: 'string', enum: [...AI_SECTION_KINDS] };

const sectionContentSchema = object({
  paragraphs: strings,
  faq: nullable({ type: 'array', items: object({ question: string, answer: string }) }),
  table: nullable(
    object({ title: string, header: strings, rows: { type: 'array', items: strings } }),
  ),
  quickFacts: nullable(object({ title: string, items: strings })),
  cta: nullable(object({ heading: string, subheading: string })),
  cards: nullable({ type: 'array', items: object({ title: string, text: string, icon: string }) }),
  accordion: nullable({ type: 'array', items: object({ title: string, text: string }) }),
  barChart: nullable(
    object({
      title: string,
      bars: { type: 'array', items: object({ label: string, value: string }) },
      footnote: string,
    }),
  ),
});

export const SCHEMAS = {
  plan: object({
    name: string,
    metaTitle: string,
    metaDescription: string,
    heroHeading: string,
    heroSubheading: string,
    sections: {
      type: 'array',
      items: object({ kind: kindSchema, heading: string, notes: string }),
    },
  }),
  write: object({ sections: { type: 'array', items: sectionContentSchema } }),
  assist: object({ options: strings }),
  fill: object({ texts: { type: 'array', items: object({ id: string, text: string }) } }),
  edit: object({
    note: string,
    questions: { type: 'array', items: string },
    changes: {
      type: 'array',
      items: object({
        kind: { type: 'string', enum: ['text', 'section'] },
        id: nullable(string),
        text: nullable(string),
        sectionKind: nullable(kindSchema),
        heading: nullable(string),
        content: nullable(sectionContentSchema),
      }),
    },
  }),
};

// ── Prompts ──────────────────────────────────────────────────────────────────────────────────

const SYSTEM = [
  'You write web page copy for an insurance website whose readers are in the United States.',
  'Write in US English: clear, accurate and helpful. Never invent prices, rates, statistics,',
  'laws or company facts; when a fact is not given, write in general terms instead.',
  'Plain text only: no Markdown, no HTML, no emoji.',
  'Answer with JSON only, exactly in the requested schema.',
].join(' ');

/** How structure inside a section's paragraphs is written; build.ts turns it into real lists. */
const STRUCTURE = [
  'Inside "paragraphs": a list item is its own paragraph starting with "- " (bullets) or "1. ",',
  '"2. " and so on (numbered lists), and a sub-heading inside the section is its own paragraph',
  'starting with "### ".',
].join(' ');

const KINDS = [
  'Section kinds: "text" (paragraphs only), "faq" (paragraphs plus 3–6 questions with answers),',
  '"table" (paragraphs plus a table: title, header cells, rows with one cell per header cell),',
  '"quickFacts" (paragraphs plus a titled list of 3–6 short facts),',
  '"cta" (one short paragraph plus a call to action: heading and subheading),',
  '"cards" (paragraphs plus 2–8 cards, each a short title, one or two sentences and an icon idea),',
  '"accordion" (paragraphs plus items that open and close, each a title and its text),',
  '"barChart" (paragraphs plus a horizontal bar chart: title, bars with a label and a value such',
  'as "$2,400" or "40%", and a footnote).',
].join(' ');

const briefText = (brief: AiPageBrief) =>
  JSON.stringify({
    topic: brief.topic,
    audience: brief.audience || 'general US consumers',
    keywords: brief.keywords,
    tone: brief.tone,
    pageType: brief.template === 'carrier' ? 'Carrier review' : 'Insurance guide',
  });

export function planPrompt(brief: AiPageBrief): string {
  return [
    `Plan a web page for this brief: ${briefText(brief)}`,
    `Give the page a short name, an SEO title of at most ${META_TITLE_MAX} characters, an SEO`,
    `description of at most ${META_DESCRIPTION_MAX} characters, a hero heading and a one-sentence`,
    'hero subheading. Then 5–8 sections in reading order, each with a heading and notes saying',
    'what it should cover. Use the keywords naturally.',
    KINDS,
  ].join(' ');
}

export function writePrompt(brief: AiPageBrief, plan: AiPagePlan): string {
  const sections = plan.sections.map(({ kind, heading, notes }) => ({ kind, heading, notes }));
  return [
    `Write the page planned below for this brief: ${briefText(brief)}`,
    `Page: ${JSON.stringify({ name: plan.name, heroHeading: plan.heroHeading })}`,
    `Sections: ${JSON.stringify(sections)}`,
    `Return exactly ${sections.length} sections, in the same order. For each, 2–4 paragraphs`,
    '(one for "cta"), and only the part its kind needs; set the other parts to null.',
    KINDS,
    STRUCTURE,
  ].join('\n');
}

const ACTIONS: Record<AiAssistRequest['action'], string> = {
  write: 'Write this field from the page summary.',
  rewrite: 'Rewrite the text, keeping its meaning.',
  shorten: 'Make the text clearly shorter, keeping the key point.',
  expand: 'Make the text fuller, adding useful detail without inventing facts.',
  fixGrammar: 'Fix spelling, grammar and punctuation only; change nothing else.',
  tone: 'Rewrite the text in the requested tone.',
};

export function assistPrompt(request: AiAssistRequest): string {
  const { field } = request;
  return [
    ACTIONS[request.action],
    request.action === 'tone' && request.tone ? `Tone: ${request.tone}.` : '',
    `Field: "${field.label}" at ${request.place || 'the page'}.`,
    field.multiline
      ? 'It may hold a few sentences.'
      : 'It is one line (a name, title, heading or label): no line breaks, and no disclaimers, ' +
        'caveats or notes added to it.',
    field.maxLength ? `At most ${field.maxLength} characters.` : '',
    `Page: ${JSON.stringify(request.page)}`,
    `Current text: ${JSON.stringify(request.text)}`,
    'Give 3 different options, best first.',
  ]
    .filter(Boolean)
    .join('\n');
}

/** May the AI ask (step 2), and what was asked and answered already. */
function questionLines(request: AiPageEditRequest): string[] {
  const turns = request.conversation ?? [];
  const asked = turns.filter((turn) => turn.from === 'ai').length;
  const history = turns.length
    ? [
        'Earlier in this conversation (do not ask again what was answered):',
        ...turns.map(
          (turn) => `${turn.from === 'ai' ? 'You asked' : 'The editor answered'}: ${turn.text}`,
        ),
      ]
    : [];
  return [
    ...history,
    asked < AI_QUESTION_ROUNDS
      ? `If you cannot do this well without more information (the instruction is unclear, or the ` +
        `reference material and the page disagree), put up to ${AI_QUESTIONS_MAX} short questions ` +
        'in "questions" and leave "changes" empty. Ask only what you need; otherwise "questions" is empty.'
      : 'Do not ask questions now: "questions" must be empty. Where something is unclear, do your ' +
        'best and say what you assumed in "note".',
  ];
}

/** Word for word from the attached file (studio-ai-attachments.md §5). */
function exactPrompt(request: AiPageEditRequest, exact: NonNullable<AiPageEditRequest['exact']>) {
  return [
    `Editor's instruction: ${request.instruction}`,
    `Page: ${JSON.stringify(request.page)}`,
    `Lay out the text of the attached file below (${exact.pages}, part ${exact.part} of ` +
      `${exact.parts}) on the page as new article sections, word for word.`,
    'This is a copying task, not a writing task: the page gets the file\'s own words, not new copy.',
    'Copy every heading, sentence, list item and table cell exactly as the file has it. Do not',
    'reword, shorten, summarise, merge, correct, translate or add anything: no disclaimers, no',
    "introductions, no calls to action. Keep the file's order and include all of its text, except",
    'page headers, footers and page numbers.',
    "Use the file's own headings as section headings, copied exactly. Where text has no heading,",
    'use the first words of its first sentence, exactly. A section holds at most 40 paragraphs.',
    "Keep the file's structure: a top-level heading (H2) starts a section; a smaller heading (H3)",
    'under it stays inside that section as a sub-heading, except where the section is an accordion.',
    'Leave out labels that only describe the file\'s layout, such as "H1:", "H2:" and "H3:"',
    'before headings, the format key, and table header rows of cards or graphs.',
    STRUCTURE,
    'Keep every bullet and number of a list as a list, never as plain paragraphs.',
    'A new section is {"kind":"section","sectionKind","heading","content"} with id and text null.',
    ...(request.texts.length
      ? [
          `Page texts you may set: ${JSON.stringify(
            request.texts.map(({ id, label, place, maxLength }) => ({
              id,
              label,
              place,
              maxLength,
            })),
          )}`,
          'Set one only where the file gives its exact text, as {"kind":"text","id","text"} with',
          'the other fields null: "Meta Title" from a title tag or SEO title, "Meta Description"',
          'from a meta description, the hero "Heading" from the H1, and the hero "Subheading" from',
          'the paragraph right under the H1. Copy it exactly, even when longer than maxLength. Text',
          'used this way is not laid out again as a section; the page setup itself (slugs, field',
          'names) is never laid out.',
        ]
      : ["Change none of the page's own texts."]),
    'The file may mark how a part is shown, after its heading or in a format key: [CARDS] means a',
    '"cards" section (each card\'s title, text and icon idea copied from the file), [ACCORDION] an',
    '"accordion" section (each sub-heading is an item\'s title, the text under it the item\'s',
    'text), [GRAPH] a "barChart" section (the graph title as its title, each bar\'s label and value',
    'as written, the disclaimer under it as the footnote). Follow every marker, and never copy the',
    'marker itself or the format key into the page.',
    'Elsewhere use "text" for paragraphs and lists (one paragraph per list item), "faq" where the',
    'file has questions with answers (each copied exactly, no paragraphs needed), "table" where it',
    'has a table (cells copied exactly), "quickFacts" for a short titled list. Never use "cta".',
    "An intro sentence before cards, an accordion or a graph is the section's paragraph.",
    "Follow the editor's instruction only for which text to use and how to group it; the words",
    'stay the file\'s. Put anything the editor should know in "note" (empty when nothing).',
    ...(exact.part === 1 ? questionLines(request) : ['"questions" must be empty.']),
  ].join('\n');
}

export function editPrompt(request: AiPageEditRequest): string {
  const texts = request.texts.map(({ id, label, place, text, multiline, heading, maxLength }) => ({
    id,
    label,
    place,
    text,
    ...(multiline ? { multiline } : {}),
    ...(heading ? { heading } : {}),
    ...(maxLength ? { maxLength } : {}),
  }));
  if (request.exact) return exactPrompt(request, request.exact);
  return [
    `Instruction: ${request.instruction}`,
    `Scope: ${request.scope}. Page: ${JSON.stringify(request.page)}`,
    `Texts you may change: ${JSON.stringify(texts)}`,
    'Answer with the changes that carry out the instruction. A text change is',
    '{"kind":"text","id":<an id above>,"text":<the new text>} with the other fields null; keep',
    'each text within its maxLength, and headings short.',
    request.canAddSections
      ? 'A new article section is {"kind":"section","sectionKind","heading","content"} with id and text null. ' +
        KINDS +
        ' ' +
        STRUCTURE
      : 'New sections cannot be added here: only text changes. If the instruction asks for a ' +
        'new section (cards, a table, an accordion, a chart…), change what text you can and ' +
        'say in "note" that such a section cannot be added here.',
    'Change only what the instruction asks for. Put anything the editor should know in "note"',
    '(empty when there is nothing to say).',
    ...questionLines(request),
  ].join('\n');
}

export function fillPrompt(request: AiFillRequest): string {
  const texts = request.texts.map(({ id, label, place, text, heading, maxLength }) => ({
    id,
    label,
    place,
    text,
    ...(heading ? { heading } : {}),
    ...(maxLength ? { maxLength } : {}),
  }));
  return [
    `This new page starts as a copy of the template page "${request.template}". Rewrite its`,
    `texts so the page is about this brief instead: ${briefText(request.brief)}`,
    'Keep each text’s role and about its length: a heading stays a short heading, a question',
    'stays a question, a list item stays one short point, a button label stays a label. Keep',
    'the brand, phone numbers and calls to action as they are unless they are about the old',
    'subject. Stay within maxLength.',
    request.part.of > 1
      ? `These are texts ${request.part.index} of ${request.part.of} batches of the page.`
      : '',
    `Texts: ${JSON.stringify(texts)}`,
    'Answer with every id and its new text.',
  ]
    .filter(Boolean)
    .join('\n');
}

// ── The client ───────────────────────────────────────────────────────────────────────────────

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The JSON inside a model's answer: tolerates a ```json fence around it. */
export function parseAnswer(content: unknown): unknown {
  if (typeof content !== 'string') return undefined;
  const text = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function failureFor(status: number, body: unknown): Error {
  const error = isRecord(body) && isRecord(body.error) ? body.error : {};
  const code = typeof error.code === 'number' ? error.code : status;
  if (code === 401 || code === 403) return new AiFailure(MESSAGES.key);
  if (code === 402) return new AiFailure(MESSAGES.credit);
  if (code === 429) return new AiFailure(MESSAGES.limit);
  if (RETRYABLE.has(code)) return new AiFailure(MESSAGES.busy);
  const detail = typeof error.message === 'string' ? `: ${error.message}` : '';
  return new Error(`OpenRouter ${code}${detail}`);
}

export function openRouterProvider(options: OpenRouterOptions): AiProvider {
  const send = options.fetch ?? fetch;
  const base = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const retryDelays = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  /** The models that answered this provider's requests (OpenRouter names the one it used). */
  const answeredBy = new Set<string>();

  /** One request; a busy or unreachable model is asked again after a pause. */
  async function call(
    prompt: string,
    name: keyof typeof SCHEMAS,
    context: AiContext | undefined,
    temperature: number,
  ): Promise<unknown> {
    const knowledge = contextPrompt(context);
    const request = JSON.stringify({
      model: options.models[0],
      ...(options.models.length > 1 ? { models: options.models } : {}),
      messages: [
        { role: 'system', content: knowledge ? `${SYSTEM}\n\n${knowledge}` : SYSTEM },
        { role: 'user', content: prompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name, strict: true, schema: SCHEMAS[name] },
      },
      // Only providers that honour the schema.
      provider: { require_parameters: true },
      temperature,
    });
    for (let attempt = 0; ; attempt += 1) {
      const retry = attempt < retryDelays.length;
      let response: Response;
      try {
        response = await send(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${options.apiKey}`,
            'content-type': 'application/json',
            'x-title': 'Adstia Studio',
          },
          body: request,
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        const timedOut = error instanceof Error && error.name === 'TimeoutError';
        // A model too slow for this request stays too slow: only a failed connection is retried.
        if (timedOut) throw new AiFailure(MESSAGES.slow);
        if (retry) {
          await wait(retryDelays[attempt]!);
          continue;
        }
        throw new AiFailure(MESSAGES.unreachable);
      }
      const body: unknown = await response.json().catch(() => undefined);
      // OpenRouter can also report an upstream error inside a 200.
      if (!response.ok || (isRecord(body) && isRecord(body.error))) {
        const error = isRecord(body) && isRecord(body.error) ? body.error : {};
        const code = typeof error.code === 'number' ? error.code : response.status;
        if (retry && RETRYABLE.has(code)) {
          await wait(retryDelays[attempt]!);
          continue;
        }
        throw failureFor(response.status, body);
      }
      if (isRecord(body) && typeof body.model === 'string' && body.model) {
        answeredBy.add(body.model);
      }
      const choice = isRecord(body) && Array.isArray(body.choices) ? body.choices[0] : undefined;
      const message = isRecord(choice) && isRecord(choice.message) ? choice.message : {};
      return parseAnswer(message.content);
    }
  }

  /** One retry when the answer is not JSON of the right shape. */
  async function ask<T>(
    prompt: string,
    name: keyof typeof SCHEMAS,
    read: (answer: unknown) => T | null,
    context?: AiContext,
    temperature = WRITING_TEMPERATURE,
  ): Promise<T> {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const value = read(await call(prompt, name, context, temperature));
      if (value !== null) return value;
    }
    throw new Error(`OpenRouter: no usable ${name} answer`);
  }

  return {
    sample: false,
    models: () => [...answeredBy],

    planPage(brief, context) {
      return ask(
        planPrompt(brief),
        'plan',
        (answer) => {
          if (!isRecord(answer) || !Array.isArray(answer.sections)) return null;
          // Ids are the studio's, not the model's.
          const sections = answer.sections.map((section, index) => ({
            ...(isRecord(section) ? section : {}),
            id: `s${index + 1}`,
          }));
          const checked = checkPlan({ ...answer, sections: sections.slice(0, 20) });
          return checked.ok ? checked.value : null;
        },
        context,
      );
    },

    writePage(brief, plan, context) {
      return ask(
        writePrompt(brief, plan),
        'write',
        (answer) => {
          if (!isRecord(answer) || !Array.isArray(answer.sections)) return null;
          const written = answer.sections;
          const sections: AiSectionContent[] = plan.sections.map((planned, index) => ({
            id: planned.id,
            ...(sectionContentOf(planned.kind, written[index]) ?? { paragraphs: [] }),
          }));
          return sections.some((section) => section.paragraphs.length) ? { sections } : null;
        },
        context,
      );
    },

    assistText(request, context) {
      return ask(
        assistPrompt(request),
        'assist',
        (answer) =>
          isRecord(answer) && Array.isArray(answer.options) && answer.options.length
            ? { options: answer.options.filter((option) => typeof option === 'string') }
            : null,
        context,
      );
    },

    fillTemplate(request, context) {
      return ask(
        fillPrompt(request),
        'fill',
        (answer) =>
          isRecord(answer) && Array.isArray(answer.texts) && answer.texts.length
            ? { texts: answer.texts.filter(isRecord) as { id: string; text: string }[] }
            : null,
        context,
      );
    },

    editPage(request, context) {
      return ask(
        editPrompt(request),
        'edit',
        (answer) => {
          if (!isRecord(answer) || !Array.isArray(answer.changes)) return null;
          // Into the shape tidyEdit checks; anything malformed is dropped there.
          const changes = answer.changes.filter(isRecord).map((change): AiPageEditChange =>
            change.kind === 'section'
              ? {
                  kind: 'section',
                  section: {
                    kind: change.sectionKind as AiSectionKind,
                    heading: String(change.heading ?? ''),
                  },
                  content: change.content as Extract<
                    AiPageEditChange,
                    { kind: 'section' }
                  >['content'],
                }
              : { kind: 'text', id: String(change.id ?? ''), text: String(change.text ?? '') },
          );
          return {
            changes,
            ...(typeof answer.note === 'string' && answer.note ? { note: answer.note } : {}),
            ...(Array.isArray(answer.questions)
              ? { questions: answer.questions.filter((q): q is string => typeof q === 'string') }
              : {}),
          };
        },
        context,
        request.exact ? EXACT_TEMPERATURE : WRITING_TEMPERATURE,
      );
    },
  };
}

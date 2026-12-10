/**
 * The studio's AI interface (docs/architecture/studio-ai.md §3). Every operation takes plain,
 * serialisable input and returns content (text), never Payload field data: the studio's builder
 * (build.ts) turns content into page fields with the live schema. A backend only writes text.
 */

/** Page types AI can draft today (the article layout). */
export const AI_PAGE_TEMPLATES = ['insurance', 'carrier'] as const;
export type AiPageTemplate = (typeof AI_PAGE_TEMPLATES)[number];

export const isAiPageTemplate = (value: string): value is AiPageTemplate =>
  (AI_PAGE_TEMPLATES as readonly string[]).includes(value);

export const AI_TONES = ['Friendly', 'Expert', 'Plain and simple', 'Persuasive'] as const;
export type AiTone = (typeof AI_TONES)[number];

/** What a section of a planned page is; decides the block embedded in its text (§4). */
export const AI_SECTION_KINDS = [
  'text',
  'faq',
  'table',
  'quickFacts',
  'cta',
  'cards',
  'accordion',
  'barChart',
] as const;
export type AiSectionKind = (typeof AI_SECTION_KINDS)[number];

export const AI_SECTION_KIND_LABELS: Record<AiSectionKind, string> = {
  text: 'Text',
  faq: 'FAQ',
  table: 'Table',
  quickFacts: 'Quick facts',
  cta: 'Call to action',
  cards: 'Cards',
  accordion: 'Accordion',
  barChart: 'Bar chart',
};

/**
 * Format markers a brief may put after a heading ("Key facts [CARDS]"): the section kind it
 * asks for. Never part of the heading itself.
 */
export const AI_FORMAT_MARKERS: Record<string, AiSectionKind> = {
  CARDS: 'cards',
  ACCORDION: 'accordion',
  GRAPH: 'barChart',
};
export const FORMAT_MARKER = /\s*\[(?:CARDS|ACCORDION|GRAPH)\]\s*/gi;

/** The number a bar is drawn at: "$2,400" → 2400, "40%" → 40; null when there is none. */
export function barNumber(value: string): number | null {
  const match = /-?\d[\d,]*(?:\.\d+)?/.exec(value);
  if (!match) return null;
  const number = Number(match[0].replace(/,/g, ''));
  return Number.isFinite(number) ? number : null;
}

/** What the editor asks for. */
export interface AiPageBrief {
  topic: string;
  audience: string;
  keywords: string[];
  tone: AiTone;
  template: AiPageTemplate;
  /** The AI topic guide chosen (an `ai-guides` id), else the folder's topic is used. */
  guide?: number | null;
}

export interface AiPlannedSection {
  /** Stable while the plan is edited (keys, moves). */
  id: string;
  kind: AiSectionKind;
  heading: string;
  /** What the section should cover: guidance for writing it. */
  notes: string;
}

/** The proposed page, reviewed and edited before anything is written. */
export interface AiPagePlan {
  name: string;
  metaTitle: string;
  metaDescription: string;
  heroHeading: string;
  heroSubheading: string;
  sections: AiPlannedSection[];
}

/** The written text of one planned section. Only the kind's own part is filled. */
export interface AiSectionContent {
  /** The planned section's id. */
  id: string;
  paragraphs: string[];
  faq?: { question: string; answer: string }[];
  table?: { title: string; header: string[]; rows: string[][] };
  quickFacts?: { title: string; items: string[] };
  cta?: { heading: string; subheading: string };
  /** Illustrated cards; `icon` is an idea for the editor (icons are images, picked by hand). */
  cards?: { title: string; text: string; icon: string }[];
  accordion?: { title: string; text: string }[];
  /** A horizontal bar chart; `value` as written ("$2,400"), its number is what is drawn. */
  barChart?: { title: string; bars: { label: string; value: string }[]; footnote: string };
}

export interface AiPageContent {
  sections: AiSectionContent[];
}

/** What ✨ on a text field can do (§5). Every action but `write` needs text to work on. */
export const AI_ASSIST_ACTIONS = [
  'write',
  'rewrite',
  'shorten',
  'expand',
  'fixGrammar',
  'tone',
] as const;
export type AiAssistAction = (typeof AI_ASSIST_ACTIONS)[number];

export const AI_ASSIST_ACTION_LABELS: Record<AiAssistAction, string> = {
  write: 'Write from page',
  rewrite: 'Rewrite',
  shorten: 'Shorten',
  expand: 'Expand',
  fixGrammar: 'Fix grammar',
  tone: 'Change tone',
};

/** A request from ✨ on one field: the field, its text and a little about the page. */
export interface AiAssistRequest {
  action: AiAssistAction;
  /** Only for `tone`. */
  tone?: AiTone;
  /** The field's text now (may be empty for `write`). */
  text: string;
  field: {
    name: string;
    label: string;
    /** A textarea: answers may have several sentences. */
    multiline: boolean;
    /** The field's hard limit, else the SEO advice for SEO fields. */
    maxLength?: number;
  };
  /** Where the field is, as the panel names it ("FAQ › Question"). */
  place: string;
  page: { name: string; type: string; heading: string; description: string };
}

export interface AiAssistAnswer {
  /** Alternatives to choose from, best first (at most 3). */
  options: string[];
}

/** A text the AI tab may change (§6). `id` is opaque ("t1"): the browser maps it to a field. */
export interface AiEditText {
  id: string;
  label: string;
  /** Where it is ("Content section 2 › Content"). */
  place: string;
  text: string;
  multiline: boolean;
  /** A heading (a heading field, or a heading in rich text). */
  heading: boolean;
  maxLength?: number;
}

export interface AiPageEditRequest {
  instruction: string;
  /** "Whole page", or the selected block's name. */
  scope: string;
  page: AiAssistRequest['page'];
  texts: AiEditText[];
  /** Whether new article sections can be added here. */
  canAddSections: boolean;
  /**
   * The questions the AI asked about this instruction and the editor's answers, oldest first
   * (studio-ai-attachments.md §4, step 2). Kept in the tab only.
   */
  conversation?: AiTurn[];
  /**
   * Set by the server only: lay the attached file's text out word for word as new sections
   * (§5), part `part` of `parts`; the page's own texts are not sent.
   */
  exact?: { part: number; parts: number; pages: string };
}

/** How a word-for-word layout compares with its file. */
export interface AiExactSummary {
  /** Pieces (headings, paragraphs, cells…) found in the file, of all proposed. */
  matched: number;
  total: number;
  /** How much of the file's text (or of the pages asked for) the proposal holds, 0–1. */
  coverage: number;
  /** Requests it took. */
  parts: number;
  /** The file's lines nowhere in the proposal (at most 12), to check what was left out. */
  unused?: string[];
}

/** One message of an AI tab conversation. */
export interface AiTurn {
  from: 'ai' | 'editor';
  text: string;
}

/** Question rounds per instruction; after them the AI must do its best. */
export const AI_QUESTION_ROUNDS = 2;
export const AI_QUESTIONS_MAX = 3;

export type AiPageEditChange =
  | {
      kind: 'text';
      id: string;
      text: string;
      /** Word for word from a file: the text when it is not found in it. */
      notInFile?: string[];
    }
  | {
      kind: 'section';
      section: { kind: AiSectionKind; heading: string };
      content: Omit<AiSectionContent, 'id'>;
      /** Word for word from a file: the pieces not found in it (studio-ai-attachments.md §5). */
      notInFile?: string[];
    };

export interface AiPageEdit {
  changes: AiPageEditChange[];
  /** Anything the AI wants the editor to know (shown above the changes). */
  note?: string;
  /** Word for word from a file: how the answer compares with the file (§5). */
  exact?: AiExactSummary;
  /** Questions to answer first, instead of changes, when the AI is unsure. */
  questions?: string[];
}

/**
 * AI fills a template (studio-ai-knowledge.md §5): the template page's texts, in batches, to be
 * rewritten for the brief. Each text keeps its role; the answer only names the ids sent.
 */
export interface AiFillRequest {
  brief: AiPageBrief;
  /** The template page's name ("Car insurance in Texas"). */
  template: string;
  texts: AiEditText[];
  /** Which batch this is, for long templates: { index: 1, of: 3 }. */
  part: { index: number; of: number };
}

export interface AiFillAnswer {
  texts: { id: string; text: string }[];
}

/**
 * What the AI is told about the site besides the request (studio-ai-knowledge.md §4), built on
 * the server: `rules` are written by the site's admins and followed; `reference` is material to
 * draw on (example pages, documents), never instructions; `source` is a file to lay out word
 * for word (studio-ai-attachments.md §5): copying it is the task.
 */
export interface AiContextBlock {
  kind: 'rules' | 'reference' | 'source';
  label: string;
  text: string;
  /** What "Used: …" names (one entry for all of a document's extracts); else `label`. */
  source?: string;
}

export interface AiContext {
  blocks: AiContextBlock[];
  /** For the editor: "Site writing guide", "Topic: Car insurance"… */
  used: string[];
}

/** The AI backend, as the studio sees it: the mock (mock.ts) or OpenRouter (openrouter.ts). */
export interface AiProvider {
  /** Whether answers are samples (the mock): the UI labels them. */
  readonly sample: boolean;
  /** The models that answered so far (none for the samples). */
  models(): string[];
  planPage(brief: AiPageBrief, context?: AiContext): Promise<AiPagePlan>;
  writePage(brief: AiPageBrief, plan: AiPagePlan, context?: AiContext): Promise<AiPageContent>;
  assistText(request: AiAssistRequest, context?: AiContext): Promise<AiAssistAnswer>;
  editPage(request: AiPageEditRequest, context?: AiContext): Promise<AiPageEdit>;
  fillTemplate(request: AiFillRequest, context?: AiContext): Promise<AiFillAnswer>;
}

/** What an AI server action returns to the browser; `used` names the knowledge sent with it. */
export type AiResult<T> =
  | {
      ok: true;
      data: T;
      sample: boolean;
      used?: string[];
      /** The models that answered (AI_MODELS); shown under the answer. */
      models?: string[];
    }
  | { ok: false; message: string };

/** SEO lengths the plan review counts against (studio fields use the same advice). */
export const META_TITLE_MAX = 60;
export const META_DESCRIPTION_MAX = 160;

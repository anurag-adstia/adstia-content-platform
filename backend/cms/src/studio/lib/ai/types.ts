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
export const AI_SECTION_KINDS = ['text', 'faq', 'table', 'quickFacts', 'cta'] as const;
export type AiSectionKind = (typeof AI_SECTION_KINDS)[number];

export const AI_SECTION_KIND_LABELS: Record<AiSectionKind, string> = {
  text: 'Text',
  faq: 'FAQ',
  table: 'Table',
  quickFacts: 'Quick facts',
  cta: 'Call to action',
};

/** What the editor asks for. */
export interface AiPageBrief {
  topic: string;
  audience: string;
  keywords: string[];
  tone: AiTone;
  template: AiPageTemplate;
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
}

export interface AiPageContent {
  sections: AiSectionContent[];
}

/** The AI backend, as the studio sees it. Today the mock (mock.ts); later the real one. */
export interface AiProvider {
  /** Whether answers are samples (the mock): the UI labels them. */
  readonly sample: boolean;
  planPage(brief: AiPageBrief): Promise<AiPagePlan>;
  writePage(brief: AiPageBrief, plan: AiPagePlan): Promise<AiPageContent>;
}

/** What an AI server action returns to the browser. */
export type AiResult<T> = { ok: true; data: T; sample: boolean } | { ok: false; message: string };

/** SEO lengths the plan review counts against (studio fields use the same advice). */
export const META_TITLE_MAX = 60;
export const META_DESCRIPTION_MAX = 160;

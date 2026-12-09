import { bare, clip, fixGrammar, mockAssist, mockSection, titleCase } from './mock';
import {
  AI_TONES,
  FORMAT_MARKER,
  type AiAssistAction,
  type AiContext,
  type AiEditText,
  type AiPageBrief,
  type AiPageEdit,
  type AiPageEditChange,
  type AiPageEditRequest,
  type AiSectionKind,
  type AiTone,
} from './types';

/**
 * Sample answers for the AI tab (studio-ai.md §6). The mock understands a few kinds of request
 * by their words; anything else gets a note saying what it understands.
 */

const UNDERSTOOD =
  'The sample AI understands: add an FAQ, table, quick facts or call to action section; "add a ' +
  'section about …"; write the SEO title and description; shorten headings or text; fix ' +
  'grammar; a tone (friendlier, expert, plainer, persuasive); rewrite.';

const TONE_WORDS: [RegExp, AiTone][] = [
  [/friendl/, 'Friendly'],
  [/expert|professional|authoritative/, 'Expert'],
  [/plain|simple|simpler/, 'Plain and simple'],
  [/persuasive|convinc|sell/, 'Persuasive'],
];

/** "Car Insurance for Seniors: The Complete Guide" → "Car Insurance for Seniors". */
function shortHeading(text: string): string {
  if (/^frequently asked questions$/i.test(text.trim())) return 'FAQs';
  const head = text.split(/:\s+/)[0]!.trim();
  if (head !== text.trim()) return head;
  // "Car Insurance for" → "Car Insurance": a heading does not end on a small word.
  return clip(text, Math.max(16, Math.round(text.length * 0.7))).replace(
    /(\s+(?:a|an|and|at|by|for|in|of|on|or|the|to|with))+$/i,
    '',
  );
}

const fieldName = (text: AiEditText) =>
  /meta ?title|seo title/i.test(text.label)
    ? 'metaTitle'
    : /meta ?description|seo description/i.test(text.label)
      ? 'metaDescription'
      : text.label;

export function mockEdit(request: AiPageEditRequest): AiPageEdit {
  const turns = request.conversation ?? [];
  // A vague instruction gets a question first (step 2), so the flow can be tried without AI.
  if (
    !turns.length &&
    /^(improve|update|change|edit|fix|rewrite)( (it|this|the page|this page))?[.!]?$/i.test(
      request.instruction.trim(),
    )
  ) {
    return {
      changes: [],
      questions: [
        'Which part should change: the headings, the text, or a new section?',
        'Who is the page for, and what should they do after reading it?',
      ],
    };
  }
  const ask = [request.instruction, ...turns.filter((t) => t.from === 'editor').map((t) => t.text)]
    .join(' ')
    .toLowerCase();
  const { page, texts } = request;
  const changes: AiPageEditChange[] = [];
  const notes = new Set<string>();
  const filled = texts.filter((text) => text.text.trim());
  const topic = titleCase(bare(page.name || page.heading || 'this topic'));
  const brief: AiPageBrief = {
    topic: topic.toLowerCase(),
    audience: '',
    keywords: [],
    tone: 'Friendly',
    template: 'insurance',
  };

  const addSection = (kind: AiSectionKind, heading: string) => {
    if (!request.canAddSections) {
      notes.add('Sections cannot be added to this page.');
      return;
    }
    const { id: _id, ...content } = mockSection(brief, { id: 'new', kind, heading, notes: '' });
    changes.push({ kind: 'section', section: { kind, heading }, content });
  };

  const change = (text: AiEditText, next: string | undefined) => {
    if (next && next.trim() && next !== text.text) {
      changes.push({ kind: 'text', id: text.id, text: next });
    }
  };

  const transform = (action: AiAssistAction, targets: AiEditText[], tone?: AiTone) => {
    for (const text of targets) {
      const { options } = mockAssist({
        action,
        tone,
        text: text.text,
        field: {
          name: fieldName(text),
          label: text.label,
          multiline: text.multiline,
          maxLength: text.maxLength,
        },
        place: text.place,
        page,
      });
      change(text, options[0]);
    }
  };

  // New sections
  if (/\bfaqs?\b|questions/.test(ask)) addSection('faq', 'Frequently Asked Questions');
  if (/call to action|\bcta\b|get quotes/.test(ask)) addSection('cta', 'Compare Quotes Today');
  if (/\btable\b|compar/.test(ask)) addSection('table', `${topic}: Costs Compared`);
  if (/quick facts|key facts/.test(ask)) addSection('quickFacts', 'Key Facts at a Glance');
  if (/\bcards?\b/.test(ask)) addSection('cards', 'What to Know');
  if (/accordion/.test(ask)) addSection('accordion', 'Common Questions');
  if (/\b(?:bar )?(?:chart|graph)\b/.test(ask))
    addSection('barChart', `${topic}: Costs at a Glance`);
  const about = /section (?:about|on) (.+)$/i.exec(request.instruction.trim());
  if (about) addSection('text', titleCase(bare(about[1]!)));

  // Texts
  if (/\bseo\b|\bmeta\b|search/.test(ask)) {
    const seo = texts.filter((text) => fieldName(text) !== text.label);
    if (seo.length === 0) notes.add('There are no SEO fields in this scope.');
    transform('write', seo);
  }
  if (/shorten|shorter|concise|\btrim\b/.test(ask)) {
    if (/heading|title/.test(ask)) {
      for (const text of filled.filter((item) => item.heading)) {
        change(text, shortHeading(text.text));
      }
    } else {
      transform('shorten', filled);
    }
  }
  if (/grammar|spelling|typo/.test(ask)) {
    for (const text of filled) change(text, fixGrammar(text.text, text.multiline));
  }
  const tone = TONE_WORDS.find(([words]) => words.test(ask))?.[1];
  if (tone && AI_TONES.includes(tone)) {
    transform(
      'tone',
      filled.filter((text) => text.multiline),
      tone,
    );
  }
  if (/rewrite|improve|reword|better/.test(ask)) transform('rewrite', filled.slice(0, 6));

  if (changes.length === 0 && notes.size === 0) notes.add(UNDERSTOOD);
  return { changes, ...(notes.size ? { note: [...notes].join(' ') } : {}) };
}

/**
 * Word for word from a file (studio-ai-attachments.md §5), without AI: the file part's lines
 * as text sections of up to 10 paragraphs, each headed by its first line when that is short.
 */
export function mockExact(context: AiContext | undefined): AiPageEdit {
  const text = context?.blocks.find((block) => block.kind === 'reference')?.text ?? '';
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const changes: AiPageEditChange[] = [];
  let index = 0;
  while (index < lines.length) {
    const first = lines[index]!;
    const titled = first.length <= 80 && !/[.!?:]$/.test(first);
    const heading = (titled ? first : first.split(' ').slice(0, 6).join(' '))
      .replace(FORMAT_MARKER, ' ')
      .trim();
    const start = titled ? index + 1 : index;
    const paragraphs = lines.slice(start, start + 10);
    index = start + Math.max(paragraphs.length, 1);
    changes.push({
      kind: 'section',
      section: { kind: 'text', heading },
      content: { paragraphs: paragraphs.length ? paragraphs : [first] },
    });
  }
  return { changes: changes.slice(0, 30) };
}

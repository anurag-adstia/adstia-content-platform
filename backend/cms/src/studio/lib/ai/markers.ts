import { normalized } from './exact';
import {
  AI_FORMAT_MARKERS,
  AI_SECTION_KIND_LABELS,
  barNumber,
  type AiPageEditChange,
  type AiSectionContent,
  type AiSectionKind,
} from './types';

/**
 * Format markers as a guarantee (studio-ai-attachments.md §5): a heading the brief marks
 * [CARDS], [ACCORDION] or [GRAPH] becomes that kind of section even when the model laid it out
 * as something else. The model's own texts are rearranged, never rewritten: a table's rows
 * become cards, "### " sub-headings become accordion items, a two-column table becomes bars.
 * What cannot be rearranged is named for the editor to check.
 */

type SectionChange = Extract<AiPageEditChange, { kind: 'section' }>;
type Content = SectionChange['content'];

const MARKED = /\[(CARDS|ACCORDION|GRAPH)\]/i;
const LABEL = /^\s*H[1-6]\s*:\s*/i;

/** A heading as compared: no label, marker, case or closing punctuation. Pure. */
export function headingKey(text: string): string {
  return normalized(text.replace(LABEL, '').replace(/\[(?:CARDS|ACCORDION|GRAPH)\]/gi, ' '))
    .toLowerCase()
    .replace(/[\s:.]+$/, '');
}

/**
 * The headings the file marks, by `headingKey`. The format key ("Format key: [CARDS] = …",
 * up to its first full stop) only explains the markers. A marker alone on a line belongs to the
 * line before it (a heading wrapped in the PDF). Pure.
 */
export interface Mark {
  kind: AiSectionKind;
  /** As the file writes it, without label or marker. */
  heading: string;
}

export function markedHeadings(fileText: string): Map<string, Mark> {
  const marks = new Map<string, Mark>();
  let inKey = false;
  let previous = '';
  for (const raw of fileText.split('\n')) {
    const line = raw.trim();
    if (/^Format key\s*:/i.test(line)) inKey = true;
    if (inKey) {
      if (/\.\s*$/.test(line)) inKey = false;
      continue;
    }
    if (!line) continue;
    const marker = MARKED.exec(line);
    if (marker) {
      const kind = AI_FORMAT_MARKERS[marker[1]!.toUpperCase()]!;
      const alone = line.replace(MARKED, '').trim() === '';
      const source = alone ? previous : line;
      const key = headingKey(source);
      const heading = normalized(source.replace(LABEL, '').replace(MARKED, ' '));
      if (key) marks.set(key, { kind, heading });
    }
    previous = line;
  }
  return marks;
}

/** Paragraphs split at "### " sub-headings: the text before the first, then each one's. */
function subSections(paragraphs: string[]) {
  const intro: string[] = [];
  const items: { title: string; text: string[] }[] = [];
  for (const paragraph of paragraphs) {
    const heading = /^#{2,4}\s+(.+)$/.exec(paragraph.trim());
    if (heading) items.push({ title: heading[1]!.trim(), text: [] });
    else if (items.length) items[items.length - 1]!.text.push(paragraph);
    else intro.push(paragraph);
  }
  return { intro, items: items.filter((item) => item.title && item.text.length) };
}

const columnOf = (header: string[], pattern: RegExp, fallback: number) => {
  const found = header.findIndex((cell) => pattern.test(cell));
  return found >= 0 ? found : fallback;
};

/** Title and text pairs from what the model gave, in the order of preference. */
function pairsOf(content: Content): { intro: string[]; pairs: { title: string; text: string; icon: string }[] } {
  const paragraphs = content.paragraphs ?? [];
  if (content.cards?.length) return { intro: paragraphs, pairs: content.cards };
  if (content.accordion?.length) {
    return { intro: paragraphs, pairs: content.accordion.map((item) => ({ ...item, icon: '' })) };
  }
  if (content.faq?.length) {
    return {
      intro: paragraphs,
      pairs: content.faq.map((item) => ({ title: item.question, text: item.answer, icon: '' })),
    };
  }
  if (content.table && content.table.header.length >= 2) {
    const { header, rows } = content.table;
    const title = columnOf(header, /title|name/i, 0);
    const text = columnOf(header, /text|description|detail/i, title === 0 ? 1 : 0);
    const icon = columnOf(header, /icon/i, -1);
    return {
      intro: paragraphs,
      pairs: rows
        .map((row) => ({
          title: row[title] ?? '',
          text: row[text] ?? '',
          icon: icon >= 0 ? (row[icon] ?? '') : '',
        }))
        .filter((pair) => pair.title || pair.text),
    };
  }
  const split = subSections(paragraphs);
  return {
    intro: split.intro,
    pairs: split.items.map((item) => ({ title: item.title, text: item.text.join(' '), icon: '' })),
  };
}

/** Bars from a table: labels in the first column, values in the first all-number column. */
function barsOf(content: Content): AiSectionContent['barChart'] | null {
  const paragraphs = content.paragraphs ?? [];
  const titleLine = paragraphs.find((paragraph) => /^Graph title\s*:/i.test(paragraph));
  const footnote = paragraphs.find((paragraph) => /^Disclaimer\s*:/i.test(paragraph));
  const table = content.table;
  if (!table || table.header.length < 2 || !table.rows.length) return null;
  const value = table.header.findIndex(
    (_, column) =>
      column > 0 && table.rows.every((row) => barNumber(row[column] ?? '') !== null),
  );
  if (value < 0) return null;
  return {
    title: titleLine?.replace(/^Graph title\s*:\s*/i, '') || table.title,
    bars: table.rows.map((row) => ({ label: row[0] ?? '', value: row[value] ?? '' })),
    footnote: footnote ?? '',
  };
}

/** The section as `kind`, rearranged from what the model gave; null when it cannot be. */
function asKind(change: SectionChange, kind: AiSectionKind): SectionChange | null {
  const { content } = change;
  const paragraphs = content.paragraphs ?? [];
  if (kind === 'cards' || kind === 'accordion') {
    const { intro, pairs } = pairsOf(content);
    if (pairs.length < 2) return null;
    const rest: Content = { paragraphs: intro };
    if (kind === 'cards') rest.cards = pairs;
    else rest.accordion = pairs.map(({ title, text }) => ({ title, text }));
    return { ...change, section: { ...change.section, kind }, content: rest };
  }
  if (kind === 'barChart') {
    const barChart = barsOf(content);
    if (!barChart) return null;
    const used = (paragraph: string) =>
      /^Graph title\s*:/i.test(paragraph) || /^Disclaimer\s*:/i.test(paragraph);
    return {
      ...change,
      section: { ...change.section, kind },
      content: { paragraphs: paragraphs.filter((paragraph) => !used(paragraph)), barChart },
    };
  }
  return null;
}

/** Whether the section already holds what its kind shows. */
function complete(change: SectionChange): boolean {
  const { content } = change;
  switch (change.section.kind) {
    case 'cards':
      return Boolean(content.cards?.length);
    case 'accordion':
      return Boolean(content.accordion?.length);
    case 'barChart':
      return Boolean(content.barChart?.bars.length);
    default:
      return true;
  }
}

export interface MarkerReport {
  changes: AiPageEditChange[];
  /** Notes for the editor: what was rearranged, and what could not be. */
  notes: string[];
}

/** The changes with every marked section of the kind its marker asks for. Pure. */
export function followMarkers(
  changes: AiPageEditChange[],
  marks: Map<string, Mark>,
  /** Name marked headings with no section of their own (word for word: headings are kept). */
  reportAbsent = true,
): MarkerReport {
  if (!marks.size) return { changes, notes: [] };
  const rearranged: string[] = [];
  const unchanged: string[] = [];
  const seen = new Set<string>();
  const out = changes.map((change) => {
    if (change.kind !== 'section') return change;
    const key = headingKey(change.section.heading);
    const wanted = marks.get(key)?.kind;
    if (!wanted) return change;
    seen.add(key);
    if (change.section.kind === wanted && complete(change)) return change;
    const fixed = asKind(change, wanted);
    const label = `“${change.section.heading}” (${AI_SECTION_KIND_LABELS[wanted].toLowerCase()})`;
    if (fixed) {
      rearranged.push(label);
      return fixed;
    }
    unchanged.push(label);
    return change;
  });
  const notes: string[] = [];
  if (rearranged.length) {
    notes.push(`Laid out as the brief marks it, from the AI's own text: ${rearranged.join(', ')}.`);
  }
  if (unchanged.length) {
    notes.push(
      `The AI did not lay these out as the brief marks them, and they could not be rearranged: ${unchanged.join(', ')}. Check them before applying.`,
    );
  }
  const absent = [...marks].filter(([key]) => !seen.has(key)).map(([, mark]) => mark.heading);
  if (reportAbsent && absent.length) {
    notes.push(
      `Marked in the brief but not laid out as a section of its own: ${absent.map((heading) => `“${heading}”`).join(', ')}. Check where that text went.`,
    );
  }
  return { changes: out, notes };
}

import type { StudioField } from '@adstia/sdk';

import { fieldLabel, findField, humanize } from '@/studio/lib/selection';

/**
 * Where the editor shows what stopped a publish (studio.md §5): the tab with the first field
 * to fix, the block or row it is in, and a short list of what to fix, so a field on the Config
 * tab or in an unselected block is not left unseen.
 */

export interface FieldProblem {
  path: string;
  message: string;
}

export interface ProblemPlace {
  /** Config for the page settings (Payload's sidebar), else Edit. */
  tab: 'edit' | 'config';
  /** The block or row holding the first problem, or null for the page itself. */
  select: string | null;
  /** "URL slug: Add a name or slug before publishing." and the like, a few at most. */
  summary: string;
}

/** Whether a page field (top-level name) is one of the settings Payload shows in its sidebar. */
function inSidebar(fields: StudioField[], name: string): boolean {
  return fields.some(
    (field) =>
      field.position === 'sidebar' &&
      (field.name === name || (!field.name && findField(field.fields ?? [], name) !== null)),
  );
}

/** The label of the field a problem is on: its last named part. */
function labelOf(fields: StudioField[], path: string): string {
  const name = path
    .split(/[.#]/)
    .filter((part) => part && !/^\d+$/.test(part))
    .at(-1);
  if (!name) return 'A field';
  const field = findField(fields, name);
  return field ? fieldLabel(field) : humanize(name);
}

/** The editor tab that shows a field: Config for page settings, else Edit. */
export function tabOf(pageFields: StudioField[], path: string): 'edit' | 'config' {
  return inSidebar(pageFields, path.split(/[.#]/)[0] ?? '') ? 'config' : 'edit';
}

export function problemPlace(
  pageFields: StudioField[],
  problems: FieldProblem[],
  shown = 3,
): ProblemPlace | null {
  const first = problems[0];
  if (!first) return null;
  const tab = tabOf(pageFields, first.path);
  // The deepest row the problem is in ("body.3.groups.0.contentSection.2.content" → its block).
  const row = /^(.*\.\d+)(?:\.|$)/.exec(first.path)?.[1] ?? null;
  const listed = problems
    .slice(0, shown)
    .map((problem) => `${labelOf(pageFields, problem.path)}: ${problem.message}`);
  const more = problems.length > shown ? ` And ${problems.length - shown} more.` : '';
  return { tab, select: tab === 'config' ? null : row, summary: listed.join(' ') + more };
}

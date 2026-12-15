import type { StudioSchema } from '@adstia/sdk';

import { newRow, type IndexMap } from '@/studio/lib/lists';
import { getIn, setIn, topKeyOf } from '@/studio/lib/values';

import { articleSectionsOf, buildSection } from './build';
import {
  withCellText,
  withHeadingText,
  withParagraphText,
  type EditTarget,
  type SectionPlace,
} from './edit';
import type { AiPageEditChange } from './types';

/**
 * Applying the AI tab's chosen changes (studio-ai.md §6), worked out without touching the
 * editor: the steps to run through `setValue` / `changeList`, what was left alone and why, and
 * the top-level fields Undo puts back.
 */

type Data = Record<string, unknown>;

export type ApplyStep =
  | { kind: 'set'; path: string; value: unknown }
  | { kind: 'list'; listPath: string; list: unknown[]; map: IndexMap };

export interface ApplyPlan {
  steps: ApplyStep[];
  /** Changes made, as the editor counts them. */
  applied: number;
  /** Texts edited since AI was asked: left as they are now. */
  stale: number;
  /** What could not be placed. */
  skipped: string[];
  /** The first new section, to select. */
  firstSection: string | null;
  /** Every top-level field a step changes (Undo restores these). */
  topKeys: string[];
}

export function planApply(
  schema: StudioSchema,
  current: Data,
  changes: AiPageEditChange[],
  targets: ReadonlyMap<string, EditTarget>,
  place: SectionPlace,
): ApplyPlan {
  const steps: ApplyStep[] = [];
  const skipped: string[] = [];
  let work = current;
  let applied = 0;
  let stale = 0;
  let firstSection: string | null = null;

  const set = (path: string, value: unknown) => {
    work = setIn(work, path, value);
    steps.push({ kind: 'set', path, value });
  };

  for (const change of changes) {
    if (change.kind !== 'text') continue;
    const target = targets.get(change.id);
    if (!target) continue;
    if (target.kind === 'field') {
      const now = getIn(work, target.path);
      if ((typeof now === 'string' ? now : '') !== target.before) {
        stale += 1;
        continue;
      }
      set(target.path, change.text);
    } else {
      const next =
        target.kind === 'heading'
          ? withHeadingText(getIn(work, target.path), target.index, target.before, change.text)
          : target.kind === 'cell'
            ? withCellText(
                getIn(work, target.path),
                target.index,
                target.row,
                target.column,
                target.before,
                change.text,
              )
            : withParagraphText(
                getIn(work, target.path),
                target.index,
                target.item,
                target.before,
                change.text,
              );
      if (!next) {
        stale += 1;
        continue;
      }
      set(target.path, next);
    }
    applied += 1;
  }

  const wanted = changes.filter(
    (change): change is Extract<AiPageEditChange, { kind: 'section' }> => change.kind === 'section',
  );
  if (wanted.length) {
    const sections = articleSectionsOf(schema);
    if (!sections.ok) {
      skipped.push(`new sections (${sections.reason})`);
    } else if (place.kind === 'none') {
      skipped.push(
        'new sections (this page has no Article body, and its page type keeps Content Sections out of its sections)',
      );
    } else {
      const blocks = wanted.map((change) => {
        const built = buildSection(schema, sections.value, change.section, {
          id: '',
          ...change.content,
        });
        skipped.push(...built.skipped);
        return built.block;
      });
      if (place.kind === 'list') {
        const existing = getIn(work, place.listPath);
        const list = Array.isArray(existing) ? existing : [];
        const at = Math.min(place.at, list.length);
        const next = [...list.slice(0, at), ...blocks, ...list.slice(at)];
        work = setIn(work, place.listPath, next);
        steps.push({
          kind: 'list',
          listPath: place.listPath,
          list: next,
          map: (index) => (index >= at ? index + blocks.length : index),
        });
        firstSection = `${place.listPath}.${at}`;
      } else {
        const existing = getIn(work, place.groupsPath);
        const groups = Array.isArray(existing) ? existing : [];
        set(place.groupsPath, [
          ...groups,
          { ...newRow(schema, sections.value.groups), contentSection: blocks },
        ]);
        firstSection = `${place.groupsPath}.${groups.length}.contentSection.0`;
      }
      applied += blocks.length;
    }
  }

  const topKeys = [
    ...new Set(steps.map((step) => topKeyOf(step.kind === 'set' ? step.path : step.listPath))),
  ];
  return { steps, applied, stale, skipped, firstSection, topKeys };
}

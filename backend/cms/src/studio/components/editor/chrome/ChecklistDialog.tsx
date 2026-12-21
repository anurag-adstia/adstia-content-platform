'use client';

import { Icon } from '@/studio/components/shell/icons';
import { Modal } from '@/studio/components/shell/Modal';
import { button } from '@/studio/components/ui';
import type { CheckGroup, CheckLevel, PageCheck } from '@/studio/lib/checklist';

/**
 * The pre-publish checklist's list (studio-admin.md §32). Before publishing (`publish`): shown
 * when there are problems or warnings, with "Publish anyway". From the menu (`review`): the
 * whole list, tips open, with Publish when there are changes to publish. Each line's "Go to"
 * shows its block or field in the editor.
 */

const GROUPS: Record<CheckGroup, string> = {
  seo: 'SEO',
  structuredData: 'Structured data',
  headings: 'Headings',
  images: 'Images',
  links: 'Links',
  content: 'Content',
};

const LEVELS: { level: CheckLevel; title: string; dot: string }[] = [
  { level: 'problem', title: 'To fix', dot: 'bg-red-500' },
  { level: 'warning', title: 'Worth a look', dot: 'bg-amber-400' },
  { level: 'tip', title: 'Tips', dot: 'bg-slate-300' },
];

export function ChecklistDialog({
  checks,
  mode,
  canPublish,
  busy,
  onGoTo,
  onPublish,
  onClose,
}: {
  checks: PageCheck[];
  mode: 'publish' | 'review';
  /** Publish is offered (there are changes to publish, and the editor may). */
  canPublish: boolean;
  busy: boolean;
  onGoTo: (check: PageCheck) => void;
  onPublish: () => void;
  onClose: () => void;
}) {
  const count = (level: CheckLevel) => checks.filter((check) => check.level === level).length;
  const problems = count('problem');
  const warnings = count('warning');
  const title =
    mode === 'review'
      ? 'Page check'
      : problems
        ? `${problems} ${problems === 1 ? 'thing' : 'things'} to fix before publishing`
        : 'A few things to look at before publishing';

  return (
    <Modal
      title={title}
      size="lg"
      onClose={onClose}
      onSubmit={() => canPublish && onPublish()}
      cancelLabel={mode === 'publish' ? 'Fix first' : 'Close'}
      actions={
        canPublish ? (
          <button
            type="submit"
            disabled={busy}
            className={button({ variant: mode === 'publish' && problems ? 'danger' : 'primary' })}
          >
            {busy ? 'Working…' : mode === 'publish' ? 'Publish anyway' : 'Publish'}
          </button>
        ) : null
      }
    >
      {problems + warnings === 0 ? (
        <p className="flex items-center gap-2 text-sm text-emerald-800">
          <Icon name="check" width={16} height={16} />
          Nothing to fix: SEO, structured data, headings, images, links and content look right.
        </p>
      ) : (
        <p className="text-sm text-slate-600">
          {mode === 'publish'
            ? 'Publishing is still up to you. “Go to” shows each one in the editor.'
            : 'What the page would go live with, from its latest saved changes.'}
        </p>
      )}
      {LEVELS.map(({ level, title: heading, dot }) => {
        const items = checks.filter((check) => check.level === level);
        if (!items.length) return null;
        const list = (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {items.map((check, index) => (
              <li key={`${check.path}-${index}`} className="flex items-start gap-3 px-3 py-2.5">
                <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${dot}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">{check.message}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    <span className="font-medium text-slate-600">{GROUPS[check.group]}</span> ·{' '}
                    {check.where}
                  </p>
                </div>
                {/* A site setting (empty path) is not on the page: nothing to go to. */}
                {check.path ? (
                  <button
                    type="button"
                    onClick={() => onGoTo(check)}
                    className={button({ size: 'sm' })}
                    aria-label={`Go to: ${check.message}`}
                  >
                    Go to
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        );
        // Before publishing, tips stay folded: they are not why the list opened.
        return level === 'tip' && mode === 'publish' ? (
          <details key={level}>
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              {heading} ({items.length})
            </summary>
            <div className="mt-2">{list}</div>
          </details>
        ) : (
          <section key={level} className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-700">
              {heading} ({items.length})
            </h3>
            {list}
          </section>
        );
      })}
    </Modal>
  );
}

'use client';

import type { Crumb } from '@/studio/lib/selection';

/** Page › Block › Nested block: each crumb selects that level (in the panel and the preview). */
export function Breadcrumb({
  crumbs,
  select,
}: {
  crumbs: Crumb[];
  select: (path: string | null) => void;
}) {
  return (
    <nav aria-label="Selection">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={crumb.path ?? 'page'} className="flex min-w-0 items-center gap-1">
              {index > 0 && <span aria-hidden>›</span>}
              {last ? (
                <span aria-current="location" className="truncate font-medium text-slate-800">
                  {crumb.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => select(crumb.path)}
                  className="max-w-48 truncate hover:text-teal-700 hover:underline"
                >
                  {crumb.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

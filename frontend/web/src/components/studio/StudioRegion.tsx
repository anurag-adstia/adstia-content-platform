import type { ReactNode } from 'react';

import { studioRequest } from '@/lib/studio/store';

/**
 * Marks an area of the page that is a field, not a block (the hero group, a section group), so
 * it can be selected in the studio preview like a block. Renders its children unchanged outside
 * a preview.
 */
export function StudioRegion({
  path,
  label,
  children,
}: {
  path: string;
  label: string;
  children: ReactNode;
}) {
  if (!studioRequest().paths) return children;
  return (
    <div
      data-studio-path={path}
      data-studio-kind="field"
      data-studio-name={label}
      style={{ display: 'contents' }}
    >
      {children}
    </div>
  );
}

import './studio.css';

import { inter } from '@/fonts';
import type { ReactNode } from 'react';

/**
 * The root of every studio screen inside Payload's admin (studio-in-admin.md §5). The studio's
 * styles, its theme and its reset apply only inside this element, so Payload's own screens keep
 * their look.
 */
export function StudioRoot({ children }: { children: ReactNode }) {
  return <div className={`studio ${inter.variable} font-sans antialiased`}>{children}</div>;
}

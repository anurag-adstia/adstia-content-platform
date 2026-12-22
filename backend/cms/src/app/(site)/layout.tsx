import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import React from 'react';

import { inter } from '@/fonts';
// The CMS's design tokens (light + html[data-theme='dark']), shared with the admin and studio.
import '@/styles/tokens.css';
import './landing.css';

/**
 * Root layout for the CMS's own pages outside Payload's admin (today only `/`). A separate root
 * layout because app/(payload)/layout.tsx is Payload's, which only serves /admin and /api.
 */

export const metadata: Metadata = {
  title: 'Adstia CMS',
  description: 'The Adstia content platform: build and publish landing pages from one place.',
  // The CMS is an internal tool: keep it out of search results.
  robots: { index: false, follow: false },
};

const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];

/**
 * The same theme the admin shows: Payload's `payload-theme` cookie (Account → Theme or the
 * studio's sidebar switch), else the browser's colour-scheme hint, else light.
 */
async function requestTheme(): Promise<Theme> {
  const fromCookie = (await cookies()).get('payload-theme')?.value;
  if (THEMES.includes(fromCookie as Theme)) return fromCookie as Theme;
  const fromHeader = (await headers()).get('Sec-CH-Prefers-Color-Scheme');
  if (THEMES.includes(fromHeader as Theme)) return fromHeader as Theme;
  return 'light';
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const theme = await requestTheme();
  return (
    <html lang="en" data-theme={theme} className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}

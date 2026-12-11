import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { FileBlock } from '@/components/blocks/file';
import { fileDetails } from '@/components/blocks/fileParts';
import type { BlockProps } from '@/components/blocks/types';

/** The File block as the server sends it, before the browser loads PDF.js. */

// The lazy wrapper (next/dynamic) renders the preview on the server in the app; here, directly.
vi.mock('@/components/blocks/FilePreviewLazy', async () => ({
  FilePreview: (await import('@/components/blocks/FilePreview')).FilePreview,
}));

type Block = BlockProps<'file'>['block'];

const pdf = {
  id: 91,
  filename: 'Plan Guide 2026.pdf',
  mimeType: 'application/pdf',
  filesize: 60_777,
};

const render = (fields: Partial<Omit<Block, 'file'>> & { file?: unknown }) =>
  renderToStaticMarkup(
    <FileBlock
      block={{ blockType: 'file', file: pdf, title: 'Plan guide', ...fields } as Block}
      context={{}}
    />,
  );

describe('FileBlock', () => {
  it('shows a card with Preview (new tab) and a blue Download by default; the file stays hidden', () => {
    for (const html of [render({ description: 'Costs and dates.' }), render({ display: 'card' })]) {
      expect(html).toContain('Plan guide');
      expect(html).toContain('PDF · 59 KB');
      expect(html).toMatch(
        /href="\/files\/91\/view" target="_blank" rel="noopener"[^>]*>.*Preview/,
      );
      expect(html).toMatch(
        /href="\/files\/91\/Plan%20Guide%202026\.pdf\?download=1" download="Plan Guide 2026\.pdf" class="[^"]*bg-primary-500[^"]*">.*Download/,
      );
      // No viewer, no PDF loaded with the page.
      expect(html).not.toContain('role="toolbar"');
      expect(html).not.toContain('<iframe');
    }
    expect(render({ description: 'Costs and dates.' })).toContain('Costs and dates.');
  });

  it('shows the file in the page only when set to, with the viewer and Download', () => {
    const html = render({ display: 'preview' });
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="Next page"');
    expect(html).toContain('Loading preview…');
    expect(html).toMatch(
      /href="\/files\/91\/Plan%20Guide%202026\.pdf\?download=1"[^>]*class="[^"]*bg-primary-500/,
    );
    expect(html).toContain('href="/files/91/Plan%20Guide%202026.pdf" target="_blank"');
  });

  it('sizes the frame in the page: Auto by default, Short and Tall fixed', () => {
    const inPage = (previewHeight?: 'auto' | 'short' | 'tall') =>
      render({ display: 'preview', previewHeight });
    expect(inPage()).toContain('aspect-ratio:8.5 / 11');
    expect(inPage('auto')).toContain('aspect-ratio:8.5 / 11');
    expect(inPage('short')).toContain('height:560px');
    expect(inPage('tall')).toContain('height:880px');
  });

  it('asks the editor for a file when a draft has none', () => {
    expect(render({ file: null })).toContain('File: choose a PDF in the editor.');
  });
});

describe('fileDetails', () => {
  it('lists the type, size and pages', () => {
    expect(fileDetails('59 KB')).toBe('PDF · 59 KB');
    expect(fileDetails('59 KB', 1)).toBe('PDF · 59 KB · 1 page');
    expect(fileDetails('', 12)).toBe('PDF · 12 pages');
  });
});

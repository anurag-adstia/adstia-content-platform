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
  it('shows the viewer with its controls, the header and a blue Download', () => {
    const html = render({ description: 'Costs and dates.' });
    expect(html).toContain('Plan guide');
    expect(html).toContain('Costs and dates.');
    expect(html).toContain('PDF · 59 KB');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="Next page"');
    expect(html).toContain('Loading preview…');
    expect(html).toMatch(/href="\/files\/91\/Plan%20Guide%202026\.pdf\?download=1"[^>]*class="[^"]*bg-primary-500/);
    expect(html).toContain('href="/files/91/Plan%20Guide%202026.pdf" target="_blank"');
    // Nothing of the old studio note or the browser's own viewer.
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('The file shows here on the published page');
  });

  it('sizes the frame: Auto by default, Short and Tall fixed', () => {
    expect(render({})).toContain('aspect-ratio:8.5 / 11');
    expect(render({ previewHeight: 'auto' })).toContain('aspect-ratio:8.5 / 11');
    expect(render({ previewHeight: 'short' })).toContain('height:560px');
    expect(render({ previewHeight: 'tall' })).toContain('height:880px');
  });

  it('shows a card with Open and Download, without the viewer', () => {
    const html = render({ display: 'card' });
    expect(html).not.toContain('role="toolbar"');
    expect(html).toContain('>Open<');
    expect(html).toMatch(/download="Plan Guide 2026\.pdf" class="[^"]*bg-primary-500/);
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

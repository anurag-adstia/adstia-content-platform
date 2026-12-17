import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FileBlock } from '@/components/blocks/file';
import { fileDetails } from '@/components/blocks/fileParts';
import type { BlockProps } from '@/components/blocks/types';

/** The File block as the server sends it: a card, never the PDF itself. */

/** In a studio preview the page sets the block paths; outside one they are null. */
const studio = vi.hoisted(() => ({ paths: null as WeakMap<object, string> | null }));
vi.mock('@/lib/studio/store', () => ({ studioRequest: () => studio }));
afterEach(() => {
  studio.paths = null;
});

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
  it('shows a card with Preview (new tab) and a black Download; the file stays hidden', () => {
    const html = render({ description: 'Costs and dates.' });
    expect(html).toContain('Plan guide');
    expect(html).toContain('Costs and dates.');
    expect(html).toContain('PDF · 59 KB');
    expect(html).toMatch(/href="\/files\/91\/view" target="_blank" rel="noopener"[^>]*>.*Preview/);
    expect(html).toMatch(
      /href="\/files\/91\/Plan%20Guide%202026\.pdf\?download=1" download="Plan Guide 2026\.pdf" class="[^"]*bg-neutral-900[^"]*">.*Download/,
    );
    // No viewer, no PDF loaded with the page.
    expect(html).not.toContain('role="toolbar"');
    expect(html).not.toContain('<canvas');
    expect(html).not.toContain('<iframe');
  });

  it('shows the card for blocks saved with the old "show in the page" setting too', () => {
    const html = render({ display: 'preview', previewHeight: 'tall' } as Partial<Block>);
    expect(html).toContain('href="/files/91/view"');
    expect(html).not.toContain('role="toolbar"');
  });

  it("shows the file's name when the block has no title", () => {
    expect(render({ title: '' })).toContain('>Plan Guide 2026.pdf</span>');
  });

  it('asks the editor for a file in the preview when the block has none', () => {
    studio.paths = new WeakMap();
    expect(render({ file: null })).toContain('File: choose a PDF in the editor.');
    // A file deleted from Assets leaves only its id behind.
    expect(render({ file: 91 })).toContain('File: choose a PDF in the editor.');
  });

  it('shows readers nothing when the file is gone', () => {
    expect(render({ file: null })).toBe('');
    expect(render({ file: 91 })).toBe('');
  });
});

describe('fileDetails', () => {
  it('lists the type, size and pages', () => {
    expect(fileDetails('59 KB')).toBe('PDF · 59 KB');
    expect(fileDetails('59 KB', 1)).toBe('PDF · 59 KB · 1 page');
    expect(fileDetails('', 12)).toBe('PDF · 12 pages');
  });
});

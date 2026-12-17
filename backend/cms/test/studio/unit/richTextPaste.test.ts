import { describe, expect, it } from 'vitest';

import { pastedHref } from '@/studio/lib/richtext/nodes';
import { headlessEditor } from '@/studio/lib/richtext/serialize';
import { getIn } from '@/studio/lib/values';

describe('links pasted from other apps', () => {
  it('keep safe addresses, and unwrap Google Docs redirects', () => {
    expect(pastedHref('https://example.com/a')).toBe('https://example.com/a');
    expect(pastedHref(' /car-insurance ')).toBe('/car-insurance');
    expect(pastedHref('#faq')).toBe('#faq');
    expect(pastedHref('mailto:hi@example.com')).toBe('mailto:hi@example.com');
    expect(pastedHref('https://www.google.com/url?q=https://example.com/b&sa=D&source=docs')).toBe(
      'https://example.com/b',
    );
  });

  it('drop addresses a link may not have', () => {
    expect(pastedHref('javascript:alert(1)')).toBeNull();
    expect(pastedHref('data:text/html,hi')).toBeNull();
    expect(pastedHref('https://www.google.com/url?q=javascript:alert(1)')).toBeNull();
    expect(pastedHref(null)).toBeNull();
    expect(pastedHref('')).toBeNull();
    expect(pastedHref('//evil.example/x')).toBeNull();
  });

  it('turn a script address in saved or copied JSON into "#"', () => {
    const editor = headlessEditor();
    const link = (url: string) => ({
      type: 'link',
      version: 3,
      fields: { linkType: 'custom', url },
      children: [
        { type: 'text', text: 'x', version: 1, format: 0, mode: 'normal', style: '', detail: 0 },
      ],
      direction: null,
      format: '',
      indent: 0,
    });
    const state = {
      root: {
        type: 'root',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        children: [
          {
            type: 'paragraph',
            version: 1,
            direction: null,
            format: '',
            indent: 0,
            textFormat: 0,
            textStyle: '',
            children: [link('javascript:alert(1)'), link('/quote?src=fb.ads')],
          },
        ],
      },
    };
    editor.setEditorState(editor.parseEditorState(JSON.stringify(state)));
    const urls = (
      getIn(editor.getEditorState().toJSON(), 'root.children.0.children') as {
        fields: { url: string };
      }[]
    ).map((node) => node.fields.url);
    expect(urls).toEqual(['#', '/quote?src=fb.ads']);
  });
});

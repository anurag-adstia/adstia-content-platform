import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

// @ts-expect-error -- a plain JS PostCSS plugin, loaded by Next from postcss.config.mjs
import studioScope from '../postcss-studio-scope.js';

const run = (css: string, from = '/repo/backend/cms/src/studio/components/studio.css') =>
  postcss([studioScope()]).process(css, { from }).css;

describe('postcss-studio-scope', () => {
  it('declares theme variables on .studio instead of the page root', () => {
    expect(run('@layer theme { :root, :host { --color-blue-500: blue; } }')).toBe(
      '@layer theme { .studio { --color-blue-500: blue; } }',
    );
  });

  it('scopes the reset to the studio, its root standing in for html', () => {
    const css = run('@layer base { html, :host { line-height: 1.5 } * { margin: 0 } }');
    expect(css).toContain('@scope (.studio)');
    expect(css).toContain(':scope');
    expect(css).not.toMatch(/\bhtml\b/);
    expect(css).toContain('* { margin: 0 }');
  });

  it('turns rem into px at 16px per rem, in values and media queries', () => {
    expect(
      run(
        '.a { padding: 1.5rem .25rem; width: calc(var(--s) * 4) } @media (width >= 40rem) { .b { margin: -0.5rem } }',
      ),
    ).toBe(
      '.a { padding: 24px 4px; width: calc(var(--s) * 4) } @media (width >= 640px) { .b { margin: -8px } }',
    );
  });

  it('leaves every other stylesheet alone', () => {
    const css = '@layer theme { :root { --x: 1rem } } @layer base { html { margin: 0 } }';
    expect(run(css, '/repo/backend/cms/src/app/(payload)/custom.scss')).toBe(css);
  });
});

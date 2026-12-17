import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';

import {
  applyRewrites,
  canonicalJson,
  comparePages,
  normalizeTree,
  pageFacts,
  redirectRewrites,
  resolveStreaming,
  stripUniqueSuffix,
} from '../../scripts/parity';

const ORIGINS = ['https://affordableplans.net'];
const tree = (html: string) => {
  const lines = normalizeTree(parse(`<main>${html}</main>`).querySelector('main')!, ORIGINS);
  expect(lines.length).toBeGreaterThan(0);
  return lines;
};
const facts = (html: string) => ({ status: 200, location: null, ...pageFacts(html, ORIGINS) });

describe('resolveStreaming', () => {
  it('puts a streamed Suspense segment in place of its fallback', () => {
    const html =
      '<main><!--$?--><template id="B:0"></template><div class="skeleton"></div><!--/$--></main>' +
      '<div hidden id="S:0"><p>card</p></div><script>$RC("B:0","S:0")</script>';
    const root = parse(resolveStreaming(html));
    expect(root.querySelector('main')?.innerHTML).toBe('<p>card</p>');
    expect(root.querySelector('div[hidden]')).toBeNull();
  });

  it('fills placeholders inside a streamed segment ($RS)', () => {
    const html =
      '<main><!--$?--><template id="B:0"></template>…<!--/$--></main>' +
      '<div hidden id="S:0"><section><template id="P:1"></template></section></div>' +
      '<div hidden id="S:1"><p>inner</p></div>' +
      '<script>$RC("B:0","S:0");$RS("S:1","P:1")</script>';
    expect(parse(resolveStreaming(html)).querySelector('main')?.innerHTML).toBe(
      '<section><p>inner</p></section>',
    );
  });

  it('skips nested boundaries inside a fallback', () => {
    const html =
      '<main><!--$?--><template id="B:0"></template><!--$--><i>a</i><!--/$--><!--/$-->after</main>' +
      '<div hidden id="S:0"><b>done</b></div><script>$RC("B:0","S:0")</script>';
    expect(parse(resolveStreaming(html)).querySelector('main')?.innerHTML).toBe('<b>done</b>after');
  });

  it('leaves a page that does not stream alone', () => {
    expect(resolveStreaming('<main><p>x</p></main>')).toBe('<main><p>x</p></main>');
  });
});

describe('normalizeTree', () => {
  it('reads adjacent links to the same place as one link', () => {
    expect(tree('<p><a href="/x">one </a><a href="/x"><b>two</b></a></p>')).toEqual(
      tree('<p><a href="/x">one <b>two</b></a></p>'),
    );
  });

  it('keeps adjacent links to different places apart', () => {
    expect(tree('<p><a href="/x">one</a><a href="/y">two</a></p>')).not.toEqual(
      tree('<p><a href="/x">one two</a></p>'),
    );
  });

  it('treats a formatting tag around only a line break as the break', () => {
    expect(tree('<p>a<i><br></i>b</p>')).toEqual(tree('<p>a<br>b</p>'));
  });

  it('unwraps emoji spans', () => {
    expect(tree('<p><span data-type="emoji" data-name="star">⭐</span></p>')).toEqual(
      tree('<p>⭐</p>'),
    );
  });
});

describe('stripUniqueSuffix', () => {
  it('drops the story id the migration adds to a shared block id', () => {
    const uid = 'e940a5a1-22c6-4b0d-852e-056349ee88ce';
    expect(stripUniqueSuffix(`#reviews-${uid}-180728457544700`)).toBe(`#reviews-${uid}`);
    expect(stripUniqueSuffix(`reviews-${uid}-180728457544700-2`)).toBe(`reviews-${uid}`);
    expect(stripUniqueSuffix(`reviews-${uid}`)).toBe(`reviews-${uid}`);
  });
});

describe('canonicalJson', () => {
  it('reads a Storyblok date-time and ISO as the same instant', () => {
    expect(canonicalJson({ d: '2026-02-10 00:00' }, ORIGINS)).toEqual(
      canonicalJson({ d: '2026-02-10T00:00:00.000Z' }, ORIGINS),
    );
  });

  it('keeps plain text alone', () => {
    expect(canonicalJson({ name: '2026 plans' }, ORIGINS)).toEqual({ name: '2026 plans' });
  });
});

describe('rewrites', () => {
  it('reads a link to a redirected URL as a link to its target, and reports why', () => {
    const old = facts(
      '<main><a href="https://affordableplans.net/compare-home-insurance-quotes">x</a></main>',
    );
    const now = facts(
      '<main><a href="/homeowners-insurance/compare-home-insurance-quotes">x</a></main>',
    );
    const rules = redirectRewrites([
      {
        from: '/compare-home-insurance-quotes',
        to: '/homeowners-insurance/compare-home-insurance-quotes',
      },
    ]);
    expect(applyRewrites(old, '/any', rules)).toHaveLength(1);
    expect(comparePages(old, now)).toEqual([]);
  });

  it('does not touch a longer path that starts the same way', () => {
    const old = facts('<main><a href="/home-insurance">x</a></main>');
    expect(applyRewrites(old, '/any', redirectRewrites([{ from: '/home', to: '/' }]))).toEqual([]);
  });

  it('applies a page-scoped rule only on that page', () => {
    const rule = { path: /^\/a$/, from: /x/g, to: 'y', reason: 'r' };
    expect(applyRewrites(facts('<main>x</main>'), '/b', [rule])).toEqual([]);
    expect(applyRewrites(facts('<main>x</main>'), '/a', [rule])).toEqual(['r']);
  });

  it('still reports a difference the rewrites do not explain', () => {
    const old = facts('<main><p>old text</p></main>');
    applyRewrites(old, '/any', redirectRewrites([{ from: '/home', to: '/' }]));
    expect(comparePages(old, facts('<main><p>new text</p></main>'))).not.toEqual([]);
  });

  it('treats 301 and 308 as the same permanent redirect', () => {
    const a = { ...facts(''), status: 308, location: '/x' };
    const b = { ...facts(''), status: 301, location: '/x' };
    expect(comparePages(a, b)).toEqual([]);
  });
});

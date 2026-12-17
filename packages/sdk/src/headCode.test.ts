import { describe, expect, it } from 'vitest';

import { parseHeadCode, validateHeadCode } from './headCode.js';

describe('parseHeadCode', () => {
  it('keeps head elements with their attributes and content', () => {
    const { elements, refused } = parseHeadCode(
      '<!-- widget -->\n<meta name="facebook-domain-verification" content="abc">\n' +
        '<script async src="https://w.example/x.js"></script>\n' +
        '<script>window.a = "<div>";</script>\n' +
        '<LINK rel="preconnect" href="https://w.example" crossorigin>\n' +
        '<style>.x{color:red}</style><noscript><img src="p.gif"></noscript>',
    );
    expect(refused).toEqual([]);
    expect(elements).toEqual([
      {
        tag: 'meta',
        attributes: { name: 'facebook-domain-verification', content: 'abc' },
        content: '',
      },
      { tag: 'script', attributes: { async: '', src: 'https://w.example/x.js' }, content: '' },
      { tag: 'script', attributes: {}, content: 'window.a = "<div>";' },
      {
        tag: 'link',
        attributes: { rel: 'preconnect', href: 'https://w.example', crossorigin: '' },
        content: '',
      },
      { tag: 'style', attributes: {}, content: '.x{color:red}' },
      { tag: 'noscript', attributes: {}, content: '<img src="p.gif">' },
    ]);
  });

  it('lists other tags and loose text', () => {
    expect(
      parseHeadCode('<div>x</div><div></div> hello <meta name="a" content="b">').refused,
    ).toEqual(['<div>', 'text "hello"']);
  });

  it('treats empty code as nothing', () => {
    expect(parseHeadCode(null)).toEqual({ elements: [], refused: [] });
    expect(parseHeadCode('  \n')).toEqual({ elements: [], refused: [] });
  });
});

describe('validateHeadCode', () => {
  it('passes head elements and refuses the rest', () => {
    expect(validateHeadCode(null)).toBe(true);
    expect(validateHeadCode('<script src="a.js"></script>')).toBe(true);
    expect(validateHeadCode('<iframe src="x"></iframe>')).toMatch(/Remove: <iframe>/);
  });
});

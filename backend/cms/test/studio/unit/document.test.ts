// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import {
  faqValue,
  importDocument,
  sectionHeadingCount,
  splitValue,
  withImages,
  WORD_STYLE_MAP,
} from '@/studio/lib/richtext/document';

type Data = Record<string, unknown>;

const childrenOf = (value: Data) => (value.root as { children: Data[] }).children;
const textOf = (node: Data): string =>
  typeof node.text === 'string'
    ? node.text
    : ((node.children as Data[] | undefined) ?? []).map(textOf).join('');
const find = (nodes: Data[], test: (node: Data) => boolean): Data | undefined => {
  for (const node of nodes) {
    if (test(node)) return node;
    const inner = find((node.children as Data[] | undefined) ?? [], test);
    if (inner) return inner;
  }
  return undefined;
};

/** What Google Docs puts on the clipboard (shortened): one <b> around it all, styled spans. */
const GOOGLE_DOCS = `<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1a2b"><h1 dir="ltr"><span style="font-size:20pt;font-family:Arial;font-weight:400;">PIP Insurance Guide</span></h1><p dir="ltr"><span style="font-size:11pt;font-weight:400;">Intro with </span><a href="https://www.google.com/url?q=https://example.com/pip&amp;sa=D&amp;source=docs" style="text-decoration:none;"><span style="color:#1155cc;text-decoration:underline;">a link</span></a></p><br><h2 dir="ltr"><span style="font-size:16pt;font-weight:400;">What is PIP?</span></h2><p dir="ltr"><span style="font-weight:700;">Bold</span><span style="font-weight:400;"> and normal.</span></p><p dir="ltr"><span><img src="https://lh7-us.googleusercontent.com/docsz/abc" width="300" height="200" alt="A car"></span></p><ul><li dir="ltr"><p dir="ltr"><span>One</span></p></li><li dir="ltr"><p dir="ltr"><span>Two</span></p></li></ul><p dir="ltr"><span></span></p><h2 dir="ltr"><span>Who needs it?</span></h2><div dir="ltr"><table><colgroup><col><col></colgroup><tbody><tr><td><p dir="ltr"><span>State</span></p></td><td><p dir="ltr"><span>Required</span></p></td></tr><tr><td><p dir="ltr"><span>FL</span></p></td><td><p dir="ltr"><span>Yes</span></p></td></tr></tbody></table></div><h3 dir="ltr"><span>Details</span></h3><p dir="ltr"><span>More.</span></p></b>`;

/** What Word puts on the clipboard (shortened): lists as styled paragraphs, local images. */
const WORD = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style>p.MsoNormal{margin:0}</style></head><body lang=EN-US><!--StartFragment--><h1>Heading one A</h1><p class=MsoNormal>Text A</p><p class=MsoListParagraphCxSpFirst style='text-indent:-.25in;mso-list:l0 level1 lfo1'><![if !supportLists]><span style='font-family:Symbol'><span style='mso-list:Ignore'>·<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp; </span></span></span><![endif]>Bullet one</p><p class=MsoListParagraphCxSpLast style='margin-left:1.0in;text-indent:-.25in;mso-list:l0 level2 lfo1'><![if !supportLists]><span style='mso-list:Ignore'>o<span>&nbsp; </span></span><![endif]>Nested</p><p class=MsoListParagraph style='mso-list:l1 level1 lfo2'><![if !supportLists]><span style='mso-list:Ignore'>1.<span>&nbsp;</span></span><![endif]>Numbered</p><p class=MsoNormal><img src="file:///C:/Users/x/image001.png"></p><h1>Heading one B</h1><h2>Sub</h2><p class=MsoNormal>Text B</p><!--EndFragment--></body></html>`;

describe('a pasted Google Doc', () => {
  const result = importDocument({ html: GOOGLE_DOCS });

  it('takes its title out and makes one section per H2, with the intro first', () => {
    expect(result.title).toBe('PIP Insurance Guide');
    expect(result.sections.map((section) => section.heading)).toEqual([
      null,
      'What is PIP?',
      'Who needs it?',
    ]);
  });

  it('keeps links (Google redirect unwrapped), bold, lists and lower headings', () => {
    const [intro, what, who] = result.sections.map((section) => childrenOf(section.content));
    const link = find(intro!, (node) => node.type === 'link');
    expect((link!.fields as Data).url).toBe('https://example.com/pip');
    const bold = find(what!, (node) => node.type === 'text' && node.text === 'Bold');
    const normal = find(what!, (node) => node.type === 'text' && node.text === ' and normal.');
    expect(Number(bold!.format) & 1).toBe(1);
    expect(Number(normal?.format ?? 0) & 1).toBe(0);
    expect(find(what!, (node) => node.type === 'list')).toBeTruthy();
    expect(find(who!, (node) => node.type === 'heading' && node.tag === 'h3')).toBeTruthy();
  });

  it('gives a table without a header its first row as header', () => {
    const [, , who] = result.sections.map((section) => childrenOf(section.content));
    const table = find(who!, (node) => node.type === 'table')!;
    const [first, second] = table.children as Data[];
    expect((first!.children as Data[]).every((cell) => cell.headerState === 1)).toBe(true);
    expect((second!.children as Data[]).every((cell) => !cell.headerState)).toBe(true);
    expect(result.tables).toBe(1);
  });

  it('leaves no blank paragraphs and keeps the image in its section', () => {
    for (const section of result.sections) {
      for (const node of childrenOf(section.content)) {
        if (node.type === 'paragraph') expect(textOf(node).trim()).not.toBe('');
      }
    }
    expect(result.images).toEqual([
      { key: 0, src: 'https://lh7-us.googleusercontent.com/docsz/abc', alt: 'A car', section: 1 },
    ]);
    expect(result.lostImages).toBe(0);
  });

  it('makes uploaded images files in the text, and drops the rest', () => {
    const what = result.sections[1]!.content;
    const placed = childrenOf(withImages(what, new Map([[0, 42]])));
    const upload = placed.find((node) => node.type === 'upload');
    expect(upload).toMatchObject({ relationTo: 'media', value: 42, fields: null, version: 3 });
    expect(typeof upload!.id).toBe('string');
    const dropped = childrenOf(withImages(what, new Map()));
    expect(dropped.some((node) => node.type === 'upload')).toBe(false);
    expect(dropped.some((node) => textOf(node).includes('doc-image'))).toBe(false);
  });
});

describe('a page pasted from Word', () => {
  const result = importDocument({ html: WORD });

  it('treats several H1s as the sections (no title), one level down', () => {
    expect(result.title).toBeNull();
    expect(result.sections.map((section) => section.heading)).toEqual([
      'Heading one A',
      'Heading one B',
    ]);
    const b = childrenOf(result.sections[1]!.content);
    expect(find(b, (node) => node.type === 'heading' && node.tag === 'h3')).toBeTruthy();
  });

  it('makes its list paragraphs real lists: nested bullets, then a numbered list', () => {
    const a = childrenOf(result.sections[0]!.content);
    const lists = a.filter((node) => node.type === 'list');
    expect(lists.map((list) => list.listType)).toEqual(['bullet', 'number']);
    expect(textOf(lists[0]!)).toContain('Bullet one');
    expect(find(lists[0]!.children as Data[], (node) => node.type === 'list')).toBeTruthy();
    expect(textOf(lists[1]!).trim()).toBe('Numbered');
    expect(textOf(lists[0]!)).not.toMatch(/·/);
  });

  it("counts Word's own images it cannot read", () => {
    expect(result.images).toEqual([]);
    expect(result.lostImages).toBe(1);
  });
});

describe('plain text and splitting', () => {
  it('reads plain text as Markdown headings', () => {
    const result = importDocument({ text: 'Intro line\n\n## First\n\nOne\n\n## Second\n\nTwo' });
    expect(result.sections.map((section) => section.heading)).toEqual([null, 'First', 'Second']);
  });

  it('keeps heading levels as written when the H2s are the sections', () => {
    const result = importDocument({
      html: '<h2>First</h2><h5>Five</h5><h6>Six</h6><p>text</p><h2>Second</h2><p>more</p>',
    });
    const first = childrenOf(result.sections[0]!.content);
    expect(first.filter((node) => node.type === 'heading').map((node) => node.tag)).toEqual([
      'h2',
      'h5',
      'h6',
    ]);
  });

  it('an empty paste makes no sections', () => {
    expect(importDocument({ html: '<p> </p><br>' }).sections).toEqual([]);
    expect(importDocument({ text: '   ' }).sections).toEqual([]);
  });

  it('splits a text value at its H2s', () => {
    const heading = (text: string) => ({
      type: 'heading',
      tag: 'h2',
      children: [{ type: 'text', text }],
    });
    const para = (text: string) => ({ type: 'paragraph', children: [{ type: 'text', text }] });
    const value = {
      root: { type: 'root', children: [heading('A'), para('a'), heading('B'), para('b')] },
    };
    expect(sectionHeadingCount(value)).toBe(2);
    const parts = splitValue(value);
    expect(parts).toHaveLength(2);
    expect(childrenOf(parts[1]!).map(textOf)).toEqual(['B', 'b']);
  });
});

describe('a Word file (.docx), read by mammoth as the dialog reads it', () => {
  it('takes its Title, makes each Heading 1 a section, and keeps lists, table, link and image', async () => {
    const { readFile } = await import('node:fs/promises');
    const { default: mammoth } = await import('mammoth');
    const buffer = await readFile(`${import.meta.dirname}/../fixtures/pip-brief.docx`);
    const { value } = await mammoth.convertToHtml({ buffer }, { styleMap: WORD_STYLE_MAP });
    const result = importDocument({ html: value });
    expect(result.title).toBe('Guide to PIP Insurance');
    expect(result.sections.map((section) => section.heading)).toEqual([
      null,
      'What is PIP?',
      'Who needs PIP?',
      'How much does it cost?',
    ]);
    const [intro, what, who, cost] = result.sections.map((section) => childrenOf(section.content));
    expect((find(intro!, (node) => node.type === 'link')!.fields as Data).url).toBe(
      'https://example.com/pip',
    );
    expect(find(what!, (node) => node.type === 'list' && node.listType === 'bullet')).toBeTruthy();
    expect(find(who!, (node) => node.type === 'table')).toBeTruthy();
    expect(find(who!, (node) => node.type === 'heading' && node.tag === 'h3')).toBeTruthy();
    expect(find(cost!, (node) => node.type === 'list' && node.listType === 'number')).toBeTruthy();
    expect(result.images).toHaveLength(1);
    expect(result.images[0]).toMatchObject({ alt: 'A blue car', section: 1 });
    expect(result.images[0]!.src).toMatch(/^data:image\/png;base64,/);
  });
});

describe('an FAQ section (studio-admin.md §31)', () => {
  const faqOfSection = (content: Data) =>
    childrenOf(content).find((node) => node.type === 'block')?.fields as Data | undefined;

  it('makes H3 questions under an FAQ H2 one FAQ block, keeping the heading and intro', () => {
    const result = importDocument({
      html: '<h2>Intro part</h2><p>Hello.</p><h2>Frequently asked questions</h2><p>Quick answers.</p><h3>Is PIP required?</h3><p>In some states.</p><ul><li>FL</li><li>NY</li></ul><h3>How much is it?</h3><p>It varies.</p>',
    });
    expect(result.faqs).toEqual([2]);
    const faq = result.sections[1]!;
    const nodes = childrenOf(faq.content);
    expect(nodes.map((node) => node.type)).toEqual(['heading', 'paragraph', 'block']);
    expect(textOf(nodes[1]!)).toBe('Quick answers.');
    const fields = faqOfSection(faq.content)!;
    expect(fields.blockType).toBe('faq');
    const items = fields.faqItem as Data[];
    expect(items.map((item) => item.question)).toEqual(['Is PIP required?', 'How much is it?']);
    expect(childrenOf(items[0]!.answer as Data).map((node) => node.type)).toEqual([
      'paragraph',
      'list',
    ]);
    // The other section is left as it was.
    expect(faqOfSection(result.sections[0]!.content)).toBeUndefined();
  });

  it('takes bold lines ending in "?" as questions', () => {
    const result = importDocument({
      html: '<h2>FAQs</h2><p><b>Can I drive?</b></p><p>Yes.</p><p><b>Who pays?</b></p><p>The insurer.</p>',
    });
    expect(result.faqs).toEqual([2]);
    const items = faqOfSection(result.sections[0]!.content)!.faqItem as Data[];
    expect(items.map((item) => item.question)).toEqual(['Can I drive?', 'Who pays?']);
  });

  it('leaves alone what is not an FAQ it can carry over', () => {
    const cases = [
      // One question only.
      '<h2>FAQ</h2><h3>Q1?</h3><p>A1.</p>',
      // Not an FAQ heading.
      '<h2>Details</h2><h3>Q1?</h3><p>A1.</p><h3>Q2?</h3><p>A2.</p>',
      // A table in an answer.
      '<h2>FAQ</h2><h3>Q1?</h3><table><tr><td>a</td></tr></table><h3>Q2?</h3><p>A2.</p>',
      // A question without an answer.
      '<h2>FAQ</h2><h3>Q1?</h3><h3>Q2?</h3><p>A2.</p>',
      // An image in an answer.
      '<h2>FAQ</h2><h3>Q1?</h3><p><img src="https://example.com/a.png"></p><h3>Q2?</h3><p>A2.</p>',
    ];
    for (const html of cases) {
      const result = importDocument({ html });
      expect(result.faqs, html).toEqual([]);
      expect(faqOfSection(result.sections[0]!.content), html).toBeUndefined();
    }
  });

  it('makes typed text an FAQ block (empty lines left out), or returns null', () => {
    const text = (value: string, format = 0) => ({ type: 'text', text: value, format });
    const heading = (tag: string, value: string) => ({
      type: 'heading',
      tag,
      children: [text(value)],
    });
    const para = (...children: Data[]) => ({ type: 'paragraph', children });
    const value = {
      root: {
        type: 'root',
        children: [
          heading('h2', 'Common questions'),
          heading('h3', 'First?'),
          para(text('One.')),
          para(),
          heading('h3', 'Second?'),
          para(text('Two.')),
        ],
      },
    };
    const made = faqValue(value)!;
    expect(made.questions).toBe(2);
    const nodes = childrenOf(made.value);
    expect(nodes.map((node) => node.type)).toEqual(['heading', 'block']);
    const items = (nodes[1]!.fields as Data).faqItem as Data[];
    expect(childrenOf(items[0]!.answer as Data).map(textOf)).toEqual(['One.']);
    expect(
      faqValue({ root: { type: 'root', children: [heading('h2', 'Other'), para(text('x'))] } }),
    ).toBeNull();
    expect(faqValue(null)).toBeNull();
  });
});

/**
 * One example of every rich-text shape in the migrated content (studio.md §8, milestone 5),
 * written as Payload stores it. `CLEAN` comes back from the studio's editor key for key;
 * `MIGRATED` holds the shapes Lexical normalizes (see normalizeRichText).
 */

type Node = Record<string, unknown>;

export const text = (value: string, format = 0, style = ''): Node => ({
  mode: 'normal',
  text: value,
  type: 'text',
  style,
  detail: 0,
  format,
  version: 1,
});

const element = (type: string, children: Node[], extra: Node = {}): Node => ({
  type,
  format: '',
  indent: 0,
  version: 1,
  children,
  direction: 'ltr',
  ...extra,
});

export const paragraph = (...children: Node[]) =>
  element('paragraph', children, { textStyle: '', textFormat: 0 });
export const heading = (tag: string, ...children: Node[]) => element('heading', children, { tag });
export const listItem = (value: number, ...children: Node[]) =>
  element('listitem', children, { value });
export const list = (listType: 'bullet' | 'number', ...items: Node[]) =>
  element('list', items, { tag: listType === 'bullet' ? 'ul' : 'ol', start: 1, listType });

export const root = (...children: Node[]) => ({
  root: { type: 'root', format: '', indent: 0, version: 1, children, direction: 'ltr' },
});

export const internalLink = (page: number, ...children: Node[]) => ({
  type: 'link',
  fields: { doc: { value: page, relationTo: 'pages' }, newTab: false, linkType: 'internal' },
  format: '',
  indent: 0,
  version: 3,
  children,
  direction: 'ltr',
});

export const customLink = (url: string, newTab: boolean, ...children: Node[]) => ({
  type: 'link',
  fields: { url, newTab, linkType: 'custom' },
  format: '',
  indent: 0,
  version: 3,
  children,
  direction: 'ltr',
});

export const block = (fields: Node): Node => ({ type: 'block', fields, format: '', version: 2 });

export const CLEAN = root(
  heading('h2', text('Car insurance basics')),
  paragraph(
    text('Plain, '),
    text('bold', 1),
    text(' italic ', 2),
    text('both', 3),
    text(' underlined', 8),
    text(' bold underlined', 9),
    text(' brand blue', 1, 'color: #077DFF;'),
  ),
  heading('h3', text('Read '), internalLink(12, text('our guide'))),
  heading('h4', text('Small heading')),
  heading('h5', text('Smallest heading')),
  paragraph(
    text('See '),
    customLink('https://example.com/rates', true, text('the rates')),
    { type: 'linebreak', version: 1 },
    text('Next line'),
  ),
  list(
    'bullet',
    listItem(1, text('One')),
    // Payload writes a nested item's depth as its indent.
    listItem(2, text('Two'), list('bullet', { ...listItem(1, text('Nested')), indent: 1 })),
  ),
  list('number', listItem(1, text('First')), listItem(2, internalLink(3, text('Second')))),
  element('quote', [heading('h2', text('Quick answer')), paragraph(text('It depends.'))]),
  element('quote', [text('A plain quote')]),
  { type: 'horizontalrule', version: 1 },
  block({
    id: 'i-1927c188',
    blockName: null,
    blockType: 'ctaBox',
    heading: 'Compare quotes',
    content: root(paragraph(text('Inside a block'))),
  }),
  { type: 'upload', value: 38, fields: null, format: '', version: 3, relationTo: 'media' },
  element('paragraph', [text('Aligned left')], { format: 'left', textStyle: '', textFormat: 0 }),
);

/** Shapes from the Storyblok migration that Lexical (and Payload's editor) normalize. */
export const MIGRATED = root(
  // Two runs with the same format: merged into one.
  paragraph(text('✅'), text(' ')),
  // A paragraph in a list item, with a nested list: its contents move into the item.
  list(
    'number',
    listItem(
      1,
      paragraph(text('Credit score', 1)),
      list('bullet', listItem(1, text('Prohibited'))),
    ),
  ),
  // Neighbouring one-item lists: one list, items renumbered.
  list('bullet', listItem(1, text('A'))),
  list('bullet', listItem(1, text('B'))),
);

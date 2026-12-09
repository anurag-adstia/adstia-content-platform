import { Fragment, type ReactNode } from 'react';

import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import type { BlockContext, BlockData } from '@/components/blocks/types';
import { linkTargetProps } from '@/lib/content/links';
import { mediaAlt, mediaUrl, asMedia } from '@/lib/content/media';
import { docPath } from '@/lib/content/paths';
import { fluidImage } from '@/utils/responsiveImage';

/**
 * Renders Payload (Lexical) rich text on the server.
 *
 * The HTML matches what the Storyblok renderer (storyblok-rich-text-react-renderer) produced,
 * so existing CSS keeps working: plain p, h1–h6, ul/ol with each li's text in a <p>, blockquote
 * with a <p>, hr, br, img, b/i/s/u/code/sub/sup, and a with href and target. No wrapper element
 * and no classes. Centred, right-aligned and justified text gets a text-align style; left is the
 * default and gets none, so text inside a centred section still follows the section. Empty paragraphs render nothing. Embedded blocks render with BlockRenderer.
 *
 * A server component: rich text was previously rendered on the client too, which caused
 * hydration mismatches (known issue K2).
 */

type LexicalNode = {
  type: string;
  children?: LexicalNode[];
  [key: string]: unknown;
};

type RichTextValue = { root?: { children?: LexicalNode[] } } | null | undefined;

type Props = {
  value: RichTextValue | unknown;
  /** Passed to embedded blocks, as the Storyblok renderer did. */
  context?: BlockContext;
};

export function RichText({ value, context = {} }: Props) {
  const nodes = (value as RichTextValue)?.root?.children;
  if (!nodes?.length) return null;
  return <>{renderNodes(nodes, context)}</>;
}

// Lexical text format bit flags, outermost element first.
const FORMATS: [bit: number, Tag: 'b' | 'i' | 's' | 'u' | 'code' | 'sub' | 'sup' | 'mark'][] = [
  [1, 'b'],
  [2, 'i'],
  [4, 's'],
  [8, 'u'],
  [16, 'code'],
  [32, 'sub'],
  [64, 'sup'],
  [128, 'mark'],
];

const INLINE = new Set(['text', 'link', 'autolink', 'linebreak', 'tab']);

/** Renders nodes; null when nothing renders (so empty paragraphs disappear, as before). */
const renderNodes = (nodes: LexicalNode[] | undefined, ctx: BlockContext): ReactNode[] | null => {
  const out: ReactNode[] = [];
  for (const node of nodes ?? []) {
    const rendered = renderNode(node, ctx);
    if (rendered != null) out.push(<Fragment key={out.length}>{rendered}</Fragment>);
  }
  return out.length ? out : null;
};

/** Text colour from a text node's style ("color: #077DFF;"), or null. */
const textColor = (style: unknown): string | null =>
  typeof style === 'string'
    ? (/(?:^|;)\s*color:\s*([^;]+)/.exec(style)?.[1]?.trim() ?? null)
    : null;

/**
 * Text with its formats, in a coloured span when it has a colour (Storyblok's text colour mark,
 * rendered as <span style="color:…"> around the formatting).
 */
const renderText = (node: LexicalNode): ReactNode => {
  const format = typeof node.format === 'number' ? node.format : 0;
  const text = FORMATS.reduceRight<ReactNode>(
    (children, [bit, Tag]) => (format & bit ? <Tag>{children}</Tag> : children),
    String(node.text ?? ''),
  );
  const color = textColor(node.style);
  return color ? <span style={{ color }}>{text}</span> : text;
};

/** text-align for a paragraph, heading, list item or quote with a non-default alignment. */
const alignStyle = (
  node: LexicalNode,
): { textAlign: 'center' | 'right' | 'justify' } | undefined => {
  switch (node.format) {
    case 'center':
    case 'justify':
      return { textAlign: node.format };
    case 'right':
    case 'end':
      return { textAlign: 'right' };
    default:
      return undefined;
  }
};

/** href of a link node; a page link with a section ends in "#anchor" (studio-admin.md §22). */
const linkHref = (fields: Record<string, unknown> | undefined): string => {
  if (!fields) return '#';
  if (fields.linkType === 'internal') {
    const doc = (fields.doc as { value?: unknown } | undefined)?.value;
    const anchor =
      typeof fields.anchor === 'string' ? fields.anchor.trim().replace(/^#+/, '').trim() : '';
    const path = docPath(doc);
    if (!anchor) return path ?? '#';
    return `${path ?? ''}#${anchor}`;
  }
  return typeof fields.url === 'string' && fields.url ? fields.url : '#';
};

/**
 * Content of a list item or quote: runs of inline nodes are wrapped in <p>, as Storyblok stored
 * them; child paragraphs, headings and lists (items and quotes with several paragraphs, the
 * "Quick Answer" quotes with a heading) render as themselves.
 */
const renderParagraphs = (node: LexicalNode, ctx: BlockContext): ReactNode[] => {
  const parts: ReactNode[] = [];
  let run: LexicalNode[] = [];
  const flush = () => {
    const inline = renderNodes(run, ctx);
    if (inline) parts.push(<p key={parts.length}>{inline}</p>);
    run = [];
  };
  for (const child of node.children ?? []) {
    if (INLINE.has(child.type)) {
      run.push(child);
    } else {
      flush();
      parts.push(<Fragment key={parts.length}>{renderNode(child, ctx)}</Fragment>);
    }
  }
  flush();
  return parts;
};

const renderListItem = (node: LexicalNode, ctx: BlockContext): ReactNode => {
  const parts = renderParagraphs(node, ctx);
  return <li style={alignStyle(node)}>{parts.length ? parts : null}</li>;
};

function renderNode(node: LexicalNode, ctx: BlockContext): ReactNode {
  switch (node.type) {
    case 'text':
      return renderText(node);
    case 'linebreak':
      return <br />;
    case 'tab':
      return '\t';
    case 'link':
    case 'autolink': {
      const fields = node.fields as Record<string, unknown> | undefined;
      return (
        <a href={linkHref(fields)} {...linkTargetProps(Boolean(fields?.newTab))}>
          {renderNodes(node.children, ctx)}
        </a>
      );
    }
    case 'paragraph': {
      const children = renderNodes(node.children, ctx);
      return children ? <p style={alignStyle(node)}>{children}</p> : null;
    }
    case 'heading': {
      const children = renderNodes(node.children, ctx);
      const tag = typeof node.tag === 'string' && /^h[1-6]$/.test(node.tag) ? node.tag : 'h2';
      const Heading = tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
      // Empty headings render too, as the Storyblok renderer did (they keep their margins).
      return <Heading style={alignStyle(node)}>{children}</Heading>;
    }
    case 'list': {
      const List = node.listType === 'number' ? 'ol' : 'ul';
      return <List>{renderNodes(node.children, ctx)}</List>;
    }
    case 'listitem':
      return renderListItem(node, ctx);
    case 'quote': {
      const parts = renderParagraphs(node, ctx);
      return parts.length ? <blockquote style={alignStyle(node)}>{parts}</blockquote> : null;
    }
    case 'horizontalrule':
      return <hr />;
    case 'upload': {
      const media = asMedia(node.value);
      if (!media?.url) return null;
      // Images sat inside paragraphs in Storyblok, so the renderer output <p><img></p>; Lexical
      // keeps uploads at the top level, and the <p> is added back here.
      return (
        <p>
          {/* eslint-disable-next-line @next/next/no-img-element -- same plain <img> the Storyblok renderer output */}
          <img
            {...fluidImage(mediaUrl(media), '(min-width: 1024px) 800px, 100vw')}
            alt={mediaAlt(media)}
            title={media.title ?? undefined}
          />
        </p>
      );
    }
    case 'block': {
      const fields = node.fields as BlockData | undefined;
      return fields?.blockType ? <BlockRenderer block={fields} context={ctx} /> : null;
    }
    default:
      // Unknown container nodes: render their content rather than lose it.
      return renderNodes(node.children, ctx);
  }
}

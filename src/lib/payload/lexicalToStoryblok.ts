/* eslint-disable @typescript-eslint/no-explicit-any -- walks untyped CMS JSON (Payload docs, Lexical, Storyblok) */
/**
 * Converts Payload Lexical rich text into Storyblok's richtext JSON, so the existing
 * frontend (storyblok-rich-text-react-renderer + RichTextRenderer) can render it unchanged.
 *
 * Embedded Lexical blocks become Storyblok `blok` nodes; their fields are converted by the
 * caller-provided `convertBlock` (see toStoryblok.ts).
 */

type LexicalNode = {
  type: string;
  children?: LexicalNode[];
  [key: string]: any;
};

export type StoryblokRichText = {
  type: "doc";
  content: StoryblokNode[];
};

type StoryblokMark = { type: string; attrs?: Record<string, unknown> };

type StoryblokNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: StoryblokNode[];
  text?: string;
  marks?: StoryblokMark[];
};

export type ConvertBlock = (fields: Record<string, any>) => Record<string, unknown> | null;

// Lexical text format bitmask -> Storyblok mark names.
const FORMAT_MARKS: [number, string][] = [
  [1, "bold"],
  [2, "italic"],
  [4, "strike"],
  [8, "underline"],
  [16, "code"],
  [32, "subscript"],
  [64, "superscript"],
  [128, "highlight"],
];

const docPath = (doc: any): string | undefined => {
  if (!doc || typeof doc !== "object") return undefined;
  if (typeof doc.fullSlug !== "string") return undefined;
  return doc.fullSlug === "home" ? "/" : `/${doc.fullSlug}`;
};

const linkMark = (fields: Record<string, any> = {}): StoryblokMark => {
  const target = fields.newTab ? "_blank" : null;
  if (fields.linkType === "internal") {
    const doc = fields.doc?.value;
    return {
      type: "link",
      attrs: {
        href: docPath(doc) ?? "#",
        linktype: "story",
        uuid: doc?.storyblokUuid ?? null,
        target,
        anchor: null,
      },
    };
  }
  return {
    type: "link",
    attrs: { href: fields.url ?? "#", linktype: "url", target, anchor: null },
  };
};

const align = (node: LexicalNode) =>
  node.format && typeof node.format === "string" ? { textAlign: node.format } : {};

const inline = (children: LexicalNode[] = [], marks: StoryblokMark[] = []): StoryblokNode[] =>
  children.flatMap((node): StoryblokNode[] => {
    switch (node.type) {
      case "text": {
        // Text colour (style "color: …;") is Storyblok's textStyle mark, inside links and
        // outside bold/italic, as Storyblok ordered them.
        const color =
          typeof node.style === "string"
            ? /(?:^|;)\s*color:\s*([^;]+)/.exec(node.style)?.[1].trim()
            : undefined;
        const textMarks = [
          ...marks,
          ...(color ? [{ type: "textStyle", attrs: { color } }] : []),
          ...FORMAT_MARKS.filter(([bit]) => (node.format ?? 0) & bit).map(([, type]) => ({ type })),
        ];
        return [
          {
            type: "text",
            text: node.text ?? "",
            ...(textMarks.length ? { marks: textMarks } : {}),
          },
        ];
      }
      case "linebreak":
        return [{ type: "hard_break" }];
      case "tab":
        return [{ type: "text", text: "\t", ...(marks.length ? { marks } : {}) }];
      case "link":
      case "autolink":
        return inline(node.children, [...marks, linkMark(node.fields)]);
      default:
        return inline(node.children, marks);
    }
  });

const withContent = (node: StoryblokNode, content: StoryblokNode[]): StoryblokNode =>
  content.length ? { ...node, content } : node;

const INLINE_TYPES = new Set(["text", "linebreak", "tab", "link", "autolink"]);

const listItem = (node: LexicalNode, convertBlock: ConvertBlock): StoryblokNode => {
  // Storyblok list items hold block nodes: wrap runs of inline nodes in a paragraph.
  const content: StoryblokNode[] = [];
  let run: LexicalNode[] = [];
  const flush = () => {
    if (run.length) content.push(withContent({ type: "paragraph" }, inline(run)));
    run = [];
  };
  for (const child of node.children ?? []) {
    if (INLINE_TYPES.has(child.type)) {
      run.push(child);
    } else {
      flush();
      content.push(...convertNode(child, convertBlock));
    }
  }
  flush();
  return { type: "list_item", content: content.length ? content : [{ type: "paragraph" }] };
};

const convertNode = (node: LexicalNode, convertBlock: ConvertBlock): StoryblokNode[] => {
  switch (node.type) {
    case "paragraph":
      return [withContent({ type: "paragraph", attrs: align(node) }, inline(node.children))];
    case "heading":
      return [
        withContent(
          {
            type: "heading",
            attrs: { level: Number(String(node.tag).slice(1)) || 2, ...align(node) },
          },
          inline(node.children)
        ),
      ];
    case "list":
      return [
        {
          type: node.listType === "number" ? "ordered_list" : "bullet_list",
          attrs: node.listType === "number" ? { order: node.start ?? 1 } : {},
          content: (node.children ?? []).map((child) => listItem(child, convertBlock)),
        },
      ];
    case "listitem":
      return [listItem(node, convertBlock)];
    case "quote":
      return [
        {
          type: "blockquote",
          content: [withContent({ type: "paragraph" }, inline(node.children))],
        },
      ];
    case "horizontalrule":
      return [{ type: "horizontal_rule" }];
    case "upload": {
      const media = typeof node.value === "object" ? node.value : null;
      if (!media?.url) return [];
      return [
        {
          type: "image",
          attrs: { src: media.url, alt: media.alt ?? "", title: media.title ?? "" },
        },
      ];
    }
    case "block": {
      const blok = convertBlock(node.fields ?? {});
      if (!blok) return [];
      return [{ type: "blok", attrs: { id: node.fields?.id ?? null, body: [blok] } }];
    }
    default:
      if (INLINE_TYPES.has(node.type)) {
        return [withContent({ type: "paragraph" }, inline([node]))];
      }
      return (node.children ?? []).flatMap((child) => convertNode(child, convertBlock));
  }
};

export const lexicalToStoryblok = (
  value: unknown,
  convertBlock: ConvertBlock
): StoryblokRichText => {
  const root = (value as { root?: LexicalNode } | null)?.root;
  if (!root) return { type: "doc", content: [] };
  return {
    type: "doc",
    content: (root.children ?? []).flatMap((node) => convertNode(node, convertBlock)),
  };
};

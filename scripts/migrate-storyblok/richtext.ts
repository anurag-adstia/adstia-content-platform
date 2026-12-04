/* eslint-disable @typescript-eslint/no-explicit-any -- walks untyped Storyblok rich text */
/**
 * Storyblok rich text → Payload Lexical JSON. The mirror image of
 * src/lib/payload/lexicalToStoryblok.ts, written so the native RichText renderer outputs the
 * same HTML the Storyblok renderer did.
 *
 * - `blok` nodes become Lexical `block` nodes (fields converted by the caller).
 * - Marks become Lexical text format bits; links become link nodes around their text.
 * - Text colour (`textStyle`) becomes the text node's style ("color: #077DFF;"). Empty and
 *   "inherit" colours change nothing on screen and are dropped.
 * - Images become upload nodes (Lexical keeps them at the top level, outside paragraphs).
 */
import type { DocRef, StoryblokAsset } from "./types";

type SbNode = {
  type: string;
  attrs?: Record<string, any>;
  content?: SbNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, any> }[];
};

type LexicalNode = Record<string, any> & { type: string };

/**
 * Whether a Storyblok link target opens a new tab: "_blank", but also a named window such as
 * "_new" (browsers open those in a new tab). Empty, "_self", "_parent" and "_top" stay in it.
 */
export const opensNewTab = (target: unknown): boolean =>
  typeof target === "string" && !["", "_self", "_parent", "_top"].includes(target.trim());

export type RichTextOptions = {
  /** Converts an embedded blok into Payload block fields, or null to drop it. */
  convertBlok: (blok: any, index: number) => Record<string, unknown> | null;
  resolveStory: (uuid: string) => DocRef | undefined;
  resolvePath: (path: string) => DocRef | undefined;
  resolveMedia: (asset: StoryblokAsset) => number | string | undefined;
  warn: (message: string) => void;
};

const FORMAT_BITS: Record<string, number> = {
  bold: 1,
  italic: 2,
  strike: 4,
  underline: 8,
  code: 16,
  subscript: 32,
  superscript: 64,
  highlight: 128,
};

const element = (type: string, children: LexicalNode[], extra: Record<string, unknown> = {}) => ({
  type,
  children,
  direction: "ltr",
  format: "",
  indent: 0,
  version: 1,
  ...extra,
});

const textNode = (text: string, format = 0, style = "") => ({
  type: "text",
  text,
  format,
  style,
  detail: 0,
  mode: "normal",
  version: 1,
});

const linebreak = () => ({ type: "linebreak", version: 1 });

export function storyblokToLexical(doc: { content?: SbNode[] }, options: RichTextOptions) {
  const { warn } = options;
  const warned = new Set<string>();
  const warnOnce = (message: string) => {
    if (!warned.has(message)) warn(message);
    warned.add(message);
  };
  let blokIndex = 0;

  /** Link fields for a Storyblok link mark. */
  const linkFields = (attrs: Record<string, any> = {}) => {
    const newTab = opensNewTab(attrs.target);
    const href = String(attrs.href ?? "");
    const anchor = attrs.anchor ? `#${attrs.anchor}` : "";
    if (attrs.linktype === "story" && attrs.uuid && !anchor) {
      const ref =
        options.resolveStory(attrs.uuid) ?? (href ? options.resolvePath(href) : undefined);
      if (ref) {
        if (!options.resolveStory(attrs.uuid))
          warnOnce(`link ID not found; linked by its path (${href})`);
        return { linkType: "internal", newTab, doc: { relationTo: ref.collection, value: ref.id } };
      }
      warnOnce(`link to a story that is not migrated (${href || attrs.uuid}); kept as a URL`);
    }
    if (attrs.linktype === "story" && anchor) {
      warnOnce(`link with an anchor (${href}${anchor}) kept as a URL`);
    }
    if (attrs.linktype === "email") {
      return { linkType: "custom", newTab, url: `mailto:${attrs.email ?? href}` };
    }
    return { linkType: "custom", newTab, url: `${href}${anchor}` };
  };

  /** Inline content: text with marks, grouped into link nodes; hard breaks; emoji. */
  const inline = (nodes: SbNode[] = []): LexicalNode[] => {
    const out: LexicalNode[] = [];
    let link = null as { key: string; node: LexicalNode } | null;
    for (const node of nodes) {
      let lexical: LexicalNode | null = null;
      let linkMark: Record<string, any> | null = null;
      if (node.type === "text") {
        let format = 0;
        let style = "";
        for (const mark of node.marks ?? []) {
          if (mark.type in FORMAT_BITS) format |= FORMAT_BITS[mark.type];
          else if (mark.type === "link") linkMark = mark.attrs ?? {};
          else if (mark.type === "textStyle") {
            const color = String(mark.attrs?.color ?? "").trim();
            if (color && color !== "inherit") style = `color: ${color};`;
          } else warnOnce(`text mark "${mark.type}" is not supported; the text is kept`);
        }
        lexical = textNode(node.text ?? "", format, style);
      } else if (node.type === "hard_break") {
        lexical = linebreak();
      } else if (node.type === "emoji") {
        lexical = textNode(node.attrs?.emoji ?? "");
      } else {
        warnOnce(`inline "${node.type}" is not supported; dropped`);
        continue;
      }
      if (linkMark) {
        const key = JSON.stringify(linkMark);
        if (link?.key !== key) {
          link = {
            key,
            node: { ...element("link", []), version: 3, fields: linkFields(linkMark) },
          };
          out.push(link.node);
        }
        link.node.children.push(lexical);
      } else {
        link = null;
        out.push(lexical);
      }
    }
    return out;
  };

  /** Adds a mark (e.g. bold) to every text node that does not have it yet. */
  const withMark = (content: SbNode[] = [], mark: string): SbNode[] =>
    content.map((child) =>
      child.type === "text" && !child.marks?.some((m) => m.type === mark)
        ? { ...child, marks: [...(child.marks ?? []), { type: mark }] }
        : child
    );

  /** Inline content of several paragraphs, joined by line breaks (quotes, list items). */
  const joinParagraphs = (paragraphs: SbNode[], where: string): LexicalNode[] => {
    if (paragraphs.length > 1)
      warnOnce(`${where} with ${paragraphs.length} paragraphs; joined with line breaks`);
    return paragraphs.flatMap((p, index) => [
      ...(index ? [linebreak()] : []),
      ...inline(p.content),
    ]);
  };

  const image = (attrs: Record<string, any> = {}): LexicalNode[] => {
    const id = options.resolveMedia({
      id: attrs.id,
      filename: attrs.src,
      alt: attrs.alt,
      title: attrs.title,
    });
    if (id === undefined) {
      warnOnce(`image not migrated: ${attrs.src}`);
      return [];
    }
    return [
      { type: "upload", version: 3, format: "", relationTo: "media", value: id, fields: null },
    ];
  };

  /** List items. Empty ones are dropped, as the Storyblok renderer did not show them. */
  const listItems = (list: SbNode): LexicalNode[] =>
    (list.content ?? [])
      .map((item) => {
        const children: LexicalNode[] = [];
        const paragraphs: SbNode[] = [];
        const flush = () => {
          if (paragraphs.length)
            children.push(...joinParagraphs(paragraphs.splice(0), "list item"));
        };
        for (const child of item.content ?? []) {
          if (child.type === "paragraph") {
            if (child.content?.length) paragraphs.push(child);
          } else {
            flush();
            children.push(...block(child));
          }
        }
        flush();
        return children;
      })
      .filter((children) => children.length > 0)
      .map((children, index) => element("listitem", children, { value: index + 1 }));

  /** Block-level node → Lexical nodes. */
  const block = (node: SbNode): LexicalNode[] => {
    const format = node.attrs?.textAlign ? String(node.attrs.textAlign) : "";
    switch (node.type) {
      case "paragraph": {
        // Images sit inside paragraphs in Storyblok; Lexical keeps uploads at the top level.
        const out: LexicalNode[] = [];
        let run: SbNode[] = [];
        const flush = () => {
          if (run.length || !out.length) {
            out.push(element("paragraph", inline(run), { format, textFormat: 0, textStyle: "" }));
          }
          run = [];
        };
        for (const child of node.content ?? []) {
          if (child.type === "image") {
            if (run.length) flush();
            warnOnce("image inside a paragraph moved out of it");
            out.push(...image(child.attrs));
          } else run.push(child);
        }
        if (run.length || !out.length) flush();
        return out;
      }
      case "heading":
        return [
          element("heading", inline(node.content), { tag: `h${node.attrs?.level ?? 2}`, format }),
        ];
      case "bullet_list":
      case "ordered_list": {
        const ordered = node.type === "ordered_list";
        return [
          element("list", listItems(node), {
            listType: ordered ? "number" : "bullet",
            start: ordered ? Number(node.attrs?.order ?? 1) : 1,
            tag: ordered ? "ol" : "ul",
          }),
        ];
      }
      case "blockquote": {
        // Lexical quotes hold text only. A heading inside a quote (the "Quick Answer" boxes)
        // is kept as a bold first line; anything else would be lost, so it is reported.
        const paragraphs = (node.content ?? []).flatMap((child): SbNode[] => {
          if (child.type === "paragraph") return [child];
          if (child.type === "heading") {
            warnOnce("heading inside a quote kept as bold text");
            return [{ ...child, type: "paragraph", content: withMark(child.content, "bold") }];
          }
          warnOnce(`"${child.type}" inside a quote is not supported; dropped`);
          return [];
        });
        return [element("quote", joinParagraphs(paragraphs, "quote"))];
      }
      case "horizontal_rule":
        return [{ type: "horizontalrule", version: 1 }];
      case "image":
        return image(node.attrs);
      case "blok":
        return (node.attrs?.body ?? []).flatMap((blok: any) => {
          const fields = options.convertBlok(blok, blokIndex++);
          if (!fields) return [];
          return [
            {
              type: "block",
              version: 2,
              format: "",
              fields: { blockName: "", ...fields, id: blok._uid ?? fields.id },
            },
          ];
        });
      default:
        warnOnce(`rich-text node "${node.type}" is not supported; its text is kept`);
        return node.content?.length
          ? [element("paragraph", inline(node.content), { textFormat: 0, textStyle: "" })]
          : [];
    }
  };

  const children = (doc.content ?? []).flatMap(block);
  return { root: element("root", children) };
}

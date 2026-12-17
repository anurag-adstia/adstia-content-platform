import { safeHref } from '@adstia/blocks';
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table';
import {
  DecoratorBlockNode,
  type SerializedDecoratorBlockNode,
} from '@lexical/react/LexicalDecoratorBlockNode';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { ListItemNode, ListNode } from '@lexical/list';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $applyNodeReplacement,
  ElementNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type EditorConfig,
  type Klass,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type Spread,
} from 'lexical';
import type { ReactElement } from 'react';

/**
 * The rich-text nodes the studio edits (studio.md §8, milestone 5). Lexical's own nodes where
 * Payload uses them, and the three Payload adds, written to exactly the JSON Payload writes:
 * `link` (with `fields`), `block` (an embedded block: `fields` is its data) and `upload`.
 */

type Data = Record<string, unknown>;

// --- link -----------------------------------------------------------------------------------

export interface LinkFields {
  linkType: 'custom' | 'internal';
  url?: string;
  doc?: { relationTo: string; value: number | string } | null;
  /** A section of the linked page, without "#" (studio-admin.md §22). */
  anchor?: string;
  newTab: boolean;
  [key: string]: unknown;
}

export type SerializedLinkNode = Spread<
  { type: 'link'; fields: LinkFields; id?: string; version: number },
  SerializedElementNode
>;

/**
 * Addresses a link may have: as the link form allows (https, a site path, #, mailto:, tel:).
 * "//host" (another site without a scheme) is not a site path.
 */
export const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;

/**
 * The address of a pasted link: Google Docs sends https://www.google.com/url?q=<address>, which
 * is unwrapped. Null when it is not one a link may have (javascript:, data:…).
 */
export function pastedHref(href: string | null): string | null {
  let address = href?.trim() ?? '';
  try {
    const url = new URL(address);
    if (/(^|\.)google\.[a-z.]+$/i.test(url.hostname) && url.pathname === '/url') {
      address = url.searchParams.get('q') ?? url.searchParams.get('url') ?? address;
    }
  } catch {
    // A relative address ("/car-insurance", "#faq"): kept as it is.
  }
  return address && SAFE_HREF.test(address) ? address : null;
}

/** Payload's link: an inline element whose target is in `fields`. */
export class LinkNode extends ElementNode {
  __fields: LinkFields;
  __id: string | undefined;

  constructor(fields: LinkFields, id?: string, key?: NodeKey) {
    super(key);
    this.__fields = fields;
    this.__id = id;
  }

  static override getType() {
    return 'link';
  }

  static override clone(node: LinkNode) {
    return new LinkNode(node.__fields, node.__id, node.__key);
  }

  /**
   * From saved or copied JSON (Lexical's own clipboard data too): an address that would run
   * script becomes "#" (safeHref), as the server and the website refuse it.
   */
  static override importJSON(json: SerializedLinkNode) {
    const { fields } = json;
    const unsafe = fields?.linkType === 'custom' && Boolean(fields.url) && !safeHref(fields.url);
    return $createLinkNode(unsafe ? { ...fields, url: '#' } : fields, json.id).updateFromJSON(json);
  }

  /** Pasted HTML (Google Docs, Word, web pages): a link with a safe address stays a link. */
  static override importDOM(): DOMConversionMap {
    return {
      a: () => ({
        conversion: (element) => {
          const anchor = element as HTMLAnchorElement;
          const url = pastedHref(anchor.getAttribute('href'));
          return {
            node: url
              ? $createLinkNode({ linkType: 'custom', url, newTab: anchor.target === '_blank' })
              : null,
          };
        },
        priority: 1,
      }),
    };
  }

  /** Copied or exported as HTML: a custom link keeps its address (a page link has none here). */
  override exportDOM(): DOMExportOutput {
    const element = document.createElement('a');
    const { linkType, url, newTab } = this.getFields();
    if (linkType === 'custom' && url && SAFE_HREF.test(url)) element.setAttribute('href', url);
    if (newTab) {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }
    return { element };
  }

  override exportJSON(): SerializedLinkNode {
    const fields = { ...this.getFields() };
    // As Payload: an internal link keeps no URL, a custom one no document.
    if (fields.linkType === 'internal') delete fields.url;
    else delete fields.doc;
    const json: SerializedLinkNode = { ...super.exportJSON(), type: 'link', fields, version: 3 };
    const id = this.getLatest().__id;
    if (id) json.id = id;
    return json;
  }

  override createDOM(config: EditorConfig) {
    const element = document.createElement('a');
    element.className = config.theme.link ?? '';
    this.applyFields(element);
    return element;
  }

  override updateDOM(_previous: LinkNode, element: HTMLElement) {
    this.applyFields(element as HTMLAnchorElement);
    return false;
  }

  private applyFields(element: HTMLAnchorElement) {
    const { linkType, url, newTab } = this.__fields;
    // In the editor a link is never followed; the address is shown for hovering.
    element.title = linkType === 'custom' ? (url ?? '') : 'Link to a page of the site';
    element.dataset.linkType = linkType;
    if (newTab) element.dataset.newTab = 'true';
    else delete element.dataset.newTab;
  }

  getFields(): LinkFields {
    return this.getLatest().__fields;
  }

  setFields(fields: LinkFields) {
    const writable = this.getWritable();
    writable.__fields = fields;
    return writable;
  }

  override isInline() {
    return true;
  }

  override canBeEmpty() {
    return false;
  }

  override canInsertTextBefore() {
    return false;
  }

  override canInsertTextAfter() {
    return false;
  }
}

export const $createLinkNode = (fields: LinkFields, id?: string) =>
  $applyNodeReplacement(new LinkNode(fields, id));

export const $isLinkNode = (node: LexicalNode | null | undefined): node is LinkNode =>
  node instanceof LinkNode;

// --- decorators (block, upload) --------------------------------------------------------------

/**
 * How the editor shows blocks and images in the text. Set by the editor component; the headless
 * editor (tests, round-trip) never renders, so it needs none.
 */
export const decorators: {
  block?: (node: BlockNode) => ReactElement;
  upload?: (node: UploadNode) => ReactElement;
} = {};

// --- block ----------------------------------------------------------------------------------

export type SerializedBlockNode = Spread<
  { type: 'block'; fields: Data; version: number },
  SerializedDecoratorBlockNode
>;

/** An embedded block: a card in the text; its fields are edited in the panel. */
export class BlockNode extends DecoratorBlockNode {
  __fields: Data;

  constructor(fields: Data, format?: SerializedDecoratorBlockNode['format'], key?: NodeKey) {
    super(format, key);
    this.__fields = fields;
  }

  static override getType() {
    return 'block';
  }

  static override clone(node: BlockNode) {
    return new BlockNode(node.__fields, node.__format, node.__key);
  }

  static override importJSON(json: SerializedBlockNode) {
    const node = $createBlockNode(json.fields);
    node.setFormat(json.format);
    return node;
  }

  override exportJSON(): SerializedBlockNode {
    return { ...super.exportJSON(), type: 'block', fields: this.getFields(), version: 2 };
  }

  getFields(): Data {
    return this.getLatest().__fields;
  }

  setFields(fields: Data) {
    const writable = this.getWritable();
    writable.__fields = fields;
    return writable;
  }

  override getTextContent() {
    return '\n';
  }

  override decorate() {
    return decorators.block?.(this) ?? null;
  }
}

export const $createBlockNode = (fields: Data) => $applyNodeReplacement(new BlockNode(fields));

export const $isBlockNode = (node: LexicalNode | null | undefined): node is BlockNode =>
  node instanceof BlockNode;

// --- upload ---------------------------------------------------------------------------------

/** What an upload node carries besides its format: kept as loaded, key for key. */
export interface UploadData {
  relationTo: string;
  value: number | string;
  fields?: Data | null;
  id?: string;
  [key: string]: unknown;
}

export type SerializedUploadNode = SerializedDecoratorBlockNode &
  UploadData & { type: 'upload'; version: number };

/** An image (or file) from the media library, on its own line. */
export class UploadNode extends DecoratorBlockNode {
  __data: UploadData;

  constructor(data: UploadData, format?: SerializedDecoratorBlockNode['format'], key?: NodeKey) {
    super(format, key);
    this.__data = data;
  }

  static override getType() {
    return 'upload';
  }

  static override clone(node: UploadNode) {
    return new UploadNode(node.__data, node.__format, node.__key);
  }

  static override importJSON(json: SerializedUploadNode) {
    const { type: _type, version: _version, format, ...data } = json;
    const node = $createUploadNode(data as UploadData);
    node.setFormat(format);
    return node;
  }

  override exportJSON(): SerializedUploadNode {
    return { ...super.exportJSON(), ...this.getData(), type: 'upload', version: 3 };
  }

  getData(): UploadData {
    return this.getLatest().__data;
  }

  setData(data: UploadData) {
    const writable = this.getWritable();
    writable.__data = data;
    return writable;
  }

  override decorate() {
    return decorators.upload?.(this) ?? null;
  }
}

export const $createUploadNode = (data: UploadData) => $applyNodeReplacement(new UploadNode(data));

export const $isUploadNode = (node: LexicalNode | null | undefined): node is UploadNode =>
  node instanceof UploadNode;

/** Every node the studio's text editor knows; anything else fails to load (never dropped). */
export const NODES: Klass<LexicalNode>[] = [
  HeadingNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  HorizontalRuleNode,
  LinkNode,
  BlockNode,
  UploadNode,
];

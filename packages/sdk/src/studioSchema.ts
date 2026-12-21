/**
 * The form schema the studio builds its editor from (docs/architecture/studio.md §3.2). The CMS
 * builds it from the real Payload config and serves it from GET /api/studio/schema; the studio,
 * inside the CMS, reads it in process. One definition, shared by both.
 */
import type { ShowRule } from '@adstia/blocks';

export type StudioFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'checkbox'
  | 'select'
  | 'radio'
  | 'date'
  | 'upload'
  | 'relationship'
  | 'array'
  | 'blocks'
  | 'group'
  | 'row'
  | 'collapsible'
  | 'tabs'
  | 'richText';

export interface StudioOption {
  label: string;
  value: string;
}

export interface StudioTab {
  name?: string;
  label?: string;
  description?: string;
  showWhen?: ShowRule;
  fields: StudioField[];
}

export interface StudioField {
  type: StudioFieldType;
  /** Absent for layout fields (row, collapsible, tabs) and unnamed groups. */
  name?: string;
  label?: string | false;
  description?: string;
  required?: boolean;
  readOnly?: boolean;
  /** Not shown to editors (system fields such as _status, timestamps). */
  hidden?: boolean;
  /** Shown in the sidebar in Payload's admin; the studio puts these under page settings. */
  position?: 'sidebar';
  width?: string;
  showWhen?: ShowRule;
  defaultValue?: unknown;
  hasMany?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  minRows?: number;
  maxRows?: number;
  options?: StudioOption[];
  relationTo?: string | string[];
  filterOptions?: Record<string, unknown>;
  /** Only documents of the page's own site can be chosen (multi-tenant collections). */
  sameSite?: boolean;
  /** Blocks a blocks field, or a rich-text field, accepts (slugs). */
  blocks?: string[];
  /**
   * Blocks that may be added or pasted, when fewer than `blocks`: a page type's allowed
   * sections. `blocks` then also has the sections already on the page, to select and edit.
   */
  addable?: string[];
  /** A rich-text field that holds exactly one table and nothing else (the Table block's grid). */
  tableOnly?: boolean;
  labels?: { singular?: string; plural?: string };
  pickerAppearance?: string;
  initCollapsed?: boolean;
  /**
   * A select drawn as a row of buttons, the first one clearing it (studio-admin.md §27);
   * a text field holding a colour, drawn as the brand palette's colour picker; a textarea
   * holding code (JSON, HTML), drawn in a fixed-width font without spell checking.
   */
  appearance?: 'buttons' | 'color' | 'code';
  /**
   * Only site admins and super-admins may change it (the field's update access says so); the
   * studio shows it to others read-only.
   */
  adminOnly?: boolean;
  /** Label of the button that clears a button-group select. Default: "Default". */
  emptyLabel?: string;
  /** A collapsible or group gathered into the block's "Layout & style" section (§27). */
  section?: 'layoutStyle';
  /** A field the studio never edits, and why (see SYSTEM_FIELDS). */
  system?: string;
  fields?: StudioField[];
  tabs?: StudioTab[];
}

export interface StudioBlock {
  slug: string;
  labels: { singular: string; plural: string };
  fields: StudioField[];
}

/** A collection that relationship and upload fields point to: what a picker needs. */
export interface StudioCollection {
  slug: string;
  labels: { singular: string; plural: string };
  /** The field that names a document (Payload's useAsTitle), e.g. `name` or `filename`. */
  useAsTitle: string;
  /** Files (media): pickers show thumbnails. */
  upload: boolean;
  /** Documents belong to one site: pickers only list the page's site. */
  siteScoped: boolean;
}

export interface StudioSchema {
  /** Changes whenever the schema does; the studio reloads its forms when it changes. */
  version: string;
  pages: StudioField[];
  /** The author fields (authors are edited in the studio's Content too). */
  authors: StudioField[];
  /** The site settings fields (Settings, in the studio's editor). */
  siteSettings: StudioField[];
  blocks: Record<string, StudioBlock>;
  /** Every collection a relationship or upload field points to. */
  collections: Record<string, StudioCollection>;
}

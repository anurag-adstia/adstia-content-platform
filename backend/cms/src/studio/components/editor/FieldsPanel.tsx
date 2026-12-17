'use client';

import { evaluateShowRule } from '@adstia/blocks';
import type { StudioField } from '@adstia/sdk';
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';

import { rowSummary } from '@/studio/lib/display';
import { inLayoutStyle, layoutStyleSummary, partFields } from '@/studio/lib/layoutStyle';
import { cannotAdd } from '@/studio/lib/lists';
import { blockLabel, fieldLabel, findField, type Target } from '@/studio/lib/selection';

import { ValueField } from './fields';
import {
  AddButton,
  DragHandle,
  DropLine,
  InsertGap,
  onRowKeyDown,
  RowMenu,
  useRowDrag,
} from './lists/rows';
import { fieldId, Panel, REVEAL_FIELD, useFieldError, usePanel, type PanelContext } from './panel';
import { RichTextField } from './richtext/RichTextField';

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const join = (base: string, name: string) => (base ? `${base}.${name}` : name);

/** "a.b.3" → "a.b" (the data level a whole-list target lives at). */
const parentOf = (path: string) => path.split('.').slice(0, -1).join('.');

/**
 * The fields of what is selected: the page's own fields when nothing is selected, else the
 * selected block or field area. Value fields are edited here (milestone 3). Lists of blocks and
 * array rows have their rows' controls (add, move, duplicate, delete: milestone 4); rows and
 * blocks inside rich text open when clicked, and are selected in the preview too.
 */
export function FieldsPanel({
  context,
  target,
  part = 'content',
}: {
  context: PanelContext;
  target: Target;
  /**
   * At page level: the content fields (Edit) or the page settings Payload keeps in its sidebar
   * (Config, studio-admin.md §13).
   */
  part?: 'content' | 'settings';
}) {
  let body: ReactNode;
  if (target.kind === 'page') {
    const fields = target.fields.filter(
      (field) => (field.position === 'sidebar') === (part === 'settings'),
    );
    body = <FieldList fields={fields} data={target.data} base="" />;
  } else if (
    target.kind === 'field' &&
    target.fields.length === 1 &&
    target.fields[0] === target.field
  ) {
    // A whole list (array or blocks field): its rows.
    body = <FieldList fields={target.fields} data={target.data} base={parentOf(target.path)} />;
  } else {
    body = <FieldList fields={target.fields} data={target.data} base={target.path} />;
  }
  return <Panel.Provider value={context}>{body}</Panel.Provider>;
}

function FieldList({ fields, data, base }: { fields: StudioField[]; data: Data; base: string }) {
  const layoutStyle = fields.filter(inLayoutStyle);
  return (
    <div className="space-y-4">
      {fields.map((field, index) =>
        inLayoutStyle(field) ? null : (
          <FieldView
            key={field.name ?? `${field.type}-${index}`}
            field={field}
            data={data}
            base={base}
          />
        ),
      )}
      {layoutStyle.length > 0 && <LayoutStyleSection parts={layoutStyle} data={data} base={base} />}
    </div>
  );
}

/**
 * The block's Layout (§25) and Style (§26) fields in one closed section at the end, its header
 * saying what is set (studio-admin.md §27).
 */
function LayoutStyleSection({
  parts,
  data,
  base,
}: {
  parts: StudioField[];
  data: Data;
  base: string;
}) {
  return (
    <Section
      title="Layout & style"
      summary={layoutStyleSummary(parts, data) || 'Default'}
      initiallyOpen={false}
    >
      <div className="space-y-5">
        {parts.map((part, index) => {
          const { fields, data: values } = partFields(part, data);
          const inner = part.type === 'group' && part.name ? join(base, part.name) : base;
          return (
            <div key={part.name ?? `${part.type}-${index}`}>
              <h3 className="mb-2 text-2xs font-semibold tracking-wide text-slate-500 uppercase">
                {fieldLabel(part)}
              </h3>
              <FieldList fields={fields} data={values} base={inner} />
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function useShown(field: Pick<StudioField, 'showWhen' | 'hidden'>, data: Data) {
  const { doc } = usePanel();
  if (field.hidden) return false;
  return field.showWhen ? evaluateShowRule(field.showWhen, doc, data) : true;
}

function FieldView({ field, data, base }: { field: StudioField; data: Data; base: string }) {
  const shown = useShown(field, data);
  if (!shown) return null;

  switch (field.type) {
    case 'row':
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldList fields={field.fields ?? []} data={data} base={base} />
        </div>
      );
    case 'collapsible':
      return (
        <Section
          title={fieldLabel(field)}
          description={field.description}
          initiallyOpen={!field.initCollapsed}
        >
          <FieldList fields={field.fields ?? []} data={data} base={base} />
        </Section>
      );
    case 'tabs':
      return <TabsView field={field} data={data} base={base} />;
    case 'group': {
      const value = field.name ? data[field.name] : data;
      const inner = field.name ? join(base, field.name) : base;
      return (
        <Section title={fieldLabel(field)} description={field.description}>
          <FieldList fields={field.fields ?? []} data={isRecord(value) ? value : {}} base={inner} />
        </Section>
      );
    }
    case 'array':
    case 'blocks':
      return <ListView field={field} data={data} base={base} />;
    case 'richText':
      return <RichTextView field={field} data={data} base={base} />;
    default:
      return field.name ? (
        <ValueField field={field} path={join(base, field.name)} value={data[field.name]} />
      ) : null;
  }
}

function Label({ field }: { field: StudioField }) {
  return (
    <div className="mb-1">
      <span className="text-xs font-semibold text-slate-700">
        {fieldLabel(field)}
        {field.required && <span className="text-red-600"> *</span>}
      </span>
      {field.description && <p className="text-xs text-slate-500">{field.description}</p>}
    </div>
  );
}

function TabsView({ field, data, base }: { field: StudioField; data: Data; base: string }) {
  const { doc } = usePanel();
  const tabs = (field.tabs ?? []).filter((tab) =>
    tab.showWhen ? evaluateShowRule(tab.showWhen, doc, data) : true,
  );
  const [active, setActive] = useState(0);
  // "Go to" a field on another tab (the page check): that tab opens.
  useEffect(() => {
    const reveal = (event: Event) => {
      const path = (event as CustomEvent<string>).detail;
      const inside = !base
        ? path
        : path.startsWith(`${base}.`)
          ? path.slice(base.length + 1)
          : null;
      const name = inside?.split(/[.#]/)[0];
      if (!name) return;
      const index = tabs.findIndex((tab) =>
        tab.name ? tab.name === name : findField(tab.fields, name) !== null,
      );
      if (index !== -1) setActive(index);
    };
    window.addEventListener(REVEAL_FIELD, reveal);
    return () => window.removeEventListener(REVEAL_FIELD, reveal);
  }, [tabs, base]);
  const tab = tabs[Math.min(active, tabs.length - 1)];
  if (!tab) return null;
  const value = tab.name ? data[tab.name] : data;
  return (
    <div>
      <div role="tablist" className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
        {tabs.map((item, index) => (
          <button
            key={item.name ?? item.label ?? index}
            type="button"
            role="tab"
            aria-selected={item === tab}
            onClick={() => setActive(index)}
            className={`-mb-px border-b-2 px-3 py-2 text-xs font-semibold ${
              item === tab
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {item.label ?? (item.name ? fieldLabel({ name: item.name }) : `Tab ${index + 1}`)}
          </button>
        ))}
      </div>
      {tab.description && <p className="mb-3 text-xs text-slate-500">{tab.description}</p>}
      <FieldList
        fields={tab.fields}
        data={isRecord(value) ? value : {}}
        base={tab.name ? join(base, tab.name) : base}
      />
    </div>
  );
}

function ListView({ field, data, base }: { field: StudioField; data: Data; base: string }) {
  const { schema, lists } = usePanel();
  const path = join(base, field.name ?? '');
  const rows = Array.isArray(field.name && data[field.name])
    ? (data[field.name!] as unknown[])
    : [];
  const drag = useRowDrag(path, (from, to) => lists.move(path, from, to));
  const full = cannotAdd(field, rows.length);
  const noun = field.type === 'blocks' ? 'block' : (field.labels?.singular ?? 'item').toLowerCase();
  return (
    <div>
      <Label field={field} />
      {field.minRows !== undefined && rows.length < field.minRows && (
        <p className="mb-1 text-xs text-amber-700">
          At least {field.minRows} needed before publishing.
        </p>
      )}
      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-400">
          No {field.type === 'blocks' ? 'blocks' : 'items'}
        </p>
      ) : (
        <ul data-row-scope>
          {rows.map((row, index) => {
            if (!isRecord(row)) return null;
            const block =
              field.type === 'blocks' ? schema.blocks[String(row.blockType)] : undefined;
            const title =
              field.type === 'blocks'
                ? blockLabel(schema, row.blockType)
                : `${field.labels?.singular ?? fieldLabel(field)} ${index + 1}`;
            const summary = rowSummary(block?.fields ?? field.fields ?? [], row);
            const place = { listPath: path, field, index, length: rows.length };
            return (
              <li key={typeof row.id === 'string' ? row.id : index}>
                {index > 0 && (
                  <InsertGap
                    label={`Add ${noun} here`}
                    disabled={full}
                    onClick={() => lists.add(path, index)}
                  />
                )}
                <div {...drag.rowProps(index)} className="relative flex items-center gap-1">
                  <DragHandle {...drag.handleProps(index)} />
                  <RowButton
                    path={`${path}.${index}`}
                    title={title}
                    summary={summary}
                    onKeyDown={(event) => onRowKeyDown(event, lists, place)}
                  />
                  <RowMenu actions={lists} place={place} label={title} />
                  {drag.over?.index === index && <DropLine where={drag.over.where} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <AddButton onClick={() => lists.add(path, rows.length)} disabled={full}>
        Add {noun}
      </AddButton>
    </div>
  );
}

function RichTextView({ field, data, base }: { field: StudioField; data: Data; base: string }) {
  const { setValue } = usePanel();
  const value = field.name ? data[field.name] : undefined;
  const path = join(base, field.name ?? '');
  const error = useFieldError(field, path, value);
  const id = fieldId(path);
  return (
    <div>
      <Label field={field} />
      <RichTextField
        // A different text (another block selected) is a different editor.
        key={path}
        id={id}
        field={field}
        path={path}
        value={value}
        onChange={(next) => setValue(path, next)}
        describedBy={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function RowButton({
  path,
  title,
  summary,
  onKeyDown,
}: {
  path: string;
  title: string;
  summary: string | null;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const { select } = usePanel();
  return (
    <button
      type="button"
      data-row={path}
      onClick={() => select(path)}
      onKeyDown={onKeyDown}
      className="flex w-full min-w-0 flex-1 items-center gap-2 rounded-md border border-slate-200 bg-surface px-3 py-2 text-left hover:border-teal-600 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-brand"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-slate-800">{title}</span>
        {summary && <span className="block truncate text-xs text-slate-500">{summary}</span>}
      </span>
      <span aria-hidden className="text-slate-400">
        ›
      </span>
    </button>
  );
}

function Section({
  title,
  description,
  summary,
  initiallyOpen = true,
  children,
}: {
  title: string;
  description?: string;
  /** Shown after the title, e.g. what is set inside. */
  summary?: string;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={initiallyOpen} className="group rounded-md border border-slate-200">
      <summary className="flex cursor-pointer list-none items-baseline gap-2 px-3 py-2 select-none">
        <span className="shrink-0 text-xs font-semibold tracking-wide text-slate-600 uppercase">
          <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span>
          {title}
        </span>
        {summary && (
          <span className="min-w-0 truncate text-xs text-slate-500" title={summary}>
            {summary}
          </span>
        )}
      </summary>
      <div className="border-t border-slate-200 p-3">
        {description && <p className="mb-3 text-xs text-slate-500">{description}</p>}
        {children}
      </div>
    </details>
  );
}

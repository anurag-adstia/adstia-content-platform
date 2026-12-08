'use client';

import type { StudioSchema } from '@adstia/sdk';
import { useState } from 'react';

import { Icon } from '@/studio/components/shell/icons';
import {
  FORM_INPUT,
  FormError,
  FormField,
  Modal,
  PRIMARY_BUTTON,
} from '@/studio/components/shell/Modal';
import { copiedLabel, type CopiedThing } from '@/studio/lib/clipboard';
import { summaryOf, type SavedSectionRow } from '@/studio/lib/saved';
import { saveSection } from '@/studio/saved-actions';

/** Saved sections in the editor (studio-admin.md §19.2): Save as section, and the row chooser. */

type Data = Record<string, unknown>;

/** Text fields that usually name a block or row, in the order they are tried. */
const NAME_FIELDS = ['headline', 'title', 'heading', 'name', 'label', 'anchor'];

/** A first name for a saved section: its label, and its headline or title if it has one. */
export function suggestedName(schema: StudioSchema, thing: CopiedThing): string {
  const label = copiedLabel(schema, thing);
  const data: Data = thing.kind === 'block' ? thing.block : thing.row;
  const named = NAME_FIELDS.map((key) => data[key]).find(
    (value): value is string => typeof value === 'string' && value.trim() !== '',
  );
  return named ? `${label}: ${named.trim().slice(0, 80)}` : label;
}

export function SaveSectionDialog({
  schema,
  siteId,
  thing,
  onClose,
  onSaved,
}: {
  schema: StudioSchema;
  siteId: number;
  thing: CopiedThing;
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const [name, setName] = useState(() => suggestedName(schema, thing));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const summary = summaryOf(schema, thing);

  const submit = async () => {
    setPending(true);
    setError(null);
    const result = await saveSection({ siteId, name, summary, thing }).catch(() => ({
      ok: false as const,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    if (result.ok) return onSaved(name.trim());
    setPending(false);
    setError(result.message);
  };

  return (
    <Modal
      title="Save as section"
      onClose={onClose}
      onSubmit={submit}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Saving…' : 'Save'}
        </button>
      }
    >
      <p className="text-sm text-slate-600">
        {summary}. The site’s team can add a copy of it from <strong>+</strong> on any page;
        changing it later does not change pages that already use it.
      </p>
      <FormField label="Name" help="How it is listed in Add a block and the Block library.">
        <input
          required
          autoFocus
          maxLength={120}
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormError message={error} />
    </Modal>
  );
}

/**
 * Add to a list of rows (a Section group…) when there is something to choose: a blank row, the
 * copied row, or a saved section of the same shape.
 */
export function RowChooser({
  label,
  saved,
  paste,
  onBlank,
  onSaved,
  onClose,
}: {
  /** What one row is called ("Section group"). */
  label: string;
  saved: SavedSectionRow[];
  /** The copied row, when it fits: where it came from. */
  paste: { from: string; run: () => void } | null;
  onBlank: () => void;
  onSaved: (row: SavedSectionRow) => void;
  onClose: () => void;
}) {
  const choice =
    'flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm hover:bg-slate-50';
  return (
    <Modal
      title={`Add ${label}`}
      onClose={onClose}
      onSubmit={onBlank}
      actions={
        <button type="submit" className={PRIMARY_BUTTON}>
          Blank {label}
        </button>
      }
    >
      <div className="space-y-2">
        {paste && (
          <button
            type="button"
            onClick={paste.run}
            className={`${choice} border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100`}
          >
            <Icon name="plus" width={14} height={14} />
            <span className="min-w-0">
              <strong className="font-semibold">Paste {label}</strong>
              <span className="block truncate text-xs">Copied from {paste.from}</span>
            </span>
          </button>
        )}
        {saved.length > 0 && (
          <>
            <h3 className="pt-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Saved sections
            </h3>
            {saved.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => onSaved(row)}
                className={`${choice} border-slate-200`}
              >
                <Icon name="blocks" width={14} height={14} className="text-slate-400" />
                <span className="min-w-0">
                  <strong className="block truncate font-medium text-slate-800">{row.name}</strong>
                  <span className="block truncate text-xs text-slate-500">
                    {row.summary}
                    {row.savedBy ? ` · saved by ${row.savedBy}` : ''}
                  </span>
                </span>
              </button>
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}

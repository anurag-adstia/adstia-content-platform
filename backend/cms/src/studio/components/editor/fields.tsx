'use client';

import type { StudioField } from '@adstia/sdk';
import { useState, type KeyboardEvent, type ReactNode } from 'react';

import { assistable } from '@/studio/lib/ai/assist';
import { fromInputValue, toInputValue } from '@/studio/lib/dates';
import { fieldLabel } from '@/studio/lib/selection';

import { AssistButton, AssistPanel, isAssistShortcut } from './AiAssist';
import { ColorEditor } from './ColorField';
import { fieldId, useFieldError, usePanel } from './panel';
import { ReferenceField } from './ReferenceField';
import { Icon } from '@/studio/components/shell/icons';

/** Shared look of inputs. */
export const INPUT =
  'w-full rounded-md border border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-500';

interface EditorProps {
  field: StudioField;
  path: string;
  value: unknown;
}

/** One value field (not a layout, list or rich text): its label, editor and message. */
export function ValueField({ field, path, value }: EditorProps) {
  const error = useFieldError(field, path, value);
  const { ai, setValue } = usePanel();
  const [assisting, setAssisting] = useState(false);
  const id = fieldId(path);
  const assist = ai && assistable(field, path, ai.collection) ? ai : null;
  const closeAssist = () => {
    setAssisting(false);
    document.getElementById(id)?.focus();
  };
  /** A suggestion chosen: applied as if typed, with Undo back to the text before it. */
  const applySuggestion = (text: string) => {
    const before = value;
    setValue(path, text);
    assist?.offerUndo(`“${fieldLabel(field)}” replaced with AI text.`, () =>
      setValue(path, before),
    );
    closeAssist();
  };
  const describedBy = [field.description && `${id}-help`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  const props = { field, path, value, id, describedBy, invalid: Boolean(error) };

  let editor: ReactNode;
  switch (field.type) {
    case 'text':
      editor = field.hasMany ? (
        <TagsEditor {...props} />
      ) : field.appearance === 'color' ? (
        <ColorEditor {...props} />
      ) : (
        <TextEditor {...props} />
      );
      break;
    case 'textarea':
      editor = <TextareaEditor {...props} />;
      break;
    case 'number':
      editor = <NumberEditor {...props} />;
      break;
    case 'checkbox':
      editor = <CheckboxEditor {...props} />;
      break;
    case 'select':
      editor = field.hasMany ? (
        <MultiSelectEditor {...props} />
      ) : field.appearance === 'buttons' ? (
        <ButtonsEditor {...props} />
      ) : (
        <SelectEditor {...props} />
      );
      break;
    case 'radio':
      editor = <RadioEditor {...props} />;
      break;
    case 'date':
      editor = <DateEditor {...props} />;
      break;
    case 'relationship':
    case 'upload':
      editor = <ReferenceField {...props} />;
      break;
    default:
      editor = <p className="text-sm text-slate-500">This field cannot be edited here yet.</p>;
  }

  // Checkboxes carry their own label; groups of choices are labelled as a fieldset.
  const grouped =
    field.type === 'radio' ||
    (field.type === 'select' && (field.hasMany || field.appearance === 'buttons'));
  const Wrapper = grouped ? 'fieldset' : 'div';
  return (
    <Wrapper>
      {field.type !== 'checkbox' &&
        (grouped ? (
          <legend className="mb-1">
            <LabelText field={field} />
          </legend>
        ) : assist ? (
          <div className="mb-1 flex items-end justify-between gap-2">
            <label htmlFor={id}>
              <LabelText field={field} />
            </label>
            <AssistButton
              label={fieldLabel(field)}
              open={assisting}
              controls={`${id}-ai`}
              onClick={() => (assisting ? closeAssist() : setAssisting(true))}
            />
          </div>
        ) : (
          <label htmlFor={id} className="mb-1 block">
            <LabelText field={field} />
          </label>
        ))}
      {assist ? (
        <div
          onKeyDown={(event) => {
            if (event.target instanceof HTMLElement && event.target.id === id) {
              if (isAssistShortcut(event)) {
                event.preventDefault();
                setAssisting(true);
              }
            }
          }}
        >
          {editor}
        </div>
      ) : (
        editor
      )}
      {assist && assisting && (
        <AssistPanel
          id={`${id}-ai`}
          field={field}
          text={typeof value === 'string' ? value : ''}
          assist={assist}
          onUse={applySuggestion}
          onClose={closeAssist}
        />
      )}
      {field.description && (
        <p id={`${id}-help`} className="mt-1 text-xs text-slate-500">
          {field.description}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </Wrapper>
  );
}

function LabelText({ field }: { field: StudioField }) {
  return (
    <span className="text-xs font-semibold text-slate-700">
      {fieldLabel(field)}
      {field.required && (
        <span className="text-red-600" aria-hidden>
          {' '}
          *
        </span>
      )}
      {field.type === 'date' && <span className="font-normal text-slate-400"> (UTC)</span>}
    </span>
  );
}

export interface InputProps extends EditorProps {
  id: string;
  describedBy: string;
  invalid: boolean;
}

const common = ({ id, describedBy, invalid, field }: InputProps) => ({
  id,
  'aria-describedby': describedBy || undefined,
  'aria-invalid': invalid || undefined,
  'aria-required': field.required || undefined,
  disabled: field.readOnly,
});

function TextEditor(props: InputProps) {
  const { setValue } = usePanel();
  return (
    <input
      {...common(props)}
      type="text"
      className={INPUT}
      value={typeof props.value === 'string' ? props.value : ''}
      onChange={(event) => setValue(props.path, event.target.value)}
    />
  );
}

function TextareaEditor(props: InputProps) {
  const { setValue } = usePanel();
  const text = typeof props.value === 'string' ? props.value : '';
  const code = props.field.appearance === 'code';
  return (
    <textarea
      {...common(props)}
      className={`${INPUT} min-h-20 resize-y ${code ? 'font-mono text-xs leading-5' : ''}`}
      spellCheck={code ? false : undefined}
      rows={
        code
          ? Math.min(20, Math.max(6, text.split('\n').length + 1))
          : Math.min(12, Math.max(3, Math.ceil(text.length / 48)))
      }
      value={text}
      onChange={(event) => setValue(props.path, event.target.value)}
    />
  );
}

/**
 * Keeps what the editor types ("-", "1.") while it is not a number yet. Only numbers (or null,
 * when emptied) are stored: text that is not a number is never saved over the value.
 */
function NumberEditor(props: InputProps) {
  const { setValue } = usePanel();
  const stored =
    typeof props.value === 'number' && Number.isFinite(props.value) ? String(props.value) : '';
  const [state, setState] = useState({ text: stored, stored });
  if (state.stored !== stored) {
    // The value changed elsewhere: show it, unless it is what is typed ("1." is 1). An empty
    // value is never "the same" as typed text (Number('') is 0, so "0" would stay shown).
    const same = state.text.trim() !== '' && stored !== '' && Number(state.text) === Number(stored);
    setState({ text: same ? state.text : stored, stored });
  }
  const valid = state.text.trim() === '' || /^-?(\d+\.?\d*|\.\d+)$/.test(state.text.trim());
  return (
    <>
      <input
        {...common(props)}
        aria-invalid={props.invalid || !valid || undefined}
        type="text"
        inputMode="decimal"
        className={INPUT}
        value={state.text}
        onChange={(event) => {
          const text = event.target.value;
          const trimmed = text.trim();
          setState((current) => ({ ...current, text }));
          if (trimmed === '') setValue(props.path, null);
          else if (/^-?(\d+\.?\d*|\.\d+)$/.test(trimmed)) setValue(props.path, Number(trimmed));
        }}
      />
      {!valid && <p className="mt-1 text-xs text-red-600">Enter a number. This is not saved.</p>}
    </>
  );
}

function CheckboxEditor(props: InputProps) {
  const { setValue } = usePanel();
  return (
    <label className="flex items-center gap-2 text-sm text-slate-800">
      <input
        {...common(props)}
        type="checkbox"
        className="size-4 accent-brand"
        checked={props.value === true}
        onChange={(event) => setValue(props.path, event.target.checked)}
      />
      <LabelText field={props.field} />
    </label>
  );
}

function SelectEditor(props: InputProps) {
  const { setValue } = usePanel();
  const options = props.field.options ?? [];
  const value = typeof props.value === 'string' ? props.value : '';
  const known = options.some((option) => option.value === value);
  return (
    <select
      {...common(props)}
      className={INPUT}
      value={value}
      onChange={(event) => setValue(props.path, event.target.value || null)}
    >
      {/* Clearing is allowed unless required; a required field with no value says so. */}
      {(!props.field.required || !value) && <option value="">— None —</option>}
      {value && !known && <option value={value}>{value} (not an option any more)</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/**
 * A short select as a row of buttons (studio-admin.md §27). The first button clears it: the
 * block then looks as it always did ("Default", or the field's own word, e.g. "Never").
 */
function ButtonsEditor(props: InputProps) {
  const { setValue } = usePanel();
  const value = typeof props.value === 'string' ? props.value : '';
  const options = [
    ...(props.field.required ? [] : [{ value: '', label: props.field.emptyLabel ?? 'Default' }]),
    ...(props.field.options ?? []),
  ];
  if (value && !options.some((option) => option.value === value)) {
    options.push({ value, label: `${value} (not an option any more)` });
  }
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const to = (index + step + options.length) % options.length;
    const next = options[to];
    if (!next) return;
    setValue(props.path, next.value || null);
    const button = event.currentTarget.parentElement?.children[to];
    if (button instanceof HTMLButtonElement) button.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={fieldLabel(props.field)}
      id={props.id}
      aria-describedby={props.describedBy || undefined}
      aria-invalid={props.invalid || undefined}
      className="flex flex-wrap gap-1"
    >
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            disabled={props.field.readOnly}
            onClick={() => setValue(props.path, option.value || null)}
            onKeyDown={(event) => move(event, index)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60 ${
              checked
                ? 'border-brand bg-brand text-white'
                : option.value
                  ? 'border-slate-300 bg-surface text-slate-700 hover:border-teal-600 hover:bg-teal-50'
                  : 'border-dashed border-slate-300 bg-surface text-slate-500 hover:border-teal-600 hover:bg-teal-50'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function MultiSelectEditor(props: InputProps) {
  const { setValue } = usePanel();
  const selected = Array.isArray(props.value) ? (props.value as string[]) : [];
  // A stored value no longer offered shows, ticked, so it can be taken off (else saving fails).
  const offered = props.field.options ?? [];
  const options = [
    ...offered,
    ...selected
      .filter((value) => !offered.some((option) => option.value === value))
      .map((value) => ({ value, label: `${value} (not an option any more)` })),
  ];
  return (
    <div className="grid grid-cols-2 gap-1" id={props.id} aria-describedby={props.describedBy}>
      {options.map((option) => (
        <label key={option.value} className="flex items-center gap-2 text-sm text-slate-800">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            disabled={props.field.readOnly}
            checked={selected.includes(option.value)}
            onChange={(event) =>
              setValue(
                props.path,
                event.target.checked
                  ? [...selected, option.value]
                  : selected.filter((item) => item !== option.value),
              )
            }
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function RadioEditor(props: InputProps) {
  const { setValue } = usePanel();
  const value = typeof props.value === 'string' ? props.value : '';
  // "None" clears a field that is neither required nor given a default (a default is its
  // empty state); a stored value no longer offered shows, so it can be changed (else saving
  // fails).
  const offered = props.field.options ?? [];
  const clearable = !props.field.required && props.field.defaultValue === undefined;
  const options = [
    ...(clearable ? [{ value: '', label: '— None —' }] : []),
    ...offered,
    ...(value && !offered.some((option) => option.value === value)
      ? [{ value, label: `${value} (not an option any more)` }]
      : []),
  ];
  return (
    <div
      className="flex flex-wrap gap-x-4 gap-y-1"
      id={props.id}
      aria-describedby={props.describedBy}
    >
      {options.map((option) => (
        <label key={option.value} className="flex items-center gap-2 text-sm text-slate-800">
          <input
            type="radio"
            name={props.id}
            className="size-4 accent-brand"
            disabled={props.field.readOnly}
            checked={option.value ? value === option.value : !value}
            onChange={() => setValue(props.path, option.value || null)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function DateEditor(props: InputProps) {
  const { setValue } = usePanel();
  const dayOnly = props.field.pickerAppearance === 'dayOnly';
  return (
    <input
      {...common(props)}
      type={dayOnly ? 'date' : 'datetime-local'}
      className={INPUT}
      value={toInputValue(props.value, dayOnly)}
      onChange={(event) => setValue(props.path, fromInputValue(event.target.value, dayOnly))}
    />
  );
}

/** hasMany text: tags. Enter or comma adds what is typed; a tag's × removes it. */
function TagsEditor(props: InputProps) {
  const { setValue } = usePanel();
  const tags = Array.isArray(props.value) ? (props.value as string[]) : [];
  const [draft, setDraft] = useState('');
  const add = () => {
    const tag = draft.trim();
    if (tag && !tags.includes(tag)) setValue(props.path, [...tags, tag]);
    setDraft('');
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add();
    } else if (event.key === 'Backspace' && !draft && tags.length > 0) {
      setValue(props.path, tags.slice(0, -1));
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-md border border-slate-300 bg-surface p-1.5 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20">
      {tags.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-1 rounded bg-slate-100 py-0.5 pr-1 pl-2 text-xs text-slate-800"
        >
          {tag}
          {!props.field.readOnly && (
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              className="inline-flex size-4 items-center justify-center rounded-sm text-fg-subtle transition-colors hover:bg-slate-200 hover:text-fg"
              onClick={() =>
                setValue(
                  props.path,
                  tags.filter((item) => item !== tag),
                )
              }
            >
              <Icon name="close" width={12} height={12} />
            </button>
          )}
        </span>
      ))}
      <input
        {...common(props)}
        type="text"
        className="min-w-24 flex-1 px-1 py-0.5 text-sm outline-none"
        placeholder={tags.length ? '' : 'Type and press Enter'}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={add}
      />
    </div>
  );
}

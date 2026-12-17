'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { Floating } from '@/studio/components/shell/Floating';
import { Icon } from '@/studio/components/shell/icons';
import { useDismiss } from '@/studio/hooks/useDismiss';
import { describeColor, normalizeHex, PALETTE } from '@/studio/lib/palette';

import { INPUT, type InputProps } from './fields';
import { usePanel } from './panel';

/** A square of colour; a thin border keeps the lightest shades visible. */
export function Swatch({ color, size = 'size-5' }: { color: string; size?: string }) {
  return (
    <span
      aria-hidden
      className={`${size} shrink-0 rounded border border-slate-900/15`}
      style={{ background: color }}
    />
  );
}

/**
 * A colour setting (chart bars and segments): a dropdown of the brand palette, each colour
 * with its swatch, name and hex, plus a custom hex. Empty means the block's default colour.
 */
export function ColorEditor(props: InputProps) {
  const { field, path, value, id, describedBy, invalid } = props;
  const { setValue } = usePanel();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [customError, setCustomError] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const current = describeColor(value);
  // A value the palette does not know (not a hex, not a token) is shown as typed.
  const unknown = typeof value === 'string' && value.trim() && !current ? value : null;

  const close = (focus = true) => {
    setOpen(false);
    if (focus) anchor.current?.focus();
  };
  useDismiss(open, () => close(false), [anchor, panel], { escape: false });

  // On opening: the current colour (or the first row) is scrolled to and focused.
  useEffect(() => {
    if (!open) return;
    const options = list.current?.querySelectorAll<HTMLElement>('[role="option"]');
    const chosen = list.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    const target = chosen ?? options?.[0];
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  }, [open]);

  const openMenu = () => {
    setCustom(current?.label === 'Custom' ? current.hex : '');
    setCustomError(false);
    setOpen(true);
  };
  const choose = (color: string | null) => {
    setValue(path, color);
    close();
  };
  const applyCustom = () => {
    const hex = normalizeHex(custom);
    if (!hex) return setCustomError(true);
    choose(hex);
  };

  /** Up and down move between the colours; Escape closes. */
  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      return close();
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const options = [...(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    if (!options.length) return;
    event.preventDefault();
    const at = options.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? options.length - 1
          : Math.min(options.length - 1, Math.max(0, at + (event.key === 'ArrowDown' ? 1 : -1)));
    options[next]!.focus();
  };

  // The chosen row: the first palette colour with the value's hex (so the lightest shade,
  // shared by blue and green, is marked once). A site token of that hex marks it too.
  const chosenLabel =
    current && current.label !== 'Custom'
      ? (PALETTE.flatMap((scale) => scale.colors).find((color) => color.value === current.hex)
          ?.label ?? null)
      : null;

  return (
    <div className="relative">
      <button
        ref={anchor}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-describedby={describedBy || undefined}
        aria-invalid={invalid || undefined}
        disabled={field.readOnly}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            openMenu();
          }
        }}
        className={`${INPUT} flex items-center gap-2 text-left`}
      >
        {current ? (
          <>
            <Swatch color={current.hex} />
            <span className="min-w-0 flex-1 truncate">
              {current.label}
              {current.brand && <span className="ml-1 text-xs text-slate-500">· Brand</span>}
            </span>
            <span className="font-mono text-xs text-slate-500">{current.hex}</span>
          </>
        ) : (
          <>
            <span className="flex size-5 shrink-0 items-center justify-center rounded border border-dashed border-slate-300 text-slate-400">
              <Icon name="ban" width={12} height={12} />
            </span>
            <span className="min-w-0 flex-1 truncate text-slate-500">
              {unknown ? `“${unknown}” (unknown colour)` : 'Default colour'}
            </span>
          </>
        )}
        <Icon name="chevronDown" width={14} height={14} className="shrink-0 text-slate-500" />
      </button>
      {open && (
        <Floating anchor={anchor} floatingRef={panel}>
          <div className="w-72 rounded-lg border border-slate-200 bg-surface shadow-lg">
            <div
              ref={list}
              role="listbox"
              aria-label={`${typeof field.label === 'string' ? field.label : 'Colour'}: colours`}
              onKeyDown={onListKey}
              className="max-h-80 overflow-y-auto py-1"
            >
              <Option chosen={!current && !unknown} onClick={() => choose(null)}>
                <span className="flex size-5 shrink-0 items-center justify-center rounded border border-dashed border-slate-300 text-slate-400">
                  <Icon name="ban" width={12} height={12} />
                </span>
                <span className="flex-1">Default colour</span>
              </Option>
              {PALETTE.map((scale) => (
                <div key={scale.name} role="group" aria-label={scale.name}>
                  <div className="sticky top-0 z-[1] bg-surface px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    {scale.name}
                  </div>
                  {scale.colors.map((color) => (
                    <Option
                      key={color.label}
                      chosen={color.label === chosenLabel}
                      onClick={() => choose(color.value)}
                    >
                      <Swatch color={color.value} />
                      <span className="flex-1">
                        {color.label}
                        {color.brand && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1 py-px text-[10px] font-semibold text-slate-600">
                            Brand
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-xs text-slate-500">{color.value}</span>
                    </Option>
                  ))}
                </div>
              ))}
              {current && current.label !== 'Custom' && !chosenLabel && (
                // A site token the palette does not have (e.g. primary_300): still shown as chosen.
                <div role="group" aria-label="In use">
                  <div className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    In use
                  </div>
                  <Option chosen onClick={() => close()}>
                    <Swatch color={current.hex} />
                    <span className="flex-1">{current.label}</span>
                    <span className="font-mono text-xs text-slate-500">{current.hex}</span>
                  </Option>
                </div>
              )}
            </div>
            <form
              className="flex items-center gap-2 border-t border-slate-200 p-2"
              onSubmit={(event) => {
                event.preventDefault();
                applyCustom();
              }}
            >
              <Swatch color={normalizeHex(custom) ?? 'transparent'} />
              <input
                aria-label="Custom colour (hex)"
                aria-invalid={customError || undefined}
                placeholder="Custom hex, e.g. #1A73E8"
                value={custom}
                onChange={(event) => {
                  setCustom(event.target.value);
                  setCustomError(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    close();
                  }
                }}
                className="min-w-0 flex-1 rounded border border-slate-300 bg-surface px-2 py-1 font-mono text-xs outline-none focus:border-teal-600 aria-invalid:border-red-500"
              />
              <button
                type="submit"
                className="rounded px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
              >
                Use
              </button>
            </form>
            {customError && (
              <p role="alert" className="px-3 pb-2 text-xs text-red-600">
                Enter a hex colour such as #1A73E8.
              </p>
            )}
          </div>
        </Floating>
      )}
    </div>
  );
}

function Option({
  chosen,
  onClick,
  children,
}: {
  chosen: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={chosen}
      onClick={onClick}
      className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-inset ${
        chosen ? 'bg-slate-100 font-medium' : 'hover:bg-slate-50'
      }`}
    >
      {children}
    </button>
  );
}

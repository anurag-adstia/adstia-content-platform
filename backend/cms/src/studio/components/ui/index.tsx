/**
 * The studio's design system components (docs/architecture/design-system.md). Colours, radii and
 * shadows come from the design tokens (src/styles/tokens.css) through the semantic Tailwind
 * colours in studio.css, so every component follows light and dark mode.
 *
 * Class helpers (button(), INPUT …) are plain strings, so a <Link>, <a> or <label> can look like
 * a button without a wrapper. Sizes: sm 32px, md 36px (default), lg 40px.
 */
import type { HTMLAttributes, ReactNode } from 'react';

import { Icon } from '@/studio/components/shell/icons';

/** Joins class names, skipping empty ones. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

// ---- Buttons ----

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const BUTTON_BASE =
  'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-on-brand shadow-xs hover:bg-brand-hover disabled:hover:bg-brand',
  secondary:
    'border border-line-strong bg-surface text-fg shadow-xs hover:border-slate-400 hover:bg-slate-50',
  ghost: 'text-fg-muted hover:bg-slate-100 hover:text-fg',
  danger: 'bg-danger text-white shadow-xs hover:bg-danger-hover disabled:hover:bg-danger',
  'danger-ghost': 'text-danger-text hover:bg-danger-soft',
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  xs: 'h-7 rounded-md px-2.5 text-xs',
  sm: 'h-8 px-3 text-label',
  md: 'h-9 px-3.5 text-sm',
  lg: 'h-10 px-4 text-sm',
};

const ICON_BUTTON_SIZE: Record<ButtonSize, string> = {
  xs: 'size-7 rounded-md',
  sm: 'size-8',
  md: 'size-9',
  lg: 'size-10',
};

/** A button's classes; `icon` for a square, icon-only button (give it an aria-label). */
export function button({
  variant = 'secondary',
  size = 'md',
  icon = false,
  block = false,
}: { variant?: ButtonVariant; size?: ButtonSize; icon?: boolean; block?: boolean } = {}): string {
  return cx(
    BUTTON_BASE,
    BUTTON_VARIANT[variant],
    icon ? ICON_BUTTON_SIZE[size] : BUTTON_SIZE[size],
    block && 'w-full',
  );
}

// ---- AI ----

/** The main button of an AI feature: the AI gradient, so it reads as something special. */
export const AI_BUTTON =
  'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-ai to-ai-to font-semibold whitespace-nowrap text-white shadow-[0_1px_2px_rgb(0_0_0/0.08),0_4px_12px_var(--ds-ai-glow)] transition-[filter,box-shadow] duration-150 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ai disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100';
/** An entry point to an AI feature: tinted, with the AI mark. */
export const AI_SOFT =
  'inline-flex items-center gap-1.5 rounded-lg border border-ai-line bg-ai-soft font-semibold text-ai-text transition-[border-color,box-shadow] duration-150 hover:border-ai hover:shadow-[0_0_0_3px_var(--ds-ai-glow)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ai disabled:cursor-not-allowed disabled:opacity-50';
/** A small "AI" tag beside a feature's name. */
export const AI_TAG =
  'inline-flex items-center rounded-full bg-linear-to-r from-ai to-ai-to px-1.5 py-px text-2xs font-bold tracking-wide text-white';

// ---- Form controls ----

const CONTROL =
  'w-full rounded-md border border-line-strong bg-surface text-sm text-fg shadow-xs transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-fg-placeholder hover:border-slate-400 focus:border-brand focus:ring-4 focus:ring-[var(--ds-focus-ring)] disabled:cursor-not-allowed disabled:bg-sunken disabled:text-fg-subtle aria-invalid:border-danger aria-invalid:focus:ring-[color-mix(in_oklab,var(--ds-danger)_20%,transparent)]';

/** Any control (input, select, textarea): sized by padding, so 36px for one line. */
export const FIELD = `${CONTROL} px-3 py-[7px] leading-5`;
/** Text inputs (36px). */
export const INPUT = `${CONTROL} h-9 px-3`;
/** Native selects, with room for the arrow. */
export const SELECT = `${CONTROL} h-9 pl-3 pr-8`;
/** A compact control for dense lists (rows inside a card or dialog). */
export const FIELD_SM = `${CONTROL} px-2 py-1.5 leading-5`;
/** Multi-line text. */
export const TEXTAREA = `${CONTROL} min-h-20 px-3 py-2 leading-5`;
/** A row that holds an icon and a bare input, styled as one control (search fields). */
export const INPUT_GROUP =
  'flex h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus-within:border-brand focus-within:ring-4 focus-within:ring-[var(--ds-focus-ring)]';
/** The bare input inside an INPUT_GROUP. */
export const INPUT_BARE =
  'min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-placeholder';

export const LABEL = 'mb-1.5 block text-label font-semibold text-fg';
/** A small uppercase heading over a group (table heads, panel groups). */
export const EYEBROW = 'text-2xs font-semibold tracking-[0.06em] text-fg-subtle uppercase';
export const HELP = 'mt-1.5 text-label text-fg-subtle';
export const ERROR_TEXT = 'mt-1.5 text-label text-danger-text';

// ---- Surfaces ----

/** A card: content on the canvas. `interactive` for one that is a link. */
export function card({ interactive = false, padded = true } = {}): string {
  return cx(
    'rounded-xl border border-line bg-surface shadow-xs',
    padded && 'p-5',
    interactive &&
      'transition-[border-color,box-shadow,transform] duration-150 hover:border-brand-line hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
  );
}

/** Menus and popovers: raised above the page. */
export const MENU_PANEL = 'min-w-44 rounded-lg border border-line bg-raised p-1 shadow-lg';
export const MENU_ITEM =
  'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-fg transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';
export const MENU_ITEM_DANGER =
  'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-danger-text transition-colors hover:bg-danger-soft focus-visible:bg-danger-soft focus-visible:outline-none';
export const MENU_SEPARATOR = 'my-1 h-px bg-line';

// ---- Tabs (underlined, for a page's sections) ----

export function tab(active: boolean): string {
  return cx(
    '-mb-px inline-flex h-10 items-center gap-1.5 border-b-2 px-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    active
      ? 'border-brand text-fg'
      : 'border-transparent text-fg-subtle hover:border-line-strong hover:text-fg',
  );
}
export const TAB_LIST = 'flex gap-6 border-b border-line';

// ---- Badges ----

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const TONE: Record<Tone, string> = {
  neutral: 'border-line bg-sunken text-fg-muted',
  brand: 'border-brand-line bg-brand-soft text-brand-text',
  success: 'border-success-line bg-success-soft text-success-text',
  warning: 'border-warning-line bg-warning-soft text-warning-text',
  danger: 'border-danger-line bg-danger-soft text-danger-text',
  info: 'border-info-line bg-info-soft text-info-text',
};

export function badge(tone: Tone = 'neutral'): string {
  return cx(
    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-4 font-medium whitespace-nowrap',
    TONE[tone],
  );
}

export function Badge({
  tone = 'neutral',
  dot = false,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={badge(tone)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

// ---- Page layout ----

/** The width and padding of a workspace page; responsive. */
export const PAGE = 'mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10';

/** A page's title row: title and description on the left, actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Under the title row (tabs, filters). */
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 sm:mb-8">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-ink sm:text-title">{title}</h1>
          {description && (
            <p className="mt-1 max-w-3xl text-sm leading-5 text-fg-subtle">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-5">{children}</div>}
    </header>
  );
}

/** A section's heading inside a page. */
export function SectionTitle({
  children,
  ...props
}: { children: ReactNode } & HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 {...props} className={cx('text-lg font-semibold text-ink', props.className)}>
      {children}
    </h2>
  );
}

/** For a list with nothing in it: what it is and what to do. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <p className="text-md font-semibold text-fg">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-fg-subtle">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** A panel beside a list with the details of the selected item: title, close, scrolling body. */
export function DetailsPanel({
  label,
  title,
  onClose,
  children,
}: {
  /** The panel's accessible name ("File details"). */
  label: string;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside
      aria-label={label}
      className="sticky top-0 flex h-screen w-96 shrink-0 flex-col border-l border-line bg-surface"
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-md font-semibold text-ink">{title}</h2>
        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className={button({ variant: 'ghost', size: 'sm', icon: true })}
        >
          <Icon name="close" width={16} height={16} />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-sm">{children}</div>
    </aside>
  );
}

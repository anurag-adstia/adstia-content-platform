# CMS design system

The look of the whole CMS: the studio and Payload's own screens (`/admin`). Approved 2026-12-14.

## Direction

A calm, precise workspace: a quiet neutral canvas, one confident accent (Adstia teal), navy as the
brand frame (sidebars, banners, selection bars). Light and dark follow Payload's theme setting
(`html[data-theme]`; Automatic follows the OS; the studio's sidebar has a switch).

## Where it lives

| What                                                                         | File                                             |
| ---------------------------------------------------------------------------- | ------------------------------------------------ |
| Tokens (colours, shadows, radii, motion; light and dark)                     | `backend/cms/src/styles/tokens.css`              |
| Studio: Tailwind colours mapped onto the tokens                              | `backend/cms/src/studio/components/studio.css`   |
| Studio components (buttons, fields, cards, badges, tabs, page header, menus) | `backend/cms/src/studio/components/ui/index.tsx` |
| Payload's screens mapped onto the tokens                                     | `backend/cms/src/app/(payload)/custom.scss`      |
| Typeface (Inter, one instance)                                               | `backend/cms/src/fonts.ts`                       |

## Shared studio code

Reach for these before writing the same thing again in a screen.

| Need                                                      | Use                                                                           |
| --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| A server action's result type, messages, id check         | `lib/action-result.ts`: `ActionResult`, `failure`, `positiveId`, `SIGNED_OUT` |
| Calling an action from the browser                        | `await action(input).catch(unreachable)`                                      |
| Field errors for a form                                   | `fieldMessages(result)`, keyed by top-level field                             |
| A menu or popover that closes on outside click and Escape | `hooks/useDismiss.ts`                                                         |
| A search box whose text lives in the address              | `hooks/useUrlSearch.ts`                                                       |
| The details panel beside a list                           | `DetailsPanel` in `components/ui`                                             |
| A dialog with a form, Cancel and actions                  | `Modal`, `FormField`, `FormError` in `components/shell/Modal.tsx`             |
| Button, field and menu classes                            | `button()`, `FIELD`, `FIELD_SM`, `SELECT`, `MENU_*` in `components/ui`        |

Paths are under `backend/cms/src/studio/`. Feature-only pieces stay beside their feature
(`content/BulkBar.tsx`, `content/ContentRows.tsx`).

## Tokens

Two levels. Ramps (`--ds-n-*` neutral, `--ds-teal-*`, `--ds-red-*`, `--ds-amber-*`,
`--ds-green-*`) are the palette; in dark mode each step keeps its role (0–100 backgrounds,
200–300 lines, 400–500 secondary text, 600+ text), so existing classes such as `text-slate-600`
read in both themes. Semantic tokens are what new code uses:

| Role                  | Token                                                              | Tailwind                                       |
| --------------------- | ------------------------------------------------------------------ | ---------------------------------------------- |
| Page behind cards     | `--ds-canvas`                                                      | `bg-canvas`                                    |
| Cards, panels, inputs | `--ds-surface`                                                     | `bg-surface`                                   |
| Wells, table heads    | `--ds-sunken`                                                      | `bg-sunken`                                    |
| Menus, dialogs        | `--ds-raised`                                                      | `bg-raised`                                    |
| Lines                 | `--ds-line`, `--ds-line-strong`                                    | `border-line`, `border-line-strong`            |
| Text                  | `--ds-text`, `-muted`, `-subtle`, `-placeholder`                   | `text-fg`, `text-fg-muted`, `text-fg-subtle`   |
| Titles                | `--ds-heading`                                                     | `text-ink`                                     |
| Brand frame           | `--ds-chrome` (+ `-text`, `-muted`)                                | `bg-navy`, `text-chrome-text`                  |
| Accent                | `--ds-primary` (+ `-hover`, `-soft`, `-text`)                      | `bg-brand`, `bg-brand-soft`, `text-brand-text` |
| Status                | `--ds-{success,warning,danger,info}` (+ `-soft`, `-line`, `-text`) | `bg-success-soft`, `text-danger-text` …        |

## Scales

- Type (Inter, `cv11` + `ss03`, antialiased; figures tabular in tables): named sizes in
  `studio.css`, never pixel values. `text-title` 28/36 page titles (24 on phones), `text-lg` 18/26
  section titles, `text-md` 15/22 card titles, `text-sm` 14/20 body, `text-label` 13/18 labels and
  help, `text-xs` 12/16 meta, `text-2xs` 11/16 badges and `EYEBROW` group heads. Headings
  semibold; bold only inside page content.
- Spacing: 4px grid. Page padding 32 (desktop), 24 (tablet), 16 (phone); cards 20; fields 16 apart.
- Radius: 6 inputs and tags (`rounded-md`), 8 buttons and menus (`rounded-lg`), 12 cards
  (`rounded-xl`), 16 dialogs (`rounded-2xl`).
- Controls: 32 (sm), 36 (md, default), 40 (lg) high.
- Motion: 120–160ms, ease-out; colour and shadow only.

## Icons

- One set: Lucide geometry (ISC), inlined in `shell/icons.tsx` as one `<path>` per Lucide
  element. No icon package, no emoji or Unicode symbols as icons (keyboard keys like ⌘ are text).
- Name icons by meaning (`publish`, `rename`, `folderUp`), mapped to a Lucide icon there; add new
  ones by adding to that map.
- 24 grid, stroke 1.75, `currentColor`. Sizes: 16 in buttons, menus and rows; 18 in toolbars and
  the editor rail; 20 in the sidebar; 14 inside xs controls and chips.
- Icon-only buttons are `button({ icon: true })` squares with an `aria-label`. Text leads, icons go
  before the label; only "opens elsewhere" (`external`) goes after.
- Not every button needs one: dialog submit buttons stay text only.

## AI

- AI has its own accent, a violet → teal gradient (`--ds-ai-*`), so AI features read as special and
  are never confused with ordinary teal actions.
- `AiIcon` (sparkles in the gradient) marks every AI entry point. `AI_BUTTON` is the main action of
  an AI feature, `AI_SOFT` an entry point, `AI_TAG` the small "AI" tag.

## Rules

- New studio code uses the components and semantic colours, not raw palette classes.
- No fixed colours outside `tokens.css` (white text on navy or teal is the exception).
- Every interactive element shows the focus ring (`outline-brand`).
- Text meets WCAG AA contrast in both themes.

## Rollout

1. Foundations: tokens, components, the frame, Payload's screens. (done)
2. Workspace screens: Sites, Dashboard, Content, Assets, Block library, Settings; type scale;
   icon set; AI accent. (done)
3. Editor: top bar, panels, fields, rich text toolbar, AI tab, dialogs.
4. Responsive and accessibility pass.

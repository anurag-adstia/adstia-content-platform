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

- Type (Inter): page title 28/36 semibold (24 on phones), section 18/28 semibold, card title 15
  semibold, body 14/20, small 13, caption 12 (table heads only).
- Spacing: 4px grid. Page padding 32 (desktop), 24 (tablet), 16 (phone); cards 20; fields 16 apart.
- Radius: 6 inputs and tags (`rounded-md`), 8 buttons and menus (`rounded-lg`), 12 cards
  (`rounded-xl`), 16 dialogs (`rounded-2xl`).
- Controls: 32 (sm), 36 (md, default), 40 (lg) high.
- Motion: 120–160ms, ease-out; colour and shadow only.

## Rules

- New studio code uses the components and semantic colours, not raw palette classes.
- No fixed colours outside `tokens.css` (white text on navy or teal is the exception).
- Every interactive element shows the focus ring (`outline-brand`).
- Text meets WCAG AA contrast in both themes.

## Rollout

1. Foundations: tokens, components, the frame, Payload's screens. (done)
2. Workspace screens: Sites, Dashboard, Content, Assets, Block library, Settings.
3. Editor: top bar, panels, fields, rich text toolbar, AI tab, dialogs.
4. Responsive and accessibility pass.

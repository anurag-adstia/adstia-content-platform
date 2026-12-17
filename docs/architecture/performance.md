# Website performance: storage and render speed

Measured December 2026 on a production build (`turbo build`, `next start`) of `frontend/web`
against a copy of the dev database (Storyblok import). Code comments that point here are about
the decisions below.

## How it was measured

- Five pages: `/`, `/car-insurance`, an article (`/car-insurance/types/how-to-add-sr22-to-insurance`),
  a carrier page (`/car-insurance/companies/allstate`) and `/car-insurance/compare-car-insurance`.
- Headless Chrome, throttled like a mid-range phone on a slow connection: CPU 4×, 150 ms latency,
  about 200 KB/s down. Third-party hosts (tracking, carrier logos on r2.dev) blocked, so only our
  own bytes count.
- Median of 3 loads. LCP is read 3 s after `load` (reading it at `load` is too early).
- Transfer sizes are compressed bytes on the wire.

## Storage: no change needed

- The dev database is 41 MB. Versions are capped at 50 per document (`maxPerDoc`), and autosave
  overwrites one draft version rather than adding one per keystroke.
- Saving the largest page takes about 100 ms.
- Media files that look duplicated locally are the dev and parity databases sharing one
  `backend/cms/media` folder, not something production does.

## Results

| Page             | LCP before | LCP after | JS before | JS after | Images before | Images after | Total before | Total after |
| ---------------- | ---------- | --------- | --------- | -------- | ------------- | ------------ | ------------ | ----------- |
| `/`              | 860 ms     | 844 ms    | 232 KB    | 169 KB   | 106 KB        | 106 KB       | 497 KB       | 434 KB      |
| `/car-insurance` | 3240 ms    | 920 ms    | 232 KB    | 183 KB   | 129 KB        | 40 KB        | 590 KB       | 446 KB      |
| SR-22 article    | 856 ms     | 760 ms    | 232 KB    | 166 KB   | 78 KB         | 43 KB        | 482 KB       | 375 KB      |
| Allstate         | 2620 ms    | 792 ms    | 232 KB    | 227 KB   | 77 KB         | 43 KB        | 493 KB       | 453 KB      |
| Compare          | 3248 ms    | 880 ms    | 232 KB    | 222 KB   | 79 KB         | 44 KB        | 595 KB       | 544 KB      |

Allstate and Compare keep most of their JS because they really have the map block.

## What changed and why

### A. Interactive blocks load only where they are used

Every page used to download the code for every interactive block (the map, charts, carrier
cards, the calculator, tabs, the logo carousel): one 232 KB bundle everywhere.

`src/components/bloks/lazy.tsx` wraps those views in `next/dynamic`. The file is a client
module on purpose: `next/dynamic` called from a server component does not split client code in
this setup. The server still renders each block in full (same HTML, same SEO); only the browser
code moves into its own chunk, fetched by pages that render the block.

FAQ, Accordion and CTA box stay in the main bundle: they are small and on most pages.

Tests render with `renderToStaticMarkup`, which does not wait for dynamic chunks, so
`vitest.config.ts` points `@/components/bloks/lazy` at `test/doubles/bloks-lazy.ts` (the same
views, imported directly).

### B. Images are sized for how they are shown

CMS images went to the browser at full size through `/api/proxy-image`: a 1024 px author photo
for a 24 px avatar. React 19 also preloads every non-lazy `<img>`, so these full-size photos were
fetched first and held back the web fonts, and LCP waited on the fonts. This was the 2–3 s LCP on
`/car-insurance`, Allstate and Compare.

`src/utils/responsiveImage.ts` gives a plain `<img>` an optimized `src`/`srcSet` from Next's
image optimizer (`/_next/image`), which resizes, converts to a modern format and caches:

- `fixedImage(url, cssWidth)` for avatars, icons, logos and promo images: a 1× and a 2× size.
- `fluidImage(url, sizes)` for content images whose width follows the layout.
- Lazy by default; the header and mobile-menu logos and the byline avatar are eager.
- SVGs, data URLs and local paths are passed through unchanged.

The markup and classes of each `<img>` are the same as before; only `src`, `srcSet`, `sizes`,
`loading` and `decoding` are set. Images that already used `next/image` were left alone.

### C. Related articles are chosen on the server

The related-articles block used to send every candidate article to the browser and choose six
there. `relatedArticlesProps` (`src/components/templates/article.tsx`) now chooses on the server
and sends only the six; `RelatedArticles` is a server component, and only the grid layout's
slider is a client chunk (`RelatedArticlesSliderLazy.tsx`). This trims the page HTML and the
client code for list layouts.

### D. Fonts: kept on `display: swap`

`display: 'optional'` was tried after A–C. It made no measurable difference (LCP within 10 ms on
every page), and it would show first-time visitors on slow connections the fallback font instead
of Inter and Roboto. Kept `swap`.

### E. CDN page caching

Hosting is not chosen yet (design.md §13), and a publish must show within seconds, so pages are
cached in a way any CDN honours, with no purge call: `proxy.ts` sends public pages with

```
Cache-Control: public, max-age=0, s-maxage=10, stale-while-revalidate=20, stale-if-error=86400
```

(`src/lib/cdn.ts`; `CDN_CACHE_SECONDS`, default 10, and `CDN_STALE_SECONDS`, default 20; 0 turns it off).

- A CDN location renders each page from the origin at most about once every 10 s, however much
  traffic it gets. Browsers always ask again (`max-age=0`).
- A publish shows at the edge within about 10 s; a page nobody visited meanwhile can be served
  stale once more, so at most `s-maxage + stale-while-revalidate` (30 s).
- If the origin is down, the edge keeps serving the last good page for a day.
- Studio previews keep Next's `private, no-store`. Pages and 404s are cached alike (a page
  published at a 404 address shows within the same 10 s).
- In-app navigation (RSC requests) is cached too. Each carries `_rsc=<hash of its router
headers>`, and Next refuses an RSC request whose hash is missing or wrong, so the variants never
  mix even at a CDN that ignores `Vary`. The CDN must keep the query string in its cache key (the
  default everywhere). `proxy.ts` cannot tell RSC requests apart anyway: Next strips their headers
  and `_rsc` before it runs.
- Checked on a production build: the header survives (Next only sets its own when none is set),
  previews stay private, and client navigation responses carry it.
- Known limit: a page whose render fails after streaming starts goes out as 200 and can be kept
  for up to 10 s at one location. Short on purpose.

When hosting is chosen, a purge-on-publish adapter (Vercel tags, Cloudflare Cache-Tag, CloudFront
invalidations) can be called from the revalidate route, and `CDN_CACHE_SECONDS` raised.

## Later

- `/api/proxy-image` sends `CDN-Cache-Control: no-store`. The optimizer caches what it fetches from
  the proxy (the proxy sends `max-age=31536000`), so this does not hurt `/_next/image`, but letting a
  CDN cache them is a separate choice (images rarely change; the optimizer caches anyway).

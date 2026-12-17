import { getImageProps } from 'next/image';

import { proxyImage } from './proxyImage';

/**
 * `src` / `srcSet` for a plain <img>, sized for how it is shown (docs/architecture/performance.md).
 * CMS images come through /api/proxy-image at full size (an author photo 1024 px wide shown at
 * 24 px); this puts them through Next's image optimizer instead, which resizes, converts to a
 * modern format and caches. The <img> markup and styles stay as they are.
 *
 * SVGs, data URLs and local paths are returned as they were: they need no resizing.
 */
type Loading = { loading?: 'lazy' | 'eager'; decoding: 'async' };

const loadingOf = (lazy: boolean): Loading => ({
  loading: lazy ? 'lazy' : undefined,
  decoding: 'async',
});

const optimizable = (src: string) => src.startsWith('/api/proxy-image?');

/** An image shown at a fixed CSS width (an avatar, an icon, a logo): 1x and 2x versions. */
export function fixedImage(
  url: string | null | undefined,
  cssWidth: number,
  { lazy = true }: { lazy?: boolean } = {},
): { src: string; srcSet?: string } & Loading {
  const src = proxyImage(url);
  if (!optimizable(src)) return { src, ...loadingOf(lazy) };
  // The height only decides attributes this does not use; the srcSet depends on the width.
  const { props } = getImageProps({ src, alt: '', width: cssWidth, height: cssWidth });
  return { src: props.src, srcSet: props.srcSet, ...loadingOf(lazy) };
}

/** An image whose width follows the layout (content, promos): widths with `sizes`. */
export function fluidImage(
  url: string | null | undefined,
  sizes: string,
  { lazy = true }: { lazy?: boolean } = {},
): { src: string; srcSet?: string; sizes?: string } & Loading {
  const src = proxyImage(url);
  if (!optimizable(src)) return { src, ...loadingOf(lazy) };
  const { props } = getImageProps({ src, alt: '', fill: true, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes, ...loadingOf(lazy) };
}

import { Inter } from 'next/font/google';

/**
 * The CMS's one typeface, for Payload's screens and the studio alike. Loaded once (next/font
 * self-hosts it) and exposed as `--font-inter`: custom.scss and studio.css both read that.
 */
export const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

import { Fraunces, Be_Vietnam_Pro, Dancing_Script } from 'next/font/google';

/** Lapland theme type: Fraunces 600 (titles), Be Vietnam Pro 400 (body); labels/buttons use Fraunces 600 (font budget ≤120 KB). */
export const fraunces = Fraunces({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '600', variable: '--font-lp-title' });
export const beVietnam = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '400', variable: '--font-lp-body' });

/** the only handwriting left (12/2026): the hero headline, a pen-like cursive with Vietnamese diacritics */
export const script = Dancing_Script({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '700', variable: '--font-lp-script' });

export const laplandFontVars = `${fraunces.variable} ${beVietnam.variable} ${script.variable}`;

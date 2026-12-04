import { Fraunces, Be_Vietnam_Pro, Itim, Dancing_Script } from 'next/font/google';

/** Lapland theme type: Fraunces 600 (titles), Be Vietnam Pro 400 (body); labels/buttons use Fraunces 600 (font budget ≤120 KB), Itim (handwriting). */
export const fraunces = Fraunces({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '600', variable: '--font-lp-title' });
export const beVietnam = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '400', variable: '--font-lp-body' });
export const itim = Itim({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '400', variable: '--font-lp-hand' });

/** hero headline only: a pen-like cursive with Vietnamese diacritics */
export const script = Dancing_Script({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '700', variable: '--font-lp-script' });

export const laplandFontVars = `${fraunces.variable} ${beVietnam.variable} ${itim.variable} ${script.variable}`;

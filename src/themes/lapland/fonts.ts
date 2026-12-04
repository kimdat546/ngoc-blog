import { Fraunces, Be_Vietnam_Pro, Itim } from 'next/font/google';

/** Lapland theme type: Fraunces 600 (titles), Be Vietnam Pro 400/600 (body + small caps labels), Itim (handwriting). */
export const fraunces = Fraunces({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '600', variable: '--font-lp-title' });
export const beVietnam = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: ['400', '600'], variable: '--font-lp-body' });
export const itim = Itim({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '400', variable: '--font-lp-hand' });

export const laplandFontVars = `${fraunces.variable} ${beVietnam.variable} ${itim.variable}`;

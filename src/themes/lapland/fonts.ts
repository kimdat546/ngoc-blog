import { Fraunces, Be_Vietnam_Pro, Itim } from 'next/font/google';

/** Lapland theme type: Fraunces (titles), Be Vietnam Pro (body + small caps labels), Itim (handwriting). */
export const fraunces = Fraunces({ subsets: ['latin', 'vietnamese'], display: 'swap', variable: '--font-lp-title', axes: ['SOFT', 'WONK'] });
export const beVietnam = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: ['400', '500', '600'], variable: '--font-lp-body' });
export const itim = Itim({ subsets: ['latin', 'vietnamese'], display: 'swap', weight: '400', variable: '--font-lp-hand' });

export const laplandFontVars = `${fraunces.variable} ${beVietnam.variable} ${itim.variable}`;

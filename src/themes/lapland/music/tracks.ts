/** Public-domain USAF Band recordings (see public/audio/xmas/CREDITS.txt). `hue` tints the record label. */
export const TRACKS = [
  { title: 'Jingle Bells', src: '/audio/xmas/jingle.mp3', hue: 0 },
  { title: 'Silent Night', src: '/audio/xmas/silent.mp3', hue: 215 },
  { title: 'We Wish You a Merry Christmas', src: '/audio/xmas/wewish.mp3', hue: 40 },
  { title: 'Deck the Halls', src: '/audio/xmas/deck.mp3', hue: 125 },
  { title: 'O Christmas Tree', src: '/audio/xmas/tannen.mp3', hue: 155 },
  { title: 'Joy to the World', src: '/audio/xmas/joy.mp3', hue: 290 },
];

/**
 * Where the gramophone sits in each hero frame (frame px): on the left end of the bench, beside
 * Ngọc, away from the poodle. `cx` = horizontal centre, `bottom` = bench top, `h` = height.
 * Measured on the girl sprite (bench top at ~425/658 of its height).
 */
export const SPOT = {
  land: { cx: 1118, bottom: 1156, h: 205 },
  port: { cx: 245, bottom: 2049, h: 251 },
} as const;
/** Parallax depth of the girl/bench layer (hero/layout.ts DEPTH.girl). */
export const BENCH_DEPTH = 28;

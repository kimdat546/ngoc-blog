/**
 * Seasonal theme switch. `NEXT_PUBLIC_SEASONAL_THEME=christmas|none` wins;
 * unset → Christmas ("Một mùa đông ở Lapland") from 1 Dec to 6 Jan, Vietnam
 * time. Evaluated on the server at render/ISR time (pages revalidate every
 * 10 min) and in client components (same rule, same time zone).
 */
export type SeasonalTheme = 'christmas' | 'none';

const TZ = 'Asia/Ho_Chi_Minh';

/** { y, m (1-12), d, h (fractional hour) } in Vietnam time. */
export function vnParts(now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour + +p.minute / 60 };
}

export function seasonalTheme(now = new Date()): SeasonalTheme {
  const env = process.env.NEXT_PUBLIC_SEASONAL_THEME;
  if (env === 'christmas' || env === 'none') return env;
  const { m, d } = vnParts(now);
  return m === 12 || (m === 1 && d <= 6) ? 'christmas' : 'none';
}

export const isChristmas = (now?: Date) => seasonalTheme(now) === 'christmas';

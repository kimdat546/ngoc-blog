/** Fixed comment thread for the Christmas wishes wall (one per season; 1–6 Jan still belongs to last year's). */
export const WISH_PREFIX = 'xmas-wishes-';

export function wishThread(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: 'numeric' }).formatToParts(now);
  const y = +(parts.find((p) => p.type === 'year')?.value ?? now.getFullYear());
  const m = +(parts.find((p) => p.type === 'month')?.value ?? 12);
  return `${WISH_PREFIX}${m === 1 ? y - 1 : y}`;
}

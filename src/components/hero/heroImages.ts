/**
 * Hero art for the whole visit. Every painted layer that has loaded once stays
 * referenced here, so the browser can't evict it from its memory cache: coming
 * back to the homepage by client navigation shows the full painting at once,
 * without asking the network again (a slow or stalled revalidation used to
 * leave the hero as a flat blue box). Failed loads are retried with a pause.
 */
const kept = new Map<string, Promise<HTMLImageElement>>();
const RETRY_MS = [500, 1500, 4000, 9000];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function loadOnce(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => i.decode().then(() => res(i), () => res(i));
    i.onerror = () => rej(new Error(`image ${src}`));
    i.src = src;
  });
}

/** Load (or reuse) one hero image; rejects only after all retries failed. */
export function heroImage(src: string): Promise<HTMLImageElement> {
  const key = new URL(src, location.href).href;
  let p = kept.get(key);
  if (!p) {
    p = (async () => {
      for (const ms of RETRY_MS) {
        try { return await loadOnce(key); } catch { await wait(ms); }
      }
      return loadOnce(key);
    })();
    kept.set(key, p);
    p.catch(() => kept.delete(key)); // a later visit starts over
  }
  return p;
}

/**
 * Watch the DOM stage's <img>s: keep what loaded, retry what failed.
 * load/error don't bubble, so listen in the capture phase on the root (this also
 * covers images mounted later). Returns the cleanup.
 */
export function watchHeroImages(root: HTMLElement) {
  const tries = new WeakMap<HTMLImageElement, number>();
  const timers = new Set<number>();
  const ok = (img: HTMLImageElement) => {
    img.style.visibility = '';
    if (img.currentSrc) heroImage(img.currentSrc).catch(() => {});
  };
  const bad = (img: HTMLImageElement) => {
    img.style.visibility = 'hidden'; // no broken-image box while waiting
    const n = tries.get(img) ?? 0;
    if (n >= RETRY_MS.length) return;
    tries.set(img, n + 1);
    const t = window.setTimeout(() => {
      timers.delete(t);
      img.src = img.src; // makes the browser pick and load the source again
    }, RETRY_MS[n]);
    timers.add(t);
  };
  const on = (e: Event) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    if (e.type === 'load') ok(e.target); else bad(e.target);
  };
  root.addEventListener('load', on, true);
  root.addEventListener('error', on, true);
  // images settled before hydration
  root.querySelectorAll('img').forEach((img) => {
    if (!img.complete || !img.currentSrc) return;
    if (img.naturalWidth) ok(img); else bad(img);
  });
  return () => {
    root.removeEventListener('load', on, true);
    root.removeEventListener('error', on, true);
    timers.forEach((t) => clearTimeout(t));
  };
}

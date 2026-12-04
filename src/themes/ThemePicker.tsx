'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { THEMES, THEME_COOKIE, THEME_INFO, THEME_STORAGE_KEY, defaultTheme, isTheme, type ThemeId } from './registry';

type Choice = ThemeId | 'auto';

function readChoice(): Choice {
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  return m && isTheme(m[1]) ? m[1] : 'auto';
}

/** Save the reader's choice (cookie for the server/middleware, localStorage as a backup) and reload into it. */
function choose(choice: Choice) {
  try {
    if (choice === 'auto') {
      document.cookie = `${THEME_COOKIE}=; path=/; max-age=0; samesite=lax`;
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      document.cookie = `${THEME_COOKIE}=${choice}; path=/; max-age=31536000; samesite=lax`;
      localStorage.setItem(THEME_STORAGE_KEY, choice);
    }
  } catch {}
  const url = new URL(location.href);
  url.searchParams.delete('theme'); // a ?theme= preview would override the choice
  location.replace(url.toString());
}

/**
 * Header theme menu ("Giao diện"). Each theme's header renders it with its own
 * classes: `buttonClassName` for the trigger, `panelClassName` for the menu sheet.
 */
export default function ThemePicker({
  current,
  buttonClassName = '',
  panelClassName = '',
  itemClassName = '',
  align = 'right',
}: {
  current: ThemeId;
  buttonClassName?: string;
  panelClassName?: string;
  itemClassName?: string;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>('auto');
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  useEffect(() => setChoice(readChoice()), []);

  useEffect(() => {
    if (!open) return;
    const sel = Math.max(0, choice === 'auto' ? 0 : THEMES.indexOf(choice) + 1);
    items.current[sel]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, choice]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>('button[aria-haspopup]')?.focus();
      return;
    }
    if (!open || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const list = items.current.filter(Boolean) as HTMLButtonElement[];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    const n = list.length;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    list[next]?.focus();
  };

  const seasonal = THEME_INFO[defaultTheme()];
  const options: { value: Choice; icon: string; label: string; note: string }[] = [
    { value: 'auto', icon: '🍂', label: 'Theo mùa', note: `tự đổi, bây giờ là ${seasonal.label}` },
    ...THEMES.map((t) => ({ value: t, ...THEME_INFO[t] })),
  ];

  return (
    <div ref={root} className="theme-picker relative" onKeyDown={onKey}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-label={`Đổi giao diện (đang dùng: ${THEME_INFO[current].label})`}
        title="Đổi giao diện"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 ${buttonClassName}`}
      >
        <span aria-hidden="true" className="text-[1.15em] leading-none">{THEME_INFO[current].icon}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className={`size-2.5 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>
      {open && (
        // Positioned wrapper: theme panel classes (.fr-panel, .sheet) set their own `position`.
        <div className={`absolute top-full z-[60] mt-2 w-64 max-w-[calc(100vw-1.5rem)] ${align === 'right' ? 'right-0' : 'left-0'}`}>
        <div id={`${id}-menu`} role="menu" aria-label="Giao diện" className={`theme-picker-panel ${panelClassName}`}>
          <p className="theme-picker-title px-4 pb-1 pt-3 text-sm opacity-75" aria-hidden="true">Giao diện</p>
          {options.map((o, i) => {
            const checked = o.value === choice;
            return (
              <button
                key={o.value}
                ref={(el) => {
                  items.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                onClick={() => {
                  setOpen(false);
                  if (o.value !== choice || (o.value !== 'auto' && o.value !== current)) choose(o.value);
                }}
                className={`flex w-full items-center gap-3 px-4 py-2 text-left outline-none focus-visible:bg-black/5 hover:bg-black/5 ${checked ? 'font-semibold' : ''} ${itemClassName}`}
              >
                <span aria-hidden="true" className="w-6 text-center text-lg">{o.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block leading-tight">{o.label}</span>
                  <span className="block text-xs font-normal opacity-70">{o.note}</span>
                </span>
                <span aria-hidden="true" className="w-4 text-center">{checked ? '✓' : ''}</span>
              </button>
            );
          })}
          <div className="pb-2" />
        </div>
        </div>
      )}
    </div>
  );
}

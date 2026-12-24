'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePathname } from '@/themes/usePathname';
import { FiChevronDown } from 'react-icons/fi';
import type { MenuCategory } from '@/lib/categoryData';
import { LaplandMark } from '../Logo';
import ThemePicker from '@/themes/ThemePicker';

/** Lapland header: white over the hero, snow-paper bar once scrolled / on other pages. */
export default function LaplandHeader({ menuCategories }: { menuCategories: MenuCategory[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 50);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (pathname === '/' && window.location.hash) {
      const id = window.location.hash.slice(1);
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [pathname]);

  const go = (id: string) => {
    setOpen(false);
    if (pathname !== '/') { router.push(`/#${id}`); return; }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const over = pathname === '/' && !scrolled && !open;
  const item = `lp-nav-item ${over ? 'is-over' : ''}`;

  return (
    <header className={`lp-header ${over ? 'is-over' : 'is-solid'}`}>
      <nav className="container mx-auto px-5 sm:px-6 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="My Forest Blog, trang chủ">
          <LaplandMark className="w-10 h-10" mono={over} />
          <span className="lp-brand">My Forest Blog</span>
        </Link>

        <div className="hidden xl:flex items-center gap-7">
          <button onClick={() => go('hero')} className={item}>Trang chủ</button>
          <button onClick={() => go('about')} className={item}>Về Ngọc</button>
          {menuCategories.map((cat) =>
            cat.children.length === 0 ? (
              <Link key={cat.id} href={`/category/${cat.slug}`} className={`${item} whitespace-nowrap`}>{cat.name}</Link>
            ) : (
              <div key={cat.id} className="relative group">
                <Link href={`/category/${cat.slug}`} aria-haspopup="true" className={`${item} whitespace-nowrap inline-flex items-center gap-1`}>
                  {cat.name}
                  <FiChevronDown className="text-sm transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
                </Link>
                <div className="absolute left-1/2 top-full -translate-x-1/2 pt-3 invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200">
                  <div className="lp-dropdown">
                    <Link href={`/category/${cat.slug}`} className="lp-dropdown-item">Tất cả bài viết</Link>
                    <div className="my-1 mx-4 h-px bg-glacier/50" />
                    {cat.children.map((c) => (
                      <Link key={c.id} href={`/category/${c.slug}`} className="lp-dropdown-item">{c.name}</Link>
                    ))}
                  </div>
                </div>
              </div>
            ),
          )}
          <button onClick={() => go('blog')} className={item}>Bài mới</button>
          <button onClick={() => go('wishes')} className={item}>Lời chúc</button>
          <Link href="/thong-diep-hom-nay" className={`${item} whitespace-nowrap`}>✦ Thông điệp hôm nay</Link>
        </div>

        <div className="flex shrink-0 items-center gap-2">
        <Link href="/posts" className="hidden xl:inline-flex lp-btn lp-btn-red lp-btn-sm">Tất cả bài</Link>
        <ThemePicker current="christmas" buttonClassName={`${item} rounded-full px-2 py-1`} panelClassName="lp-dropdown lp-theme-panel" />

        <button onClick={() => setOpen(!open)} className={`xl:hidden ${item}`} aria-label="Mở menu" aria-expanded={open}>
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {open ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
        </div>
      </nav>

      {open && (
        <div className="xl:hidden lp-mobile-menu">
          <div className="container mx-auto px-6 py-4 flex flex-col gap-4">
            <button onClick={() => go('hero')} className="lp-nav-item text-left">Trang chủ</button>
            <button onClick={() => go('about')} className="lp-nav-item text-left">Về Ngọc</button>
            {menuCategories.map((cat) => (
              <div key={cat.id} className="flex flex-col gap-3">
                <Link href={`/category/${cat.slug}`} onClick={() => setOpen(false)} className="lp-nav-item">{cat.name}</Link>
                {cat.children.length > 0 && (
                  <div className="flex flex-col gap-3 pl-4 border-l border-glacier">
                    {cat.children.map((c) => (
                      <Link key={c.id} href={`/category/${c.slug}`} onClick={() => setOpen(false)} className="lp-nav-item text-sm">{c.name}</Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <button onClick={() => go('blog')} className="lp-nav-item text-left">Bài mới</button>
            <button onClick={() => go('wishes')} className="lp-nav-item text-left">Lời chúc</button>
            <Link href="/thong-diep-hom-nay" onClick={() => setOpen(false)} className="lp-nav-item">✦ Thông điệp hôm nay</Link>
            <Link href="/posts" onClick={() => setOpen(false)} className="lp-btn lp-btn-red text-center">Tất cả bài</Link>
          </div>
        </div>
      )}
    </header>
  );
}

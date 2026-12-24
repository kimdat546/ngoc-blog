'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from '@/themes/usePathname';
import { FiChevronDown } from 'react-icons/fi';
import type { MenuCategory } from '@/lib/categoryData';
import { ABOUT_HREF } from '@/lib/siteConfig';
import ThemePicker from '@/themes/ThemePicker';

// Menu categories are fetched on the server (root layout) so they're in the HTML.
// Full menu from lg (1024px) up; below that a sketchbook drawer (no overflow at 768px).
export default function Header({ menuCategories }: { menuCategories: MenuCategory[] }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const isHome = pathname === '/';
  const overHero = isHome && !isScrolled && !open;
  const text = overHero ? 'text-cream [text-shadow:0_1px_6px_rgba(0,0,0,0.7)]' : 'text-page';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const current = (href: string) => (isActive(href) ? ('page' as const) : undefined);
  const linkCls = (href: string) =>
    `relative whitespace-nowrap px-1 py-1 transition-colors duration-500 ${text} ${
      isActive(href) ? 'fr-nav-on' : 'fr-nav'
    }`;

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-[background-color,box-shadow] duration-700 ${
        overHero ? 'bg-gradient-to-b from-black/40 to-transparent' : 'fr-header'
      }`}
    >
      <nav className="container mx-auto flex items-center justify-between gap-4 px-5 py-3 sm:px-6" aria-label="Điều hướng chính">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Image src="/logo.svg" alt="" width={36} height={36} className={`size-9 ${overHero ? 'fr-logo-light' : ''}`} />
          <span className={`text-lg font-semibold leading-tight ${text}`}>
            My Forest Blog
          </span>
        </Link>

        <div className="hidden items-center gap-5 lg:flex xl:gap-7">
          <Link href="/" aria-current={current('/')} className={linkCls('/')}>Trang chủ</Link>
          <Link href="/posts" aria-current={current('/posts')} className={linkCls('/posts')}>Bài viết</Link>
          {menuCategories.map((cat) =>
            cat.children.length === 0 ? (
              <Link key={cat.id} href={`/category/${cat.slug}`} aria-current={current(`/category/${cat.slug}`)} className={linkCls(`/category/${cat.slug}`)}>
                {cat.name}
              </Link>
            ) : (
              <div key={cat.id} className="group relative">
                <Link href={`/category/${cat.slug}`} aria-haspopup="true" className={`${linkCls(`/category/${cat.slug}`)} inline-flex items-center gap-1`}>
                  {cat.name}
                  <FiChevronDown className="text-sm transition-transform duration-300 group-hover:rotate-180 group-focus-within:rotate-180" />
                </Link>
                <div className="invisible absolute left-1/2 top-full -translate-x-1/2 translate-y-1 pt-3 opacity-0 transition-all duration-300 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  <div className="fr-panel min-w-52 py-3">
                    <Link href={`/category/${cat.slug}`} className="block px-5 py-1.5 text-sm text-ink fr-menu-link">
                      Tất cả bài trong “{cat.name}”
                    </Link>
                    <div className="mx-5 my-1 border-t border-dashed border-sage/60" />
                    {cat.children.map((child) => (
                      <Link key={child.id} href={`/category/${child.slug}`} className="block whitespace-nowrap px-5 py-1.5 text-sm text-ink fr-menu-link">
                        {child.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
          <Link href={ABOUT_HREF} aria-current={current('/about')} className={linkCls('/about')}>Về mình</Link>
          <Link href="/thong-diep-hom-nay" aria-current={current('/thong-diep-hom-nay')} className={linkCls('/thong-diep-hom-nay')}>✦ Thông điệp hôm nay</Link>
        </div>

        <div className="flex shrink-0 items-center gap-1">
        <ThemePicker
          current="forest"
          buttonClassName={`rounded-full px-2.5 py-1.5 transition-colors duration-500 hover:bg-black/5 ${text}`}
          panelClassName="fr-panel text-ink text-lg"
        />
        <button
          onClick={() => setOpen(!open)}
          className={`lg:hidden inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-lg ${text}`}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          <svg className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
            {open ? <path d="M6 18L18 6M6 6l12 12" /> : <path d="M4 7c5-1 11 1 16 0M4 12c6 1 10-1 16 0M4 17c5-1 11 1 16 0" />}
          </svg>
          {open ? 'Đóng' : 'Mục lục'}
        </button>
        </div>
      </nav>

      {open && (
        <div id="mobile-menu" className="lg:hidden px-4 pb-5">
          <div className="fr-panel mx-auto max-w-md px-6 pb-6 pt-5">
            <p className="text-xl font-semibold text-ink">Mục lục</p>
            <ul className="mt-2 space-y-1 text-lg text-ink">
              <li><Link href="/" className="block py-1">Trang chủ</Link></li>
              <li><Link href="/posts" className="block py-1">Tất cả bài viết</Link></li>
              {menuCategories.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/category/${cat.slug}`} className="block py-1">{cat.name}</Link>
                  {cat.children.length > 0 && (
                    <ul className="mb-1 ml-3 border-l border-dashed border-sage/60 pl-3 text-base">
                      {cat.children.map((child) => (
                        <li key={child.id}>
                          <Link href={`/category/${child.slug}`} className="block py-1 text-ink">{child.name}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              <li><Link href={ABOUT_HREF} className="block py-1">Về mình</Link></li>
              <li><Link href="/thong-diep-hom-nay" className="block py-1">✦ Thông điệp hôm nay</Link></li>
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}

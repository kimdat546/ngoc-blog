'use client';

import { usePathname as useNextPathname } from 'next/navigation';
import { THEMES } from './registry';

const PREFIX = new RegExp(`^/(${THEMES.join('|')})(?=/|$)`);

/**
 * The visible URL path. Pages are rendered under the hidden /<theme> segment
 * (src/middleware.ts rewrite), so Next's usePathname() can return "/forest/posts"
 * for "/posts"; strip the segment so headers can match links.
 */
export function usePathname(): string {
  const p = useNextPathname() ?? '/';
  return p.replace(PREFIX, '') || '/';
}

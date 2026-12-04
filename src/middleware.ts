import { NextResponse, type NextRequest } from "next/server";
import { THEME_COOKIE, isTheme, resolveTheme } from "@/themes/registry";

/*
 * Theme routing that keeps every page static (ISR) and flash-free:
 * pages live under the hidden segment src/app/[theme]/ and are prebuilt for each
 * theme. Here we only pick the theme (cookie > season > default) and rewrite
 * /posts → /forest/posts etc. — the URL in the browser never changes, the HTML
 * already has the right theme, and pages never read cookies themselves.
 */
export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const preview = searchParams.get("theme");
  const theme = isTheme(preview) ? preview : resolveTheme(req.cookies.get(THEME_COOKIE)?.value);
  const url = req.nextUrl.clone();
  url.pathname = `/${theme}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Everything except API routes, Next internals, the forest edge masks and files with an extension.
  matcher: ["/((?!api/|_next/|art/|.*\\.[a-zA-Z0-9]+$).*)"],
};

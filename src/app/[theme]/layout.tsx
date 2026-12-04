import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_URL } from "@/lib/site";
import "../globals.css";
import { getMenuCategories } from "@/lib/categoryData";
import { THEMES, THEME_COOKIE, THEME_STORAGE_KEY, isTheme, type ThemeId } from "@/themes/registry";
import { Header as ForestHeader, MotionGate } from "@/themes/forest";
import LadakhHeader from "@/themes/ladakh/components/Header";
import LaplandHeader from "@/themes/lapland/layout/LaplandHeader";
import Gramophone from "@/themes/lapland/music/Gramophone";
import { laplandFontVars } from "@/themes/lapland/fonts";

// Root layout of every page. [theme] is a hidden segment filled in by src/middleware.ts,
// so each page is prebuilt once per theme and stays static (ISR).
// No dynamicParams=false here: it would also apply to /post/[slug] and /category/[slug]
// (fallback:false on Vercel), 404ing posts published after the build and legacy
// /post/<sys.id> redirects. Unknown themes are rejected by the isTheme() guard below.
export function generateStaticParams() {
  return THEMES.map((theme) => ({ theme }));
}

// Runs before paint: day/night tone from real Asia/Ho_Chi_Minh time (?t=HH:MM to preview,
// same as the hero) + remembered reading mode. Also restores a theme choice kept only in
// localStorage (cookie cleared/expired) by re-setting the cookie and reloading once.
const TONE_SCRIPT = `(function(){try{var d=document.documentElement,q=new URLSearchParams(location.search).get("t"),h,m=0;if(q&&/^\\d{1,2}(:\\d{2})?$/.test(q)){q=q.split(":");h=+q[0];m=+(q[1]||0)}else{q=new Intl.DateTimeFormat("en-GB",{hour:"numeric",minute:"numeric",hourCycle:"h23",timeZone:"Asia/Ho_Chi_Minh"}).format(new Date()).split(":");h=+q[0];m=+q[1]}d.dataset.tod=(h>=18||h<6)?"night":"day";var x=h*60+m;d.dataset.sky=(h>=18||h<6)?"night":(x>=990||x<405)?"golden":"day";if(localStorage.getItem("quiet")==="1"&&d.dataset.theme!=="christmas")d.dataset.quiet="1";var s=localStorage.getItem("${THEME_STORAGE_KEY}"),c=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/);if(c&&!s)localStorage.setItem("${THEME_STORAGE_KEY}",c[1]);if(s&&!c&&/^(${THEMES.join("|")})$/.test(s)&&!sessionStorage.getItem("theme-sync")){sessionStorage.setItem("theme-sync","1");document.cookie="${THEME_COOKIE}="+s+"; path=/; max-age=31536000; samesite=lax";if(s!==d.dataset.theme){d.style.visibility="hidden";location.reload()}}}catch(e){}})()`;

const DESCRIPTION =
  "Góc nhỏ của Ngọc: những câu chuyện chậm rãi về gió, trăng, hoa tử đằng, những chuyến đi và hành trình thương lấy chính mình.";
const TITLES: Record<ThemeId, string> = {
  forest: "My Forest Blog — sổ tay trong rừng của Ngọc",
  ladakh: "My Forest Blog — nhật ký trên đường của Ngọc",
  christmas: "My Forest Blog — Giáng sinh an lành",
};

export async function generateMetadata({ params }: { params: Promise<{ theme: string }> }): Promise<Metadata> {
  const { theme } = await params;
  const title = TITLES[isTheme(theme) ? theme : "forest"];
  const description =
    theme === "christmas" ? "Mùa Giáng sinh ở My Forest Blog: chuyện nhỏ, ảnh đẹp và những đêm tuyết rơi bên căn nhà gỗ." : DESCRIPTION;
  const icons: Metadata["icons"] =
    theme === "christmas"
      ? { icon: [{ url: "/lapland/icon.svg", type: "image/svg+xml" }, { url: "/lapland/favicon.ico", sizes: "48x48" }], apple: "/lapland/apple-icon.png" }
      : theme === "ladakh"
        ? { icon: [{ url: "/ladakh/icon.svg", type: "image/svg+xml" }], apple: "/ladakh/apple-icon.png" }
        : undefined;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: "%s | My Forest Blog" },
    description,
    keywords: "blog cá nhân, nhật ký, chữa lành, du lịch, Đà Lạt, tử đằng, Lungta, Ngọc",
    openGraph: { siteName: "My Forest Blog", locale: "vi_VN", type: "website", title, description },
    twitter: { title, description },
    icons,
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ theme: string }> }>) {
  const { theme } = await params;
  if (!isTheme(theme)) notFound();
  const menu = await getMenuCategories();
  const xmas = theme === "christmas";

  return (
    <html lang="vi" data-theme={theme} className={xmas ? laplandFontVars : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TONE_SCRIPT }} />
        {/* the Christmas theme uses its own next/font families, no render-blocking Google CSS */}
        {!xmas && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link href="https://fonts.googleapis.com/css2?family=Patrick+Hand&family=Source+Serif+4:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
          </>
        )}
        <link href="https://resource.trickle.so/vendor_lib/unpkg/lucide-static@0.516.0/font/lucide.css" rel="stylesheet" />
      </head>
      <body className={theme === "forest" ? "paper forest antialiased" : theme === "ladakh" ? "paper antialiased" : "antialiased"}>
        {theme === "forest" && <ForestHeader menuCategories={menu} />}
        {theme === "ladakh" && <LadakhHeader menuCategories={menu} />}
        {xmas && <LaplandHeader menuCategories={menu} />}
        {children}
        {theme === "forest" && <MotionGate />}
        {xmas && <Gramophone />}
      </body>
    </html>
  );
}

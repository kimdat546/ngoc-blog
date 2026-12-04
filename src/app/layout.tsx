import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import Header from "@/components/Header";
import { getMenuCategories } from "@/lib/categoryData";
import { isChristmas } from "@/lib/seasonalTheme";
import LaplandHeader from "@/themes/lapland/layout/LaplandHeader";
import Gramophone from "@/themes/lapland/music/Gramophone";
import { laplandFontVars } from "@/themes/lapland/fonts";

const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "My Personal Forest Blog - Stories, Articles & Adventures",
    template: "%s | My Forest Blog",
  },
  description: "Personal blog sharing my stories, articles, and adventures inspired by nature and magical experiences",
  keywords: "personal blog, stories, articles, nature writing, forest tales, adventures",
  openGraph: {
    siteName: "My Forest Blog",
    locale: "vi_VN",
    type: "website",
    title: "My Personal Forest Blog - Stories, Articles & Adventures",
    description: "Personal blog sharing my stories, articles, and adventures inspired by nature and magical experiences",
  },
  twitter: {
    title: "My Personal Forest Blog - Stories, Articles & Adventures",
    description: "Personal blog sharing my stories, articles, and adventures inspired by nature and magical experiences",
  },
};

// Seasonal Christmas theme (1/12–6/1): own favicon + description.
export async function generateMetadata(): Promise<Metadata> {
  if (!isChristmas()) return baseMetadata;
  return {
    ...baseMetadata,
    description: "Mùa Giáng sinh ở My Forest Blog: chuyện nhỏ, ảnh đẹp và những đêm tuyết rơi bên căn nhà gỗ.",
    icons: {
      icon: [{ url: "/lapland/icon.svg", type: "image/svg+xml" }, { url: "/lapland/favicon.ico", sizes: "48x48" }],
      apple: "/lapland/apple-icon.png",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const xmas = isChristmas();
  return (
    <html lang="vi" data-theme={xmas ? "lapland" : undefined} className={xmas ? laplandFontVars : undefined}>
      <head>
        {/* the Lapland theme uses its own next/font families, no render-blocking Google CSS */}
        {!xmas && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
          </>
        )}
        <link href="https://resource.trickle.so/vendor_lib/unpkg/lucide-static@0.516.0/font/lucide.css" rel="stylesheet" />
      </head>
      <body className="antialiased">
        {xmas ? (
          <LaplandHeader menuCategories={await getMenuCategories()} />
        ) : (
          <Header menuCategories={await getMenuCategories()} />
        )}
        {children}
        {xmas && <Gramophone />}
      </body>
    </html>
  );
}

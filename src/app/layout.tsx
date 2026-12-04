import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";
import { Header, MotionGate } from "@/themes/forest";
import { getMenuCategories } from "@/lib/categoryData";

// Runs before paint: day/night tone from real Asia/Ho_Chi_Minh time (?t=HH:MM to
// preview, same as the hero) + remembered reading mode. Client-side, so pages stay static.
const TONE_SCRIPT = `(function(){try{var d=document.documentElement,q=new URLSearchParams(location.search).get("t"),h,m=0;if(q&&/^\\d{1,2}(:\\d{2})?$/.test(q)){q=q.split(":");h=+q[0];m=+(q[1]||0)}else{q=new Intl.DateTimeFormat("en-GB",{hour:"numeric",minute:"numeric",hourCycle:"h23",timeZone:"Asia/Ho_Chi_Minh"}).format(new Date()).split(":");h=+q[0];m=+q[1]}d.dataset.tod=(h>=18||h<6)?"night":"day";var x=h*60+m;d.dataset.sky=(h>=18||h<6)?"night":(x>=990||x<405)?"golden":"day";if(localStorage.getItem("quiet")==="1")d.dataset.quiet="1"}catch(e){}})()`;

const TITLE = "My Forest Blog — sổ tay trong rừng của Ngọc";
const DESCRIPTION =
  "Góc nhỏ của Ngọc: những câu chuyện chậm rãi về gió, trăng, hoa tử đằng, những chuyến đi và hành trình thương lấy chính mình.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | My Forest Blog" },
  description: DESCRIPTION,
  keywords: "blog cá nhân, nhật ký, chữa lành, du lịch, Đà Lạt, tử đằng, Lungta, Ngọc",
  openGraph: { siteName: "My Forest Blog", locale: "vi_VN", type: "website", title: TITLE, description: DESCRIPTION },
  twitter: { title: TITLE, description: DESCRIPTION },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TONE_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Patrick+Hand&family=Source+Serif+4:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://resource.trickle.so/vendor_lib/unpkg/lucide-static@0.516.0/font/lucide.css" rel="stylesheet" />
      </head>
      <body className="paper forest antialiased">
        <Header menuCategories={await getMenuCategories()} />
        {children}
        <MotionGate />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutPage, Footer } from "@/themes/forest";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";

// About — version B: a full page. Toggle with NEXT_PUBLIC_ABOUT_MODE (see src/lib/siteConfig.ts).
export const metadata: Metadata = {
  title: "Về mình",
  description: "Đôi dòng về Ngọc và khu rừng nhỏ My Forest Blog: chậm rãi, dịu dàng, yêu trăng sao, tử đằng, gió và matcha.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  if (!SHOW_ABOUT_PAGE) notFound();
  return (
    <div className="min-h-screen">
      <AboutPage />
      <Footer />
    </div>
  );
}

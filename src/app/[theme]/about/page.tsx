import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import LadakhAbout from "@/themes/ladakh/views/AboutPage";
import { AboutPage, Footer } from "@/themes/forest";
import { SHOW_ABOUT_PAGE } from "@/lib/siteConfig";

// About — version B: a full page. Toggle with NEXT_PUBLIC_ABOUT_MODE (see src/lib/siteConfig.ts).
export const metadata: Metadata = {
  title: "Về mình",
  description: "Đôi dòng về Ngọc và khu rừng nhỏ My Forest Blog: chậm rãi, dịu dàng, yêu trăng sao, tử đằng, gió và matcha.",
  alternates: { canonical: "/about" },
};

export default async function Page({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  if (!SHOW_ABOUT_PAGE) notFound();
  // Christmas has no about page of its own: "Về Ngọc" is the wreath section on the homepage.
  if (theme === "christmas") redirect("/#about");
  if (theme === "ladakh") return <LadakhAbout />;
  return (
    <div className="min-h-screen">
      <AboutPage />
      <Footer />
    </div>
  );
}

import type { Metadata } from "next";
import MessagesApp from "@/components/messages/MessagesApp";
import { Footer } from "@/themes/forest";
import LadakhFooter from "@/themes/ladakh/components/Footer";
import Snowfall from "@/themes/lapland/home/Snowfall";
import LaplandFooter from "@/themes/lapland/layout/LaplandFooter";

const title = "Thông điệp hôm nay";
const description = "Chọn một bộ bài, tĩnh lại một chút, rồi để thông điệp tìm đến bạn.";
const url = "/thong-diep-hom-nay";

export const metadata: Metadata = { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };

// The layout's menu comes from Contentful, so refresh like the other pages.
export const revalidate = 600;

export default async function MessagesPage({ params }: { params: Promise<{ theme: string }> }) {
  const { theme } = await params;
  return (
    <>
      <main className="relative overflow-hidden">
        {theme === "christmas" && <Snowfall n={16} />}
        <MessagesApp />
      </main>
      {theme === "christmas" ? <LaplandFooter /> : theme === "ladakh" ? <LadakhFooter /> : <Footer />}
    </>
  );
}

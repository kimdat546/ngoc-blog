import { Footer, NotFoundView } from "@/themes/forest";

export const metadata = { title: "Lạc đường rồi" };

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <NotFoundView />
      <Footer />
    </div>
  );
}

import { notFound } from "next/navigation";

// Unknown URLs inside a theme render [theme]/not-found.tsx with the theme's header/footer.
export default function CatchAll() {
  notFound();
}

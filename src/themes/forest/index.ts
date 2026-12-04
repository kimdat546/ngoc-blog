// Theme "Khu rừng" (forest): the hero's world continued below it.
// App routes keep data fetching / metadata / SEO and render these views, so another
// theme can be swapped in by changing the imports in src/app (and the CSS import in globals.css).
export { default as Header } from "./components/Header";
export { default as MotionGate } from "./components/MotionGate";
export { default as Footer } from "./views/Footer";
export { LatestPosts, CategoriesScene, AboutScene } from "./views/Home";
export { default as PostsBrowser } from "./views/PostsBrowser";
export { default as CategoryView } from "./views/CategoryView";
export { default as AboutPage } from "./views/AboutPage";
export { default as NotFoundView } from "./views/NotFoundView";
// PostView is imported from "@/themes/forest/views/PostView" directly, so the post body (galleries, lightbox CSS) stays out of other pages.

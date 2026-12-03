// Which "About" version(s) are live:
//  - "both"   (default): short About on the homepage (A) + full /about page (B)
//  - "inline": only the homepage About; /about returns 404 and menu links to /#about
//  - "page":   only /about; the homepage shows no About section
// Override per deploy with NEXT_PUBLIC_ABOUT_MODE.
export type AboutMode = "both" | "inline" | "page";
const raw = process.env.NEXT_PUBLIC_ABOUT_MODE;
export const ABOUT_MODE: AboutMode = raw === "inline" || raw === "page" ? raw : "both";
export const SHOW_ABOUT_INLINE = ABOUT_MODE !== "page";
export const SHOW_ABOUT_PAGE = ABOUT_MODE !== "inline";
export const ABOUT_HREF = SHOW_ABOUT_PAGE ? "/about" : "/#about";

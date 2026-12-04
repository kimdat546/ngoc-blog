# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal nature-themed blog ("My Forest Blog") built with Next.js 15 (App Router), React 19, TypeScript, and Tailwind CSS v4. Content is sourced from Contentful CMS; comments (Cloudflare D1) and notification emails (Cloudflare Email Routing) go through a Worker. Deployed on Vercel at https://ngocmyforestblog.vercel.app/.

## Development Commands

- `npm run dev` — Next dev server with Turbopack (http://localhost:3000)
- `npm run build` — Production build with Turbopack
- `npm start` — Run production server

No test runner, linter, or formatter is configured in `package.json`.

Comments Worker (run from `workers/comments/`, uses the globally available `npx wrangler`):

- `npx wrangler deploy` — deploy the Worker
- `npx wrangler d1 migrations apply ngoc-blog-comments --remote` — apply SQL in `migrations/`
- `npx wrangler secret put <NAME>` — set `API_SECRET` / `TURNSTILE_SECRET` / `NOTIFY_TO`
- `npx wrangler types` — regenerate `worker-configuration.d.ts` after changing `wrangler.jsonc`

## Environment

Copy `.env.example` → `.env.local`. Variables (also needed in Vercel):

- `NEXT_PUBLIC_CONTENTFUL_SPACE_ID`, `NEXT_PUBLIC_CONTENTFUL_ACCESS_TOKEN` — read in `src/lib/contentful.ts`. Without them, all data fetches return empty arrays (errors are caught and logged, not thrown).
- `COMMENTS_API_URL`, `COMMENTS_API_SECRET` — server-only; where the blog Worker lives and the shared bearer secret (must equal the Worker's `API_SECRET`). Used for both comments and notification emails.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — Cloudflare Turnstile widget on the comment form. If unset, the widget isn't rendered and comments can't be submitted.
- `REVALIDATE_SECRET` — shared with the Contentful webhook that calls `/api/revalidate` (header `x-revalidate-secret`).
- `NEXT_PUBLIC_SITE_URL` (optional) — defaults to the Vercel URL (`src/lib/site.ts`); used for `metadataBase`, sitemap/robots, JSON-LD and links in emails.

## Architecture

### Content pipeline (Contentful → BlogPost)

All blog data flows through `src/lib/blogData.ts`, which wraps the Contentful Delivery client from `src/lib/contentful.ts`. Key points:

- Contentful content types: `blogPost` (fields: title, slug, excerpt [rich text], content [rich text], category [reference], publishDate, readTime, featuredImage) and `category` (name, slug, parent [reference to category], showInMenu, menuOrder).
- `transformContentfulPost()` flattens a Contentful entry into the local `BlogPost` interface. It keeps **both** the plain-text version (`excerpt`, `content` via `documentToPlainTextString`) and the original rich-text `Document` (`excerptRichText`, `contentRichText`) so pages can render either.
- Featured image URLs come back protocol-relative from Contentful; the transform prepends `https:`.
- `featured` is currently hardcoded to `false` — there is no "featured" field in the CMS yet. `getFeaturedPosts()` just returns the 3 most recent posts.
- All fetch helpers swallow errors and return `[]`/`null` rather than throwing. Callers don't need try/catch but also won't distinguish "no posts" from "Contentful is down."
- `getBlogPosts`, `getPostBySlug`, `getPostById`, `getCategories` are wrapped in React `cache()` so repeated calls in one render (layout + page + `generateMetadata`) hit Contentful once. `getRelatedPosts(post)` queries only same-category posts.
- Client components get `PostSummary` objects (`toPostSummary`), not full `BlogPost`s, to keep rich-text documents out of the client payload. `/posts` passes a lowercased `searchText` (title + excerpt + content) for search.
- Categories (`src/lib/categoryData.ts`) are parent/child. `getMenuCategories()` returns top-level categories with `showInMenu`, sorted by `menuOrder`, each with its `children`.

When rendering post bodies, prefer the `*RichText` fields with `@contentful/rich-text-react-renderer`, not the plain-text strings. The post page's renderer handles embedded Contentful video (`ScrollAutoplayVideo`) / audio and turns bare YouTube links (link text == URL) into `YouTubeEmbed`.

### Routing, rendering & caching

All data is fetched on the server so content is in the HTML (SEO). Contentful uses axios, not `fetch`, so caching is done with route-level ISR: pages export `revalidate = 600` (10 min) and `/post/[slug]` + `/category/[slug]` prebuild every slug via `generateStaticParams` (new slugs render on first visit). Don't read `searchParams`/headers in these pages or they become dynamic.

- `layout.tsx` — renders `Header` with `getMenuCategories()` for every page (pages don't render `Header` themselves; they still render `Footer`). `lang="vi"`, title template `%s | My Forest Blog`.
- `/` — `src/app/page.tsx`: Hero → `LatestPosts` (featured + 3) → `CategoriesScene` → `AboutScene` (version A) → `Footer`. No contact form.
- `/about` — About version B (full page). `NEXT_PUBLIC_ABOUT_MODE` = `both` (default) | `inline` (only homepage A, /about 404) | `page` (only /about), see `src/lib/siteConfig.ts`.
- `/posts` — server page with metadata; `PostsBrowser` (client) does filtering/search. `?category=<slug>` is read on the client (keeps the page static) and kept in sync with `history.replaceState`.
- `/post/[slug]` — looked up with `getPostBySlug`. Legacy `/post/<contentful sys.id>` URLs (22-char base62) are 308-redirected to the slug URL. `generateMetadata` for SEO/OG, `BlogPosting` JSON-LD, then `PostDisclaimer` + `CommentSection` + related posts.
- `/category/[slug]` — posts in the category and all its child categories; child categories link back to the parent.
- `/sitemap.xml`, `/robots.txt` — `src/app/sitemap.ts` / `robots.ts`. Robots disallows `/api/` and the example pages `/dev-gallery`, `/dev-preview` (also `noindex`).
- `/api/revalidate` — POST from a Contentful webhook (header `x-revalidate-secret`) → `revalidatePath("/", "layout")` so publishes show up immediately.
- `/api/comments` — GET list / POST create; proxies to the comments Worker. Comments are loaded client-side, so they're unaffected by ISR.

Images on cards/hero go through `contentfulImageUrl()` (Contentful Images API: resized + webp).

### Comments (Cloudflare Worker + D1 + Turnstile)

```
CommentForm (Turnstile token) → /api/comments (Next, validates + hashes IP) → Worker (bearer auth, verifies Turnstile) → D1
```

- Worker code: `workers/comments/` (`src/index.ts`, `wrangler.jsonc`, `migrations/`). It is excluded from the root `tsconfig.json`; typecheck it with `npx -p typescript tsc -p workers/comments`.
- Only the Next server calls the Worker (`src/lib/comments.ts`); the API secret never reaches the browser. The Worker returns `403 {error: "turnstile_failed"}` for bad tokens, which the route maps to a Vietnamese message.
- Turnstile tokens are single-use — `CommentForm` resets the widget after every submit. Widget domains: `ngocmyforestblog.vercel.app`, `localhost`. A new production domain must be added to the widget in the Cloudflare dashboard.
- After a comment is saved, the route emails the author via the Worker's `/notify` (best-effort).

### Notification emails (Cloudflare Email Routing)

`sendNotification()` in `src/lib/comments.ts` → Worker `POST /notify` → `send_email` binding `EMAIL`. Sent from `blog@hypercoding.dev` (Email Routing is enabled on that zone) to the Worker secret `NOTIFY_TO`, which must be a **verified destination address** in the Cloudflare account (free on all plans). Callers can't choose the recipient; `replyTo` is set to the visitor's email so replies go to them. Don't touch the other Email Routing rules on `hypercoding.dev` — they belong to other projects.

### Homepage hero (layered scene)

`src/components/Hero.tsx` renders only Ngọc's handwritten hello (written on glyph by glyph with a CSS clip sweep, ~2.3 s once, static under reduced-motion; the page h1 is visually hidden) in the open sky upper left, plus a small 'cuộn xuống nha' cue, over `src/components/hero/HeroScene.tsx`: painted layers (sky → dragon → clouds → hills → wisteria tree + cat → girl + cloud pup → grass + spirit) on one stage with the 2752×1536 source aspect (`.hero-stage` in `globals.css`, cover + bottom-anchored, `--hero-focus` picks the visible part on mobile). Positions are frame-px in `hero/layout.ts`; crop boxes/sizes come from the generated `hero/heroAssets.json`. Motion uses anime.js v4 (dynamic import) + one rAF loop for parallax/wind; off under `prefers-reduced-motion`, paused when off-screen or the tab is hidden.

**WebGL compositor (`hero/gl/`)**: after idle, `HeroScene` tries `startHeroGL()` — one WebGL2 canvas that draws the same layers/layout (frame px → CSS px via the measured `.hero-stage` rect), then hides the DOM stage. Adds wind waves (noise + travelling gust fronts, masked so trunk/characters don't warp), a CPU spring grid (`spring.ts`, 64×24) that parts the grass under mouse/touch, instanced cel grass blades, full 24 h time-of-day grading from real Asia/Ho_Chi_Minh time (`daycycle.ts`, hand-picked day keys + night keys; stars, moon, fireflies, glowing touched grass at night; painted night sky `sky-night` cross-faded in after grading, loose day cloud fades out; moonlight brightens near layers + cool rim on silhouettes facing the moon), a draggable sun/moon on an arc through open sky (landscape: right of the headline, left of the crown, above the branch; portrait: under the branch right of the racemes), the wooden-mask spirit's stroll (`gl/walker.ts`, a pure function of the clock: walks up the slope toward the tree and back with pauses/glances, a light patter (no hop: continuous ±1.8° sine sway about the feet, one side per small 12 px step, ≤0.5 px settle + 1 % squash at footfalls, ~1° forward lean, a still beat on stopping), flips to face its way (the sprite faces LEFT natively, so `flip` = facing right; pauses keep the last walk's direction), stamps the spring grid at its feet (without the night glow trail), no soft grass overdraw over its feet (only the crisp blades), feet grounded on the painted ground line `gl/ground.json` (sampled from the grass layer by `scripts/spirit-ground.py`, re-run if the grass art/placement changes; `SPIRIT_SINK` px into the grass) with a soft contact shadow (petal program `uKind` 2, fades at night), feet position in `__heroGL.spirit`, carries a faint soft glow at its chest at night only via the last firefly instance (rotation slot = 1 → halo without the hot core); optional drawn walk cycle: `scripts/spirit-frames.py` turns `.local/assets-src/spirit-walk/{walk,idle,look}_NN.png` into `public/images/hero/spirit-walk/*.webp` + `gl/spiritFrames.json`, the engine plays walk frames by distance walked (`STRIDE`), idle/look by time, and keeps the single sprite while the manifest is empty; its own stamps don't block the 30 fps idle cap), petals, horizontal dragon fly-bys (straight art `dragon-straight`, head faces right; flipped for right→left, body wave from the head (u≈0.96) to the tail), look-at tilts, line boil. Falls back to the DOM/anime.js path when WebGL2 is missing or software-only; reduced-motion keeps the static DOM. **Paper edge** (after ardia.dev): one DOM overlay `.hero-paper-edge` used by both the GL and DOM hero — a `.paper` div masked by an SVG from `hero/paperEdge.ts` (long low waves `depthPx` + small roughness via feDisplacementMap, a ~8 px dry-brush zone where noise lets paper through the paint) plus thin pale horizontal brush lines floating along the edge. The paper under the edge is the same `.paper` background (embossed grain + fibres) as the sections below. Dev params: `?t=HH:MM` (fixed hour), `?dragon=l|r` (early fly-by), `?gl=0` (force DOM), `?gl=force` (allow software GL). **Frame budget**: the rAF loop draws at most 60 fps on any display (frames skipped on an accumulated schedule; motion uses the real dt), drops to 30 fps when idle (no pointer/touch/scroll/sun drag for 8 s, spring grid settled, no dragon, intro done) and goes back to 60 on input or a dragon; if frames stay >20 ms at minimum resolution for 3 s it latches a 30 cap (`lowPower`). Off-screen (IntersectionObserver) or hidden tab cancels the rAF entirely. Live stats in `window.__heroGL` (`fps` real, `cap`, `idle`, `paused`, `lowPower`, `dragon`, `settled`, `inputAgo`, `ms`, `quality`…).

Assets in `public/images/hero/` are generated by `scripts/hero-assets.py` from sources in `.local/assets-src/` (not committed; magenta chroma key + despill, rembg `isnet-anime` for characters, watermark inpaint). See the script header for the venv setup.

### Homepage hero — Ladakh ("Trang nhật ký Ladakh", current)

`src/app/page.tsx` renders `HeroLadakh` (the forest `Hero` is kept and still works). The hero is the first notebook page on `.paper`: a painted Pangong scene taped on as a photo (`.lk-print` / `.lk-photo`, 3:2 desktop, 4:3 mobile, `--fx` picks the visible part), short text (big handwritten greeting, small title, one CTA) + CSS Leh boarding pass + stamp + pressed apricot leaf on the left, polaroids pinned on the paper below the photo (never over the painting). The scene matches the owner's photo at Pangong: cloudless cobalt sky, snow-capped peaks over ochre foothills, sapphire lake, seen from a high gravel ledge with two low cairns; Ngọc, seen from behind on her rock at the ledge edge, looks out over the open lake (back-view sprite as painted, her head turns left), pup beside her, white helmet on the gravel, silver Himalayan behind (owner's clean RGBA cutout `bike-himalayan-silver-cut`, no keying) (mobile: photo → text → keepsakes in a row). The header keeps its paper look over it (`HERO_FULL_BLEED = false` in `Header.tsx`).

- Layers/positions: `hero/ladakh/layout.json` (frame 2752×1600 px: `bg`, `ledge`, `cairnL`/`cairnR` (tall rounded+flat stone cairns cut from `ledge-cairns-magenta`, ~90% of the bike wheel height, bases on the lake-side rim of the ledge, toward the sides), `bike` + `cat` lying on its seat (loaf `cat-loaf-open`/`-closed`, colour key + border flood fill, closed frame registered on the body silhouette, head toward the handlebars, body bottom on the seat top line, sunk ~2 px; blinks: `cat-closed` frame faded in by the engine), `girl`, `helmet` (front-right base of her rock, GL contact shadow), `pup` — bike…pup balanced around the frame centre, `lakeShores`) + generated `hero/ladakh/assets.json`; art in `public/images/hero-ladakh/` from `scripts/hero-ladakh-assets.py` (sources `.local/assets-src/ladakh/` of the main checkout, reuses the helpers of `hero-assets.py`). `bg-day`/`bg-night` (from `bg-range-day/-night` = `scripts/hero-ladakh-range.py`: the old snow range `range-old` composited above the ochre foothills of `bg-pangong-snow-day/-night`, clouds painted out into a fitted cobalt gradient, night = Reinhard-graded moonlit snow under the painted star sky, plus `bg-range-sky` sky mask; fallback `bg-pangong-snow-day`; night = `bg-pangong-snow-night` if present, else graded from the day + the old night sky) are the opaque backgrounds (magenta bottom cropped, last lake rows extended so the ledge can sit lower); `bg-mask.png` (R = lake, G = open sky) is derived from the sapphire component of the day image; G is `bg-range-sky` when present.
- `LadakhScene` renders static DOM layers (LCP, reduced motion, no WebGL; night background via `html[data-tod=night]`), then after idle `startLadakhGL()` (`hero/ladakh/engine.ts`) puts one transparent canvas over the whole section: painting clipped to the photo (grading from `gl/daycycle`, day↔night background cross-fade, sky gradient only on mask G; the background drawn a second time masked to mask R through the Pangong shader: faint mirror of the background about the far shore, fine slow ripples in lake-plane coords, glints along the sun/moon path, reflected stars, wavelets on the near shore from the mask, click/touch ripples; mouse parallax = camera pan: ledge + everything on it share one `PAR.near` offset, lake < mountains < sky (sky per pixel via mask G), `bg` overscanned), **hand-drawn wind** (every gust, 4–8 s: 1–3 thin off-white pen S-lines, some with a small loop, CPU-built strips drawn on / erased via arc length in `STROKE_FS`, drifting right, plus a few snow/dust point specks) and one simulated Lungta string across the page under the header that blows harder near the pointer and releases a flag every 9–18 s. **Skiing spirit** (`spirit-ski` → `spirit`, faces left, w 70): every 12–20 s (after a 6–12 s first wait) a ~8 s run along the owner's drawn line (`SKI_LINE`, frame px, engine: from A just below the snow peak down 3 S-bends to B where the snow meets the ochre foothills; extracted from their marked screenshot and registered onto the frame; Catmull-Rom, arc-length parameterised, eased out), mountain parallax, `MODE.ski` clips it off open sky (mask G), tilt along the tangent + bob, powder burst at each direction change, fading powder puffs, graded like the mountains. End of run: `spirit-stumble` (last 0.7 s, decaying wobble/shake while sliding to a stop at B) → `spirit-fallen` (thump squash + ring of snow puffs, dazed head shake, 1.2 s) → `spirit-fallen-front` (1.5 s) → cyan teleport (`MODE.glow`: magic circle ~102 px wide, brighter on day snow, flash, light column, rising sparkles, spirit shrinks/fades). Frames crossfade in 80 ms; all are cut (`flat_cutout`, colour distance + border flood fill, doodles within 200 px kept, watermark masked) at the same character scale as `spirit-ski` and registered by an `anchor` (snow contact point, `SPIRIT_ANCHOR` in the script → assets.json) so the feet don't jump (`spiritRect`). Dev: `?ski=1` (immediate runs), `?t=HH:MM`, `?flag` (frequent releases), `?gl=0`, `?gl=force`, `?q=1` (pin full resolution for screenshots). Stats in `window.__heroGL` (`strokes`, `ripples`, …).
- **Shared runtime** `hero/gl/core.ts`: `compile`, `loadTextures`, `createContext` (rejects software GL), `frameLoop` (≤60 fps, 30 when idle 8 s, low-power latch, dynamic resolution, IntersectionObserver/visibility pause). Both the forest engine and the Ladakh engine use it; shared GLSL chunks are exported from `gl/shaders.ts`.

### Image galleries

`src/lib/gallery.ts` + `src/components/gallery/` (Swiper, react-photo-album, yet-another-react-lightbox):

- **Auto-grouping:** `groupConsecutiveImages()` runs on `contentRichText` before rendering. Runs of 2+ consecutive top-level image assets (empty paragraphs between them ignored) become a synthetic `imageGallery` embedded entry: 2–5 images → `grid`, 6+ → `carousel`. Single images render as before.
- **Gallery entries:** Contentful content type `imageGallery` (fields: `title` short text, `images` media many, `layout` one of `carousel` / `grid` / `slideshow`) can be embedded in a post's rich text. `getPostBySlug` / `getPostById` use `include: 3` so the gallery's assets are resolved.
- All layouts open a fullscreen lightbox (zoom, counter, captions = asset title/description). Image URLs go through the Contentful Images API (`contentfulImageUrl`, webp, sized per use; GIFs untouched).

### Post body rendering & content blocks

`src/components/PostContent.tsx` renders `contentRichText` (the excerpt is still rendered inline in the post page). It styles all built-in nodes/marks (H1–H6, tables, hr → `Divider`, code/strike/sup/sub, entry & asset hyperlinks) and these embedded entry types:

- `imageGallery` — see "Image galleries".
- `callout` — `title` (short text, optional), `body` (rich text), `variant`: `note` | `leaf` | `heart` | `important`.
- `divider` — `variant`: `leaf` | `flower` | `sparkle` | `dots` | `line`.
- `styledText` — `body` (rich text), `color`: `forest` | `moss` | `sage` | `brown` | `golden` | `rose`; `font`: `serif` | `handwriting` | `notebook` | `elegant` | `sans` (next/font, Vietnamese subsets, `src/components/blocks/fonts.ts`); `align`: `left` | `center` | `right`; `size`: `small` | `normal` | `large`.

**Inline colour syntax** (`src/lib/textColor.tsx`, wired as `renderText` for post content + excerpt): `(chữ)[hồng]` text colour, `(chữ)[nền vàng]` highlight, `(chữ)[đỏ, nền vàng]` both, `(chữ)[#8a3ffc]` hex. Names are Vietnamese with unaccented/English aliases; unknown specs are left as literal text. `stripColorSyntax` removes the syntax from the plain-text `excerpt`/`content` (search, cards, meta). It only matches within one text node, so partially-bold phrases won't colour.

Apart from that, Contentful rich text has no inline colour/font marks; per-passage styling only works through `styledText`. Unknown/missing option values fall back to defaults. Nested rich text in blocks reuses the same render options.

### Theme "Khu rừng" (forest) — everything below the hero

The site is being prepared for several themes (sketchbook = `feat/redesign`, forest = this branch, later Christmas). Theme code lives in `src/themes/forest/` (`components/`, `views/`, `forest.css` imported at the top of `globals.css`, all classes prefixed `.fr-`); app routes keep data fetching, metadata and JSON-LD and render the theme's views (`@/themes/forest` barrel; `PostView` is imported directly so the post-body/lightbox CSS stays off other pages). Shared components (CommentSection/Form, PostContent, PostDisclaimer) are untouched and restyled from `forest.css`.

Concept (v3 "sổ tranh"): walking further into the hero's world as pages of Ngọc's sketchbook. Posts are **plates** laid straight on the paper (`components/plates.tsx`): the cover in a cream deckled mount (crisp irregular clip-path edge + drop shadow, no blur; white artwork covers sit on warm paper, photos warmed at night), one crisp stroke of the category's paint peeking from behind (mask `/art/dab-N.svg`), the category handwritten on the mount's bottom margin with a brush stroke of its colour under it, a pencilled plate number, serif caption right under the plate. `PlateSpread` lays them out in repeating blocks on 12 columns (big 8-col plate + two stacked 4-col, three across staggered, mirrored), dense flow, with a few handwritten margin notes (from metadata only, never post text). Categories are paint dabs (`Dab`, mask `/art/dab-N.svg`) on a swatch test sheet (`SwatchSheet`), colours by meaning (`components/palette.ts`). About = a character sheet (Ngọc with pencilled notes + her colours, friends on paint dabs). The post body still sits on a cream reading sheet (`.fr-panel`) with the cover plate overlapping it. v2 (cards/panels) is kept on branch `feat/redesign-forest-v2`. Scenes (`components/Scenes.tsx`) are painted bands built from `public/images/hero/` layers with painted top/bottom edges (masks prerendered by `src/app/art/[file]/route.ts` from `components/edges.ts`): windy hill + Lungta flags + dragon (categories), wisteria tree with Ngọc and the pup (about), footer meadow that follows the page's time of day (`html[data-tod]` + `[data-sky]` day/golden/night from the layout tone script, honours `?t=`): day sky + clouds, golden hour 16:30–18:00 / 06:00–06:45, moon + fireflies at night; goodbye + signature + copyright painted on it with a per-time scrim, no bottom edge so the page ends on the painting. Characters have jobs: the cat naps on the newest post / post page / category panel (awake at night), the spirit guides to "Xem tất cả", the pup sits on the about panel. Palette comes from the hero painting (forest ink `#24342d`, moss, wisteria `#5b4384`, bark): day = sunlit cream paper with dappled light and faint leaf shadows (`public/images/forest/leaf-shadows.svg`); night = deep forest green-teal `#17302c` (the hills at night) with moonlight, a few stars and firefly glints, never navy; the hero's paper edge is tinted to the forest-floor band under it (`#blog::before`). Ornaments in `public/images/forest/`: vine with wisteria under headings (`.vine-rule`, day/night tiles), sprigs the plates hang from (`.pl-hang`, `sprig-0..2.svg`), vine divider at the end of a post (`.fr-ornament`). Radial glows on the page must stay inside their tile (centre ± radius within 0–100 %) or they show seams. Lamplit cream panels keep dark ink at night. `components/MotionGate.tsx` (in layout) sets `[data-play]` on `[data-motion]` while on screen (CSS loops run only then), `[data-near]` on `[data-lazy]` (scene images + edge masks load late) and `--p` for parallax. Reading mode (`data-quiet`) pauses loops and hides `.fr-extra` characters. Scenes still to be painted: `.local/redesign/forest-scenes-to-paint.md`.

### Styling

Tailwind CSS v4 via `@tailwindcss/postcss`. Custom utility classes live in `src/app/globals.css`:

- `.btn-forest`, `.floating-card`, `.container`

Color palette (forest/moss/sage/cream/warm-white/soft-brown/golden) is declared in the `@theme` block of `globals.css`, so Tailwind generates the utilities and variants (`hover:bg-moss`, `bg-sage/20`, `text-forest/80`…). Don't hand-write color utilities like `.bg-moss {}` — Tailwind won't generate variants for them. The `:root` vars (`--moss-green` etc.) duplicate the same hex values for the hand-written component CSS; keep both in sync. Lucide icons are loaded via a CDN CSS import in `layout.tsx`; React Icons is also available as an npm dependency.

### Path aliases

`@/*` → `src/*` (see `tsconfig.json`).

## Notes for Future Changes

- Adding a real "featured" flag requires a new boolean field in Contentful **and** updating `transformContentfulPost` + `getFeaturedPosts`.
- `transformContentfulPost` uses `any` for the entry argument — tighten this if you touch it, but be aware the `ContentfulBlogPost` skeleton type is already defined nearby.
- The repo was hit by the PolinRider supply-chain malware (see `SECURITY-NOTICE.md`). Be suspicious of unexpected code appended to config files.

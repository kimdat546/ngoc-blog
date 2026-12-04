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
- `/` — `src/app/page.tsx` fetches posts + categories and passes them to `BlogPosts` (client, category filter).
- `/posts` — server page with metadata; `PostsBrowser` (client) does filtering/search. `?category=<slug>` is read on the client (keeps the page static) and kept in sync with `history.replaceState`.
- `/post/[slug]` — looked up with `getPostBySlug`. Legacy `/post/<contentful sys.id>` URLs (22-char base62) are 308-redirected to the slug URL. `generateMetadata` for SEO/OG, `BlogPosting` JSON-LD, then `PostDisclaimer` + `CommentSection` + related posts.
- `/category/[slug]` — posts in the category and all its child categories; child categories link back to the parent.
- `/sitemap.xml`, `/robots.txt` — `src/app/sitemap.ts` / `robots.ts`. Robots disallows `/api/` and the example pages `/dev-gallery`, `/dev-preview` (also `noindex`).
- `/api/revalidate` — POST from a Contentful webhook (header `x-revalidate-secret`) → `revalidatePath("/", "layout")` so publishes show up immediately.
- `/api/contact` — POST, emails the contact form to the owner via the Worker's `/notify` (honeypot field `website`).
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

### Christmas theme "Một mùa đông ở Lapland" (`src/themes/lapland/`)

Standalone seasonal theme (new layout, palette, type, logo; brand stays "My Forest Blog"). Concept: `.local/christmas/concept.md` (not committed).

- **Switch:** `src/lib/seasonalTheme.ts` — `NEXT_PUBLIC_SEASONAL_THEME=christmas|none` wins; unset → on 1 Dec – 6 Jan (Asia/Ho_Chi_Minh), evaluated at render/ISR time. `layout.tsx` sets `html[data-theme=lapland]` + font vars, swaps in `LaplandHeader` and the theme favicon (`public/lapland/`); `page.tsx` renders `LaplandHome`; `Footer` returns `LaplandFooter`; `Divider` (every variant + `hr`) renders `SnowflakeDivider`. Post/category/`/posts` pages keep their layout but get the winter palette because `lapland.css` remaps `--color-forest/moss/sage/cream…` under `html[data-theme=lapland]`.
- **Palette/type:** tokens `polar-night, fjord, glacier, frost, snowpaper, lingonberry(-dark), spruce, aurora, aurora-violet, lantern, birch, ink` in `globals.css` `@theme` (Tailwind utilities) and as `--lp-*` in `lapland.css` (keep in sync). `lapland.css` is in `@layer base/components` so Tailwind utilities (`hidden`, `text-*`) still win. Fonts (`fonts.ts`, next/font, Vietnamese): Fraunces (titles), Be Vietnam Pro (body/labels), Itim (handwriting). Aurora/lantern are effect colours only, never text on light backgrounds.
- **Home sections** (`home/`): hero → `WindowSill` (thermometer, VN time, sky status, "Hôm nay ở nhà", buttons "Vào nhà đọc bài" / "Về Ngọc"; the old "Tắt tuyết" quiet toggle was removed and `SkyPhase` deletes any stale `localStorage` `lp-quiet` before the hero reads it — motion only stops under `prefers-reduced-motion`) → `AdventStrip` (24 windows, lit up to today VN time) → `FramedPosts` ("Mới viết bên lò sưởi", `#blog`) → `Signpost` (snowy yard: painted spruces + cabin, fairy lights; top-level categories as painted arrow boards `xmas-sign-{r|l}-{warm|grey|red}` on painted poles built from `xmas-sign-pole-{top,shaft,base}` so they stretch to any height, names in Itim, counts on paper tags, swing on hover; desktop two poles alternating left/right, mobile one pole with all boards pointing right; a "gửi lời chúc" sign to `#wishes`) → `AuroraNight` ("Đêm Thánh dưới cực quang": CSS aurora, Christmas star, 3 older posts as hanging glass ornaments, spruce silhouette, spirit sled runner once) → `AboutWreath` (`#about`, painted Ngọc + poodle on the bench inside the wreath, `girl-gaze` at night, Christmas card) → `WishesWall` (`#wishes`, "Gửi lời chúc Giáng sinh": wishes are comments on the fixed thread `xmas-wishes-<year>` (`home/wishes.ts`, Jan counts as last year) via `/api/comments` + Turnstile, shown as six tags around the painted tree (empty slots invite "treo lời chúc của bạn ở đây" and focus the form), the rest on garlands behind "Xem thêm", form styled as a gift card; the route emails the owner with a wish subject + `/#wishes` link) → `LaplandFooter` (aurora sky, painted tree + cat, closing line "Chúc bạn một mùa Giáng sinh an lành và thật ấm áp." in Itim, snow drift). `SkyPhase` sets `html[data-lp-sky=day|night]` from `currentSky()` (honours `?t=`) so the yard, "Về Ngọc" scene and wishes wall switch day/night. Test the wall only against a local stub Worker (`COMMENTS_API_URL=http://127.0.0.1:<port>`) on a private port, never production D1 (other sessions restart 3400 with the real env). Painted props (`home/props.tsx`: tree, presents, stockings, mittens) come from `scripts/xmas-props-assets.py` (sources `xmas-tree.png`, `xmas-gifts-sheet.png`, `signpost-sheet.png`, split by connected components; `--signs` redoes only the signpost) → `public/images/lapland/xmas-*.webp`; used on the sill (stockings), yard (presents), "Về Ngọc" card (mittens + present), wishes scene and footer. Christmas decorations are hand-drawn SVG in `home/xmas.tsx` (spruce garland with baubles + twinkling bulbs, holly, bows, snow caps, decorated tree, presents, stockings, wreath decor, footer village); motion classes `.lp-twinkle/.lp-sway/.lp-pulse` stop under reduced motion. All copy Vietnamese; never reference private post topics.
- **Hero copy:** only the handwritten title "Giáng sinh an lành" (Dancing Script 700, `--font-lp-script`, Vietnamese subset) written on line by line (`.lp-write` CSS mask sweep + `.lp-nib`, ~2.5 s once; static under reduced motion / quiet mode); no buttons (nav + window sill link onward). Kept short and left so the middle fell stays visible.
- **Naming:** "Lapland" is only the internal art concept (identifiers, paths, comments). Never show "Lapland", "Bắc Cực", "Vòng Bắc Cực" or "Phần Lan" in visible copy, metadata or alt text; user-facing wording is just Christmas / winter.
- **Hero** (`hero/`): `LaplandScene` renders static DOM stages for both frames (`land` 2752×1536, `port` 1300×2310 below aspect 0.85; positions in `layout.json`), shaded for the hour with CSS vars (fallback for no WebGL2; reduced motion / quiet mode stay static). After idle `startLaplandGL()` (`engine.ts` + `shaders.ts`, on the shared `src/components/hero/gl/core.ts`) draws one WebGL2 canvas: sky day/blue/night + stars, 3 aurora curtains (special on 24/12 18:00 – 25/12 05:30: ×1.6, taller, pink crests, shooting stars every 60–90 s), fells, far forest, lake with aurora reflection (`lake-ice.png` mask), cabin dark→lit through `cabin-lights.png` (R windows, G bulbs twinkling by B id), chimney smoke / mug steam puffs, cat blink, Ngọc's gaze frame (night, or briefly every ~25 s), poodle hop on tap, spirit sled loop (wave → ride down A→B → flip → dust off → pull back) on a far fell slope (drawn between `fells` and `forest`, small; landscape: lower face of the big middle fell between the headline and the cabin, portrait: above the cabin; `layout.json` `spirit`), mug steam = 3 soft wisps from the rim centre, tracking the mug in both girl frames (cool grey by day, white + glow at night; the painted steam is erased from both girl sprites by `erase_regions` in the asset script), no breath puff on Ngọc; the poodle has no engine puff and its cloud-pup smoke curls are painted out of the cutout, night dragon fly-bys (reused `dragon-720.webp`), 3-layer snow (thinned over the headline box), mouse parallax (scroll tilt on portrait). Time of day: `daycycle.ts` (07–14:45 day, blue hour from 15:30, night 18–05:30, dawn). Dev params: `?t=HH:MM`, `?t=24-12T21:00`, `?aurora=xmas|max`, `?dragon=l|r`, `?gl=0`, `?gl=force`, `?snow=0`, `?q=1`; stats in `window.__heroGL`.
- **Reindeer + igloo + portrait ground** (`hero/critters.ts`, sheets `reindeer-sheet`, `igloo-sheet`, `ground-portrait`): glass igloo on open far-shore snow (landscape: between the reindeer and Ngọc; portrait: below the cabin's left corner), its base in a soft drift with a cool contact shadow and a warm night glow spill (`iglooGround()` in `layout.ts`, used by GL and DOM) (day graded, lit night painting cross-faded on the same outline, `igloo-lights-0..2` twinkle groups); reindeer adult (stand ↔ graze swap in place, tiny sway/twitch) + calf trotting inside `layout.json` `calf` range, flipped when walking right. Portrait: `lake` → `port-ground` (painted foreground, no ice mask), `snowbank` → `port-ground-front`, fells/forest/spirit raised `PORT_DY` onto its horizon, cabin/girl/poodle from `PORT_GROUND` in the asset script (`apply_port_ground`). Static DOM stage shows the same layers (`#lp-gi` light grade for the night igloo).
- **Not done yet (no art):** badge paintings (drawn in SVG).
- **Assets:** `scripts/hero-lapland-assets.py` (copies of the magenta-key helpers: key → unmix/despill + light-pixel despill, keep largest component(s), watermark masked or inpainted for edge bands) reads `.local/assets-src/lapland/*.png` and writes `public/images/lapland/*.webp` + `hero/assets.json` (crop boxes, spirit anchors, cabin window boxes). Run `../venv/bin/python scripts/hero-lapland-assets.py [--only key]` from a worktree. `--only port` re-cuts the portrait crops (`port-*`: only the part of each wide layer inside the 1300 px portrait frame) and rewrites the portrait placements in `layout.json`.
- **Budgets (measured 12/2026, `.local/pw/xm-budget*.mjs`):** static hero first paint ~285 KB desktop / ~246 KB phone, fonts ~116 KB, engine ~28 KB gzip, CLS 0. Lighthouse mobile ~81 vs ~76 for the forest theme on the same build (simulated-4G LCP ~4.6 s vs 5.9 s). Only the two LCP layers per frame are eager (inside `<picture>`, the other frame's copy resolves to a 1×1 data URI); everything else is lazy, night sky / lit cabin load only when the hour needs them.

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

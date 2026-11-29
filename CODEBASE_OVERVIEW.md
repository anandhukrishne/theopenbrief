# Codebase Architecture and File Reference

This document provides a comprehensive breakdown of TheOpenBrief platform, explaining the end-to-end architecture, authentication lifecycle, Supabase Storage media pipeline, performance design, and an itemized file-by-file reference for the entire repository.

---

## 1. System Architecture

TheOpenBrief is structured as an npm workspaces monorepo with two decoupled Next.js 15 applications backed by Supabase:

1. **Reader Web Platform (`apps/web`)**: Public publication hosted at `theopenbrief.app`. Consumes published articles over HTTPS from the Admin API with 60-second ISR + on-demand revalidation, renders broadsheet layouts via Server Components, optimizes remote images via `next/image`, parses Markdown on the server, generates OpenGraph/Twitter social cards, and serves RSS 2.0 XML feeds.
2. **Editorial Studio (`apps/admin`)**: Staff portal hosted at `admin.theopenbrief.app`. Connects to Supabase Auth, Supabase PostgreSQL (via a `globalThis` singleton `pg.Pool`), and Supabase Storage (`media` bucket), providing two-step password + OTP authentication, article authoring, Story of the Day pinning, author profile/tag management, team roster controls, and 1-click live cache purging.

```
+-----------------------------------------------------------------------------------+
|                                 Supabase Backend                                  |
|                                                                                   |
|  +-----------------------------+  +----------------------+  +------------------+  |
|  |       Supabase Auth         |  | PostgreSQL Database  |  | Supabase Storage |  |
|  | - auth.users (bcrypt)       |  | - public.profiles    |  | - media bucket   |  |
|  | - Email OTP (8-digit/6)     |  | - public.articles    |  |   (articles/     |  |
|  +-----------------------------+  | - public.editions    |  |    avatars/)     |  |
|                                   | - public.subscribers |  +------------------+  |
|                                   | - auth_rate_limits   |                        |
|                                   +----------------------+                        |
+------------------------------------------^----------------------------------------+
                                           |
                       pg.Pool singleton + Supabase Service Role API
                                           |
+------------------------------------------v----------------------------------------+
|                      Editorial Studio (`apps/admin`)                              |
|                      Domain: admin.theopenbrief.app                               |
|                                                                                   |
|  - Edge Middleware Route Protection (/dashboard, /login)                          |
|  - 2-Step Login: Password Check -> Supabase Email OTP                             |
|  - 30-Day HMAC-Signed HTTP-Only openbrief_session Cookie                          |
|  - Writing Desk (Markdown Editor, Story of the Day Pinning, Slug Updates)         |
|  - Staff Roster Management (admin > editor > writer)                              |
|  - Client WebP Compression -> Supabase Storage Public URLs (/api/cdn/upload)      |
|  - On-Demand Live Cache Purge (/api/revalidate-site)                              |
+------------------------------------------^----------------------------------------+
                                           |
                          HTTPS JSON (no-store + 60s ISR / on-demand)
                                           |
+------------------------------------------v----------------------------------------+
|                     Reader Web Platform (`apps/web`)                              |
|                     Domain: theopenbrief.app                                      |
|                                                                                   |
|  - Broadsheet Homepage (Story of the Day, Top Picks, Section Hero & Trio Rows)    |
|  - Server Components + next/image Optimization + LCP Priority                     |
|  - Zero-Dependency Server Markdown Parser (Italics, Links, Code, Quotes, Lists)   |
|  - System-Aware Dark/Light Mode + View Transitions Circular Wave Toggle           |
|  - Weekly Newsletter Signup -> Supabase public.subscribers                        |
|  - OpenGraph + Twitter summary_large_image Cards + RSS 2.0 (/rss.xml)             |
+-----------------------------------------------------------------------------------+
```

---

## 2. How the Application Works

### 2.1 Authentication and Persistent Session Lifecycle

1. **Step 1: Password Verification & OTP Dispatch (`POST /api/auth/otp`)**:
   - Staff submit email and password on `/login`.
   - The server verifies the password via `supabase.auth.signInWithPassword`, immediately clears the temporary password session via `signOut()`, checks `public.auth_rate_limits`, and triggers an email OTP via `supabase.auth.signInWithOtp({ shouldCreateUser: false })`.
2. **Step 2: OTP Verification & 30-Day Signed Session (`POST /api/auth/verify`)**:
   - Staff enter the received OTP code.
   - The server verifies it via `supabase.auth.verifyOtp`, loads/seeds the user's record in `public.profiles`, and generates a 30-day HMAC-SHA256 signed token (`createSessionToken` in `apps/admin/src/lib/auth.ts`) stored in the HTTP-only `openbrief_session` cookie.
   - `getAuthUser()` validates the signed token and fetches live profile fields from `public.profiles` so identity persists across tab closes and computer restarts.
3. **Edge Middleware (`apps/admin/src/middleware.ts`)**:
   - Guards `/dashboard` routes and checks token expiration structure, clearing expired cookies and redirecting unauthenticated requests to `/login`.

### 2.2 Editorial Content, Story of the Day, and Cache Revalidation

1. **Writing Desk & Archive (`apps/admin/src/app/dashboard/page.tsx`)**:
   - Authors compose Markdown articles in `Plus Jakarta Sans` UI, assign sections (`journal` / OB Plus, `explainers` / TOB Explainers, `tech` / TechnoBrief, `cinebrief` / CinēBrief, `standalone` / General), edit URL slugs, and optionally pin an article as **Story of the Day** (`is_story_of_the_day`).
   - Only one article can be pinned at a time (`PATCH /api/articles` and `POST /api/articles` unpin previous leads); if none is pinned, `apps/web` defaults to the latest published article.
2. **Instant Cache Invalidation**:
   - `GET /api/articles` sets `Cache-Control: no-store, max-age=0` and skips `initDb()` DDL on read paths for fast cold starts.
   - Saving, deleting, or pinning an article triggers `POST https://theopenbrief.app/api/revalidate` (authenticated with `REVALIDATION_SECRET`), purging `/`, `/articles/[slug]`, `/authors/[author]`, and section paths. Staff can also trigger a full purge from the **Refresh Live Cache** button (`POST /api/revalidate-site`).

### 2.3 Image Compression and Supabase Storage Pipeline

1. **On-Device WebP Compression (`apps/admin/src/lib/imageCompressor.ts` & `WebPUploader.tsx`)**:
   - Selected or dropped images are resized and compressed on an offscreen HTML5 `<canvas>` to WebP, decoded directly from base64 into a `Blob` (`dataUrlToBlob`—avoiding CSP `connect-src` `fetch(data:)` blocks), and uploaded via `multipart/form-data` to `/api/cdn/upload`.
2. **Supabase Storage Upload (`apps/admin/src/app/api/cdn/upload/route.ts`)**:
   - Ensures the public `media` bucket exists and uploads the WebP file to `articles/YYYY/MM/<slug>-<ts>.webp` or `avatars/<id>-<ts>.webp`, returning a permanent public `https://<project>.supabase.co/storage/v1/object/public/media/...` URL.

### 2.4 Reader Rendering, Newsletter, and Social Cards

1. **Server Components & `next/image`**:
   - `SectionHeroBlock.tsx` and `SectionTrioRow.tsx` render purely as Server Components with zero client JS.
   - `CoverImage.tsx` renders responsive `<Image />` elements (`priority` on hero LCP images) with fallback to the official `tob-mark-white.png` emblem.
2. **Markdown Parser & Local Dates**:
   - `apps/web/src/app/articles/[slug]/page.tsx` parses headings, blockquotes, lists, code blocks, images, links (including `mailto:`), bold, `*italics*`, and inline code without external AST libraries.
   - `LocalDate.tsx` defaults to `Asia/Kolkata` (IST) on SSR and formats to the reader's browser timezone on mount.
3. **Newsletter Signup**:
   - `NewsletterSignup.tsx` mounts on `/about`, between the first two sections on `/`, and at the bottom of every article, triggering a pure CSS confetti burst upon `POST /api/subscribe` → `POST /api/subscribers` (`public.subscribers`).
4. **Social Preview Cards**:
   - `layout.tsx`, `about/page.tsx`, `articles/[slug]/page.tsx`, and `authors/[author]/page.tsx` emit `openGraph` and `twitter: { card: 'summary_large_image' }` metadata backed by Supabase Storage URLs.

---

## 3. Directory and File Reference

### 3.1 Monorepo Root Directory

- **`package.json`**: Root npm workspaces configuration (`apps/*`) and shared scripts (`dev:web`, `dev:admin`, `build:web`, `build:admin`, `lint`, `clean`).
- **`package-lock.json`**: Deterministic dependency lockfile.
- **`tsconfig.json`**, **`tailwind.config.js`**, **`postcss.config.js`**, **`next.config.ts`**: Shared root tooling stubs and base configurations.
- **`.gitignore`**: Excludes `.env*.local`, `node_modules`, `.next`, `.vinext`, `dist`, and OS artifacts.
- **`.env.local.example`**: Environment variable template.
- **`supabase_schema.sql`**: Authoritative PostgreSQL + Storage DDL (`profiles`, `articles`, `editions`, `subscribers`, `auth_rate_limits`, indexes, RLS policies, and `media` storage bucket).
- **`CNAME`**, **`README.md`**, **`CODEBASE_OVERVIEW.md`**: Domain marker, quickstart guide, and this architectural reference.

---

### 3.2 Editorial Studio (`apps/admin`)

#### Configuration
- **`apps/admin/package.json`**: Admin dependencies (`next`, `react`, `pg`, `@supabase/supabase-js`).
- **`apps/admin/next.config.ts`**: Security headers including CSP (`connect-src 'self' data: blob: https://api.resend.com https://*.supabase.co wss://*.supabase.co`) and `images.remotePatterns`.
- **`apps/admin/tsconfig.json`**, **`apps/admin/tailwind.config.js`**, **`apps/admin/postcss.config.js`**: TypeScript and Tailwind configs.

#### App Router & Middleware
- **`apps/admin/src/middleware.ts`**: Edge middleware validating `openbrief_session` presence/expiration and guarding `/dashboard` and `/login`.
- **`apps/admin/src/app/layout.tsx`**: Root layout loading `Plus Jakarta Sans` (`font-sans`).
- **`apps/admin/src/app/globals.css`**: Tailwind base directives and typography defaults.
- **`apps/admin/src/app/login/page.tsx`**: Two-step staff login UI (Email + Password, then 8-digit OTP entry).
- **`apps/admin/src/app/dashboard/page.tsx`**: Single-page Editorial Studio (Writing Desk, Story of the Day toggle, Articles Archive with 1-click lead pinning & Refresh Live Cache, Profile/Tag editor, and Staff Roster manager; auto-vanishing 15s notifications).

#### API Routes (`apps/admin/src/app/api/`)
- **`apps/admin/src/app/api/auth/otp/route.ts`**: Step 1 login route verifying password and dispatching Supabase Email OTP.
- **`apps/admin/src/app/api/auth/verify/route.ts`**: Step 2 login route verifying OTP and issuing the 30-day signed `openbrief_session` cookie.
- **`apps/admin/src/app/api/auth/login/route.ts`**: Direct password login fallback issuing the 30-day signed cookie.
- **`apps/admin/src/app/api/auth/session/route.ts`**: `POST` session sync and `DELETE` logout cookie cleanup.
- **`apps/admin/src/app/api/articles/route.ts`**: Public `GET` (with `LEFT JOIN public.profiles`, `?limit=`, `?slug=`, `?section=`, `?author=`), `POST` create/update (including `slug` and `is_story_of_the_day`), `PATCH` Story of the Day toggle, and `DELETE`.
- **`apps/admin/src/app/api/profile/route.ts`**: `GET` and `PUT` for the signed-in user's `name`, `bio`, `beat` (Tag), and `avatar_url`, cascading updates to `articles`.
- **`apps/admin/src/app/api/staff/route.ts`**: Admin/Editor team onboarding, role updates, and deletion across Supabase Auth and `public.profiles`.
- **`apps/admin/src/app/api/editions/route.ts`**: Special Editions CRUD API.
- **`apps/admin/src/app/api/cdn/upload/route.ts`**: Uploads compressed WebP files to the public `media` Supabase Storage bucket and returns the public URL.
- **`apps/admin/src/app/api/revalidate-site/route.ts`**: Authenticated proxy triggering `/api/revalidate` on `apps/web`.
- **`apps/admin/src/app/api/subscribers/route.ts`**: `POST` endpoint inserting/reactivating newsletter emails in `public.subscribers`.

#### Libraries & Components (`apps/admin/src/lib/`, `apps/admin/src/components/`)
- **`apps/admin/src/lib/db.ts`**: `globalThis` singleton `pg.Pool` (`max: 2`, `idleTimeoutMillis: 5000`) plus `initDb()` and `getOrCreateProfile()`.
- **`apps/admin/src/lib/auth.ts`**: HMAC-SHA256 `createSessionToken()`, `verifySessionToken()`, and `getAuthUser()`.
- **`apps/admin/src/lib/supabaseServer.ts`**: Service-role Supabase client for Auth Admin and Storage.
- **`apps/admin/src/lib/supabaseClient.ts`**: Browser-safe Supabase client.
- **`apps/admin/src/lib/rateLimit.ts`**: Brute-force lockout tracking in `public.auth_rate_limits`.
- **`apps/admin/src/lib/imageCompressor.ts`**: Client-side HTML5 Canvas WebP resizer/compressor.
- **`apps/admin/src/components/WebPUploader.tsx`**: Drag-and-drop WebP compressor and Supabase Storage uploader.

---

### 3.3 Reader Web Platform (`apps/web`)

#### Configuration
- **`apps/web/package.json`**, **`apps/web/tsconfig.json`**, **`apps/web/tailwind.config.js`**, **`apps/web/postcss.config.js`**, **`apps/web/.env.example`**: Build and styling configs.
- **`apps/web/next.config.ts`**: CSP headers and `images.remotePatterns` (`cdn.theopenbrief.app`, `admin.theopenbrief.app`, `*.public.blob.vercel-storage.com`, `*.supabase.co`).

#### App Router Pages & Endpoints (`apps/web/src/app/`)
- **`apps/web/src/app/layout.tsx`**: Root layout with `Plus Jakarta Sans`, `Merriweather`, `JetBrains Mono`, system-aware theme boot script, responsive desktop/mobile footer (WhatsApp Channel, Download, RSS, Email icons), and `<BackToTop />`.
- **`apps/web/src/app/globals.css`**: Theme CSS variables, View Transitions `::view-transition-new(root)` circular wave rules, and `@keyframes tob-confetti-burst`.
- **`apps/web/src/app/loading.tsx`**: Loading spinner centered around the official `tob-mark.png` / `tob-mark-white.png`.
- **`apps/web/src/app/page.tsx`**: Broadsheet homepage with masthead `<LocalDate />`, `<HomeNav />`, pinned/latest Story of the Day, Top Picks of the Day, section hero/trio streams, and inline `<NewsletterSignup variant="home" />`.
- **`apps/web/src/app/articles/[slug]/page.tsx`**: Article reader with OpenGraph/Twitter large preview metadata, icon-enhanced byline, zero-dependency Markdown parser, Author Bio card, `<NewsletterSignup variant="article" />`, and `Also Read` sidebar (`limit=6`).
- **`apps/web/src/app/authors/[author]/page.tsx`**: Author profile page with dynamic OpenGraph/Twitter metadata, `authorBeat` (from `public.profiles.beat` or role fallback), bio, avatar, and authored article grid.
- **`apps/web/src/app/journal/page.tsx`**, **`explainers/page.tsx`**, **`tech/page.tsx`**, **`cinebrief/page.tsx`**, **`general/page.tsx`**: Section landing pages powered by `SectionPageView`.
- **`apps/web/src/app/editions/page.tsx`**, **`apps/web/src/app/editions/[slug]/page.tsx`**: Special Editions archive and themed issue views.
- **`apps/web/src/app/about/page.tsx`**: Publication manifesto and `<NewsletterSignup variant="about" />`.
- **`apps/web/src/app/download/page.tsx`**: Desktop App in Development page.
- **`apps/web/src/app/privacy/page.tsx`**, **`terms/page.tsx`**, **`sitemap/page.tsx`**, **`rss/page.tsx`**: Legal, sitemap, and RSS info pages.
- **`apps/web/src/app/rss.xml/route.ts`**: Dynamic RSS 2.0 XML feed.
- **`apps/web/src/app/api/revalidate/route.ts`**: Secret-protected on-demand ISR revalidation endpoint.
- **`apps/web/src/app/api/subscribe/route.ts`**: Same-origin proxy forwarding newsletter signups to `apps/admin/api/subscribers`.

#### Components & Libraries (`apps/web/src/components/`, `apps/web/src/lib/`)
- **`apps/web/src/components/SiteHeader.tsx`**: Sticky section/article header with pill active states and animated mobile hamburger-to-cross drawer.
- **`apps/web/src/components/HomeNav.tsx`**: Homepage topic navigation bar with pill hover states and mobile hamburger-to-cross drawer.
- **`apps/web/src/components/ThemeToggle.tsx`**: Circular moon/sun toggle with system `prefers-color-scheme` sync, press morph, and circular wave View Transition.
- **`apps/web/src/components/CoverImage.tsx`**: Responsive `next/image` wrapper (`priority` LCP support) with `tob-mark-white.png` fallback.
- **`apps/web/src/components/SectionPageView.tsx`**, **`SectionHeroBlock.tsx`**, **`SectionTrioRow.tsx`**, **`SectionWatermark.tsx`**: Pure Server Components rendering section logos, watermarks, featured leads, and 3-column story rows.
- **`apps/web/src/components/NewsletterSignup.tsx`**: Context-aware newsletter signup box with dispatch-envelope watermark and pure CSS confetti burst.
- **`apps/web/src/components/LocalDate.tsx`**: Client-hydrated date formatter defaulting to `Asia/Kolkata` (IST) on SSR.
- **`apps/web/src/components/BackToTop.tsx`**: Floating scroll-to-top button.
- **`apps/web/src/lib/api.ts`**: Typed fetch client (`fetchArticles`, `fetchArticleBySlug`, `fetchArticlesByAuthor`, `fetchEditions`, `fetchEditionBySlug`) normalizing `standalone` → `general` and mapping author profile fields.
- **`apps/web/src/lib/utils.ts`**: `getAuthorSlug()`, `getSectionLabel()` (`OB Plus`, `TOB Explainers`, `TechnoBrief`, `CinēBrief`, `General`), and `formatDate()`.

#### Static Public Assets (`apps/web/public/`, `apps/admin/public/`)
- **Brand & Section Logos**: `logo.png`, `logo-white.png`, `tob-mark.png`, `tob-mark-white.png`, `logo-openbrief-plus*.png`, `logo-tob-explainers*.png`, `logo-technobrief*.png`, `logo-cinebrief*.png`, `favicon.ico`, `favicon.png`.
- **Watermarks & Illustrations**: `watermark-articles.svg`, `watermark-circuit.svg`, `watermark-plus.svg`, `watermark-projector.svg`, `watermark-star.png`, `hello-again.png`, and `carousel/slide-1..5`.

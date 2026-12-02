<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

---

# Drivvize Official Website — Agent Architecture & Engineering Guide

You are working on **Drivvize Official Website** (`www.drivvize.com`), a production-grade Next.js full-stack web application for **Drivvize** — an automotive engineering consultancy specializing in **Functional Safety (ISO 26262, SOTIF, PAS 8800)**, **Automotive Cybersecurity (ISO/SAE 21434, EU CRA)**, **ASPICE**, **ADAS**, and **Software-Defined Vehicles (SDV)**.

This document is the single source of truth for how the repository is structured, how its layouts, responsive design system, APIs, database schema, and environment variables work, and the engineering, mobile-responsiveness, security, and SEO rules every AI agent must follow.

---

## 1. Tech Stack, Configuration & Commands

- **Framework:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `5` (`strict: true`).
  - `next.config.ts` enables `cacheComponents: true`, `partialPrefetching: true`, `experimental.agentFeedback: true`, and a Turbopack `*.css` rule using `@tailwindcss/turbopack`.
  - `app/layout.tsx` exports `export const instant = false;`.
  - **Next.js 16 Implications:**
    - Dynamic route `params` and `searchParams` are `Promise`s (`await params`, `await searchParams`).
    - Dynamic server pages (`app/blog/page.tsx`, `app/blog/[slug]/page.tsx`, `app/blog/author/[slug]/page.tsx`, `app/events/page.tsx`, `app/learn/page.tsx`) and dynamic `GET` API handlers reading live DB data opt into request-time rendering via `await connection()` (from `next/server`) inside `<Suspense>` boundaries.
    - Cached external feeds (`lib/functionalsafetyfirst.ts`) use `'use cache'`, `cacheLife(...)`, and `cacheTag('knowledge-mine')`.
    - Always consult `node_modules/next/dist/docs/` before using unfamiliar Next.js APIs.
- **Styling:** Tailwind CSS v4 (`@tailwindcss/turbopack` `4.3.3`) configured via CSS-first `@theme inline` in `app/globals.css` (no `tailwind.config.*`).
  - Fonts loaded via `next/font/google` in `app/layout.tsx`: `Inter` (`--font-inter`, weights 400–700) and `Manrope` (`--font-manrope`).
- **Database & ORM:** Neon Lakebase Postgres (`@neondatabase/serverless` HTTP driver) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`), configured in `drizzle.config.ts`, `neon.ts`, `.neon`, `lib/db/index.ts`, and `lib/db/schema.ts`.
  - `lib/db/index.ts` includes a `NODE_ENV === 'development'` DNS fallback (`resolveViaPublicDns` using `8.8.8.8`/`1.1.1.1`) for Neon HTTP `fetch` if local DNS fails with `ENOTFOUND`/`EAI_AGAIN`.
- **Email & Auth:** `nodemailer` (`lib/mailer.ts`, pooled SMTP transporter with inline logo CID) and HMAC-SHA256 signed `httpOnly` session cookies (`lib/adminAuth.ts`).
- **Icons:** `lucide-react` + custom inline SVGs inside `components/premium-home/`.
- **Path Alias:** `@/*` resolves to the project root `./*` (root-level `app/`, `components/`, `constants/`, `hooks/`, `lib/` — no `src/` directory).

### Useful Commands
- `npm run dev` — Start Next.js dev server.
- `npm run build` — Production build + TypeScript verification.
- `npm run lint` — ESLint (`eslint-config-next/core-web-vitals` + `typescript`; `@next/next/no-img-element` is off in `eslint.config.mjs`).
- `npm run db:push` / `npm run db:generate` / `npm run db:migrate` / `npm run db:studio` — Drizzle Kit database commands (loads `.env.local` via `dotenv` and uses `DATABASE_URL_UNPOOLED || DATABASE_URL`).

---

## 2. Environment Variables (`.env.local`)

Never hardcode secrets or print `.env.local` values. Always check how variables behave when missing:

| Variable | Required / Optional | Used By | Behavior / Default |
| --- | --- | --- | --- |
| `DATABASE_URL` | **Required** (DB) | `lib/db/index.ts`, `lib/adminAuth.ts`, `drizzle.config.ts` | Pooled Neon Postgres connection string for `@neondatabase/serverless` HTTP queries. |
| `DATABASE_URL_UNPOOLED` | Recommended (migrations) | `drizzle.config.ts` | Direct unpooled Postgres URL preferred by `drizzle-kit` (`DATABASE_URL_UNPOOLED \|\| DATABASE_URL`). |
| `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_FUNCTION_HOST_SUFFIX` | Optional (Neon metadata) | `app/api/neon/route.ts`, Neon CLI | Reported by `/api/neon` (`NEON_BRANCH` defaults to `'production'`). `.neon` tracks `orgId`, `projectId`, `branch`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | **Required** (Admin) | `lib/adminAuth.ts`, `app/api/admin/auth/*` | Strictly validated with `crypto.timingSafeEqual`. **No default fallback credentials exist** — if unset, `isAdminAuthConfigured()` is `false` and `/api/admin/auth/login` returns HTTP `503` (`ADMIN_AUTH_NOT_CONFIGURED`). |
| `ADMIN_JWT_SECRET` | Recommended (Admin) | `lib/adminAuth.ts` | HMAC-SHA256 signing secret for the 7-day `drivvize_admin_session` cookie. If omitted, derived via SHA-256 of `email:password:DATABASE_URL`. |
| `SMTP_USER`, `SMTP_PASS` | Required for email | `lib/mailer.ts`, `app/api/admin/inquiries/route.ts` | Gmail / SMTP credentials for Nodemailer pooled transport. Without them, email helpers gracefully fail/skip (`skippedReason`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Optional (SMTP) | `lib/mailer.ts` | Defaults: `smtp.gmail.com`, port `465`, `secure` defaults to `smtpPort === 465`. |
| `CONTACT_RECEIVER_EMAIL` | Optional | `lib/mailer.ts`, `app/api/admin/inquiries/route.ts` | Destination inbox for contact/event notifications. Falls back to `SMTP_USER`. |
| `CAREERS_RECEIVER_EMAIL` | Optional | `lib/mailer.ts` | Destination inbox for career resume notifications. Falls back to `CONTACT_RECEIVER_EMAIL \|\| SMTP_USER`. |
| `CONTACT_WEBHOOK_URL` | Optional | `app/api/contact/route.ts` | Fires a non-blocking JSON `POST` webhook on new contact form submissions. |
| `NEXT_PUBLIC_SITE_URL` | Optional | `lib/mailer.ts` | Base URL for event notification blast CTA links (defaults to `https://www.drivvize.com`). |
| `NEXT_PUBLIC_CAREERS_ENDPOINT` | Optional | `components/careers/CareersClient.tsx` | Overrides resume submission endpoint (defaults to `/api/careers`). |

---

## 3. Directory Structure & Active vs. Legacy Boundaries

- **`app/`** — App Router pages, layouts, `globals.css`, API routes (`app/api/**`), and the Admin Console (`app/admin/**`). Keep `page.tsx` files **thin**: export typed `Metadata` (or `generateMetadata`), fetch server data inside `<Suspense>` if needed, and render modular `*Client` or section components.
- **`components/premium-home/`** — **Active primary design system** used across the homepage and all public pages:
  - `Nav.tsx`, `Footer.tsx`, `Hero.tsx`, `About.tsx`, `Band.tsx`, `Partner.tsx`, `Proof.tsx`, `Systems.tsx`, `Recognition.tsx`, `Founders.tsx`, `data.ts` (`IMG`, `NAV`, `HERO_SLIDES`, `BAND`, `PARTNER`, `STATS`, `INDUSTRIES`, `GROUPS`, `RECOGNITION`, `FOUNDERS`, `goTo`), and `hooks.tsx` (`useInView`, `Reveal`, `Photo`, `CountUp`).
- **`components/<domain>/`** — Modular domain feature packages (all public pages compose `Nav` and `Footer` from `components/premium-home/`):
  - `blog/`: `BlogListClient.tsx`, `BlogPostClient.tsx`, `ArticleContent.tsx`, `AuthorProfileClient.tsx`, `BlogComments.tsx`, `BlogInteractions.tsx`, `BlogVideoEmbed.tsx`
  - `careers/`: `CareersClient.tsx`
  - `casestudies/`: `CaseStudiesClient.tsx`
  - `contact/`: `ContactClient.tsx`
  - `events/`: `EventsClient.tsx`, `EventNotifyModal.tsx`, `EventUiParts.tsx`, `PastEventModal.tsx`, `RegistrationModal.tsx`, `UpcomingEventToast.tsx`, `events-data.ts`
  - `faqs/`: `FaqsClient.tsx`, `faqs-data.ts`
  - `learn/`: `LearnClient.tsx`, `DownloadsSection.tsx`, `KnowledgeMineSection.tsx`, `PostCard.tsx`, `learn-data.ts`
  - `products/`: `ProductsClient.tsx`
  - `scope-checker/`: `ScopeCheckerClient.tsx`, `scopeCheckerData.ts`
  - `services/`: `ServicesClient.tsx`, `ServiceStory.tsx`, `TrainingsSection.tsx`, `trainings-data.ts`
- **`components/admin/`** — Admin Console UI building blocks (`AdminPageHeader.tsx`, `BlogEditorForm.tsx`, `EventEditorForm.tsx`, `RichTextEditor.tsx`, `blogEditorHelpers.ts`).
- **`components/layout/` & `components/ui/` & `components/sections/`**:
  - `app/layout.tsx` wraps `{children}` in `<SiteShell>` (`components/layout/SiteShell.tsx`).
  - **Critical Shell Routing Rule:** `SiteShell.tsx` checks `isCustomShell` for `/`, `/products`, `/services`, `/casestudies`, `/learn`, `/events`, `/contact`, `/scope-checker`, `/careers`, `/faqs`, `/blog`, `/blog/*`, and `/admin/*` — returning `<>{children}</>` plus `<UpcomingEventToast />` (rendered globally everywhere except `/admin*` and `/events*`). **Whenever you add a new public route using `premium-home` `Nav`/`Footer`, add its path to `isCustomShell` in `components/layout/SiteShell.tsx`** (otherwise the legacy `Navbar`/`Footer` from `components/layout/` will wrap the page).
  - `components/sections/` is legacy and currently unreferenced; do not add new code there unless intentionally consolidating.
  - `components/ui/` holds reusable visual primitives (`DrivvizeLogo.tsx`, `GradientButton.tsx`, `GlassNavbar.tsx`, `SectionContainer.tsx`, `SectionHeader.tsx`, `SectionReveal.tsx`, `AnimatedCounter.tsx`, `AmbientGlow.tsx`, `AnimatedGradientBackground.tsx`, `TechnicalGrid.tsx`).
- **`constants/`**:
  - `learnResources.ts`: `LEARN_RESOURCES` registry mapping `fileId`s (`iso-26262-seooc`, `v2x-whitepaper`, `eu-cra-intro`) to PDF metadata in `private_documents/download_pdf/`.
  - `tokens.ts`: `DRIVVIZE_TOKENS`, `SERVICE_ROUTES`, `PRIMARY_NAV_ROUTES`.
- **`hooks/`** — Shared client hooks (`useScrollReveal.ts`: `usePrefersReducedMotion`, `useScrollReveal`).
- **`lib/`** — Server/shared infrastructure & helpers:
  - `db/index.ts` (Neon HTTP + Drizzle client + `logQueryFallback`), `db/schema.ts` (12 Postgres tables & types)
  - `adminAuth.ts` (HMAC-SHA256 session tokens + cookie helpers)
  - `mailer.ts` (Nodemailer pooled SMTP + branded HTML email builders for PDF delivery, contact confirmation/notification/reply, career resume alerts, event registrations, subscriptions, and event blasts)
  - `blogConstants.ts` & `blogQueries.ts` (blog categories, tag serialization, excerpt derivation, author profiles, engagements, approved comments)
  - `eventConstants.ts` & `eventQueries.ts` (event serialization, upcoming/past partitioning, admin registration counts)
  - `functionalsafetyfirst.ts` (cached Blogger JSON feed reader for Knowledge Mine)
  - `richText.ts` & `videoEmbed.ts` (Markdown-to-HTML, strict HTML/CSS sanitization, YouTube/Vimeo/Loom/MP4 embed parsing, balanced HTML splitting for SSR hydration)
- **`private_documents/download_pdf/`** — Gated PDF publications (`Drivvize_ISO26262_SEooC_Training.pdf`, `Drivvize_V2X_Whitepaper.pdf`, `EU_CRA_An_Intro.pdf`). **Never move these to `public/`**; they are delivered strictly via email attachment through `/api/learn/download`.
- **`public/`** — Public static assets (`drivvize-logo.png`, `favicon.png`, `images/founders/*`, `images/home_img/*`, `images/logo/*`, `images/services_img/*`, `images/product_img/*`, `images/learn_img/*`, `images/case_studies_img/*`, `images/career_img/*`, `images/contact_img/*`, `images/EU_CRA_img/*`, `images/footer_img/*`).
- **`Premium Automotive Safety Website/`** — Archived standalone Vite/Figma reference project excluded in `tsconfig.json` and `eslint.config.mjs`. **Never modify or import from this directory.**

---

## 4. Layout System, Visual Design & Mobile Responsiveness

### Layout & Shell Flow
- **Root (`app/layout.tsx`):** Sets `lang="en"`, loads `Inter` and `Manrope`, sets `overflow-x: clip` via `app/globals.css`, and mounts `<SiteShell>{children}</SiteShell>`.
- **Public Pages:** Render `<Nav />` (fixed top `h-16 sm:h-20`, transparent with white text over dark heroes and transitioning to `bg-white/95 backdrop-blur-xl` on scroll, or `<Nav forceSolid />` on light-background pages like `/blog/author/[slug]`), `<main id="main-content">`, and `<Footer />`.
- **Global Event Toast:** `UpcomingEventToast` is mounted by `SiteShell` on all non-admin, non-`/events` routes, fetches `/api/events`, prioritizes featured/soonest upcoming events, and stores dismissed slugs in `sessionStorage`.
- **Admin Console (`app/admin/layout.tsx`):** Protected by `/api/admin/auth/me` verification on mount (except `/admin/login`). Desktop uses a sticky collapsible dark sidebar (`w-64` expanded / `w-[76px]` collapsed, `lg:flex`); mobile uses a slide-over drawer (`lg:hidden`). Top bar is sticky (`h-14`) with breadcrumbs, quick actions, and logout. Main canvas uses `max-w-[1440px]`.

### Design Tokens (`app/globals.css`)
- **Primary `premium-home` Palette:** `ink` (`#0a1018`), `deep` (`#1d3f6e`), `brand` (`#4f81bd`), `sky` (`#9dbfe8`), `signal` (`#ffcc00`), `paper` (`#f5f6f8`), `line` (`#e3e6eb`).
- **Supporting `drivvize-*` Palette:** `drivvize-navy` (`#0B2545`), `drivvize-blue` (`#2563EB`), `drivvize-yellow` (`#FACC15`), `drivvize-grey` (`#F1F5F9`), `drivvize-white` (`#FFFFFF`), `drivvize-cyan` (`#06B6D4`), `drivvize-teal` (`#0D9488`), `drivvize-steel` (`#315B7D`), `drivvize-silver` (`#94A3B8`), `drivvize-slate` (`#202B36`), `drivvize-orange` (`#F97316`), `drivvize-light-steel` (`#DCE3EA`).
- **Typography & Editorial Primitives:** `.eyebrow` (`12px`, bold, uppercase, `0.22em` tracking), `.title` (`Manrope`, weight `300`, `<b>` weight `600`, `-0.035em` tracking), `.article-rich-html` (styled rich blog prose, tables, code blocks, video embeds), and scroll/hero animations (`.reveal`, `.word > span`, `.fade-up`, `.kenburns`).

### Mandatory Mobile-First & Responsive Design Rules
Every page, component, form, modal, table, and admin view you create or modify **must** work cleanly across mobile (`320px–639px`), tablet (`640px–1023px`), and desktop (`1024px+`):
1. **Zero Horizontal Overflow:** Never let content exceed viewport width. Use `min-w-0` on flex/grid children, `break-words` / `overflow-wrap: anywhere` on long emails, titles, URLs, or slugs, and `overflow-x-auto` wrappers around wide data tables, tab bars, and `<pre>` code blocks. (`html` and `body` already set `overflow-x: clip`.)
2. **Fluid Typography & Responsive Spacing:** Use `clamp(...)` for display headings (e.g. `text-[clamp(2.1rem,6.2vw,6.4rem)]`) or breakpoint steps so headlines never clip on `360px` screens. Scale section padding (`py-16 sm:py-24 lg:py-36`) and horizontal gutters (`px-5 sm:px-6 lg:px-10`, container `max-w-[1320px]`).
3. **Viewport Heights & Fixed Overlays:** Prefer `min-h-[100svh]` / `min-h-[72svh]` over `100vh` so mobile browser chrome doesn't cut off hero CTAs. Keep fixed drawers/modals/toasts bounded inside the viewport (`left-4 right-4 sm:left-auto`, `max-h-[calc(100vh-4rem)] overflow-y-auto`, `p-4 sm:p-6`).
4. **Touch Targets & Interactive Controls:** Ensure mobile buttons/icon triggers meet comfortable tap targets (`>= 44x44px`, e.g. `h-11 w-11` on menu toggles, `py-3`+ on CTAs). Stack button groups cleanly (`flex-wrap` or `w-full sm:w-auto` on mobile) and ensure hover-only desktop interactions (e.g. `Partner.tsx` rows, `Nav.tsx` dropdowns) also work cleanly via tap/click on touch devices.
5. **Responsive Grids & Admin Tables:** Default to single-column (`grid-cols-1`) on small screens and expand at `sm:`/`md:`/`lg:`. In `/admin/*`, ensure filters wrap cleanly, hide secondary top-bar buttons below `md`/`sm`, and keep wide tables scrollable inside bordered containers.
6. **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` in CSS and `usePrefersReducedMotion()` in interactive scripts.

---

## 5. Application Routes, APIs & Database Schema

### Public Pages
- `/` (`app/page.tsx`) — Home landing page: `Nav`, `Hero`, `About`, `Band`, `Partner`, `Proof`, `Systems`, `Recognition`, `Founders`, `Footer`.
- `/products`, `/services`, `/casestudies`, `/careers`, `/contact`, `/scope-checker`, `/faqs` — Static/interactive routes rendering dedicated `*Client` components with typed `Metadata`.
- `/learn` (`app/learn/page.tsx`) — Dynamic RSC (`await connection()`) fetching cached FSF articles (`getCachedFsfArticles(4)`) and latest blogs (`getPublishedBlogRows(3)`) for `LearnClient` (`DownloadsSection` posts to `/api/learn/download`).
- `/events` (`app/events/page.tsx`) — Dynamic RSC (`await connection()`) fetching upcoming/past events (`getPublicEventsData()`) for `EventsClient` inside `<Suspense>`.
- `/blog` (`app/blog/page.tsx`) — Dynamic RSC (`await connection()`) querying published `blogs` and optional `?tag=` filter for `BlogListClient`.
- `/blog/[slug]` (`app/blog/[slug]/page.tsx`) — `generateMetadata` + DB lookup (increments `blogs.views` and records hashed daily `blog_views`), loads engagements (`blog_engagements`) and approved comments (`blog_comments`), calls `notFound()` if missing/unpublished, and renders `BlogPostClient`.
- `/blog/author/[slug]` (`app/blog/author/[slug]/page.tsx`) — Author profile (`getBlogAuthorProfile`) from `blog_writers` + published posts, calling `notFound()` if no writer or posts match.

### Public API Routes
- `GET, POST /api/contact` (`app/api/contact/route.ts`) — Validates contact form, saves to `contact_submissions`, sends admin notification + user confirmation emails via `lib/mailer.ts`, and optionally fires `CONTACT_WEBHOOK_URL`.
- `GET, POST /api/learn/download` (`app/api/learn/download/route.ts`) — Validates `email` and `fileId` against `LEARN_RESOURCES`, verifies PDF existence in `private_documents/download_pdf/`, inserts into `pdf_downloads`, and `await`s `sendResourcePdfEmail` (returns `502` if SMTP delivery fails; never returns a direct file URL).
- `GET /api/knowledge-mine` (`app/api/knowledge-mine/route.ts`) — Returns cached articles from `functionalsafetyfirst.com`.
- `GET /api/blogs` & `GET /api/blogs/[slug]` — Public read endpoints for published blogs (`[slug]` increments `views`).
- `GET, POST /api/blogs/[slug]/engage` — Reads/updates `blog_engagements` (likes toggle & 1–5 star ratings).
- `GET, POST /api/blogs/[slug]/comments` — Reads approved comments and inserts new comments into `blog_comments`.
- `GET /api/events` — Returns published `upcoming` and `past` events (`await connection()`).
- `POST /api/events/register` — Registers/updates attendee in `event_registrations` and schedules `sendEventRegistrationEmails` via `after()`.
- `POST /api/events/subscribe` — Upserts subscriber in `event_subscribers` and schedules `sendEventSubscriptionEmails` via `after()`.
- `POST /api/careers` — Parses `multipart/form-data` (PDF/DOC/DOCX <= 5 MB), stores base64 resume in `career_applications`, and schedules `sendCareerResumeNotificationEmail` via `after()`.
- `GET /api/neon` — Neon Lakebase Postgres connectivity, server time, and `contact_submissions` row-count health check.

### Admin Portal & Protected APIs
- **Admin Routes:** `/admin/login`, `/admin` (dashboard), `/admin/blogs`, `/admin/blogs/new`, `/admin/blogs/[id]`, `/admin/blogs/overview`, `/admin/blogs/comments`, `/admin/blogs/writers`, `/admin/events`, `/admin/events/new`, `/admin/events/[id]`, `/admin/inquiries`, `/admin/inquiries/inbox`, `/admin/careers`, `/admin/downloads`, `/admin/pages`.
- **Security Rule:** Every `/api/admin/*` route (except `auth/login` and `auth/logout`) **MUST** call `await getAdminSession()` and return HTTP `401` if null.
- **Admin API Endpoints:**
  - `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me`
  - `GET /api/admin/stats`
  - `GET, POST /api/admin/blogs`, `GET, PUT, DELETE /api/admin/blogs/[id]`, `GET /api/admin/blogs/overview`, `GET, PUT, DELETE /api/admin/blogs/comments`
  - `GET, POST /api/admin/writers`, `PUT, DELETE /api/admin/writers/[id]`
  - `GET, POST /api/admin/events`, `GET, PUT, DELETE /api/admin/events/[id]`, `POST /api/admin/events/notify`, `GET, DELETE /api/admin/events/registrations`, `GET, DELETE /api/admin/events/subscribers`
  - `GET /api/admin/inquiries`, `PATCH, DELETE /api/admin/inquiries/[id]`, `POST /api/admin/inquiries/[id]/reply`, `POST /api/admin/inquiries/compose`
  - `GET /api/admin/careers`, `PATCH, DELETE /api/admin/careers/[id]`, `GET /api/admin/careers/[id]/resume` (`Cache-Control: private, no-store`)
  - `GET /api/admin/downloads`, `DELETE /api/admin/downloads/[id]`

### Database Schema (`lib/db/schema.ts` — 12 Tables)
1. `contact_submissions`: `id`, `first_name`, `last_name`, `email`, `phone`, `company_name`, `message`, `status`, `is_starred`, `is_flagged`, `assigned_to`, `source`, `created_at`
2. `contact_replies`: `id`, `inquiry_id`, `sender_name`, `sender_email`, `recipient_email`, `subject`, `message`, `sent_via_email`, `email_error`, `created_at`
3. `pdf_downloads`: `id`, `email`, `file_id`, `file_name`, `file_title`, `field`, `downloaded_at`
4. `blogs`: `id`, `title`, `slug` (unique), `excerpt`, `content`, `cover_image`, `category`, `tags`, `author`, `read_time`, `document_name`, `document_size`, `document_url`, `is_published`, `views`, `published_at`, `created_at`, `updated_at`
5. `blog_engagements`: `slug` (PK), `likes`, `rating_sum`, `rating_count`, `updated_at`
6. `events`: `id`, `slug` (unique), `title`, `kind`, `format`, `status`, `start_date`, `end_date`, `time_label`, `location`, `hosts`, `about`, `agenda`, `tags`, `role`, `year`, `image`, `registration_url`, `is_featured`, `is_published`, `created_at`, `updated_at`
7. `event_registrations`: `id`, `event_id`, `event_slug`, `event_title`, `name`, `email`, `phone`, `company`, `notes`, `created_at`
8. `blog_writers`: `id`, `name`, `title`, `role`, `email`, `bio`, `linkedin_url`, `avatar_color`, `avatar_url`, `created_at`
9. `blog_comments`: `id`, `blog_slug`, `blog_title`, `author_name`, `author_email`, `comment`, `status`, `admin_reply`, `created_at`
10. `blog_views`: `id`, `blog_slug`, `visitor_key`, `viewed_at`
11. `career_applications`: `id`, `name`, `phone`, `email`, `area`, `years_experience`, `resume_file_name`, `resume_mime_type`, `resume_size_bytes`, `resume_data`, `consent`, `status`, `notes`, `created_at`
12. `event_subscribers`: `id`, `name`, `email` (unique), `topic`, `created_at`

---

## 6. Engineering, Component & Dependency Rules

1. **Component Reuse & File Size Discipline:**
   - Inspect `components/premium-home/`, `components/ui/`, and existing domain components before creating new UI.
   - Keep new or refactored components focused and ideally under **150–200 lines**; extract sub-components or client hooks when sections grow.
2. **Server Components by Default:**
   - Keep `app/*/page.tsx` and `app/layout.tsx` as **React Server Components (RSC)** — never add `'use client'` to them.
   - Push `'use client'` down to the lowest interactive leaf component.
3. **TypeScript, Naming & Code Hygiene:**
   - Components: `PascalCase.tsx` | Hooks: `useCamelCase.ts` | Utilities/Data: `camelCase.ts` (preserve existing `*-data.ts` naming within their folders).
   - Zero `any` types, zero dead commented-out code, and preserve existing comments/docstrings unrelated to your changes.
   - Extract shared helpers (e.g. validation, sanitization, serialization) rather than duplicating logic across routes or components.
4. **Package & shadcn/ui Discipline:**
   - Check `package.json` and `components/ui/` first — never assume an unlisted package or shadcn/ui primitive is installed (Radix/shadcn CLI packages are not currently installed).
   - Only add external `npm` packages when React/Next.js/Tailwind or existing dependencies cannot cleanly solve the problem.
   - When installing a new `npm` package or `shadcn` component is genuinely required, **explicitly tell the user**:
     1. The exact install command (`npm install <package>` or `npx shadcn@latest add <component>`).
     2. Why it is needed over existing dependencies.
     3. Which exact file(s) will import and wrap it (isolate third-party integrations inside `lib/` or wrapper components).
   - If using shadcn/ui primitives, customize variants/classes directly inside `components/ui/<component>.tsx`.
5. **Security & Navigation Sync:**
   - Always sanitize rich HTML (`sanitizeBlogHtml`), validate embed URLs (`parseVideoEmbedUrl`), escape HTML in emails (`escapeHtml`), use parameterized Drizzle queries, and guard admin APIs with `getAdminSession()`.
   - When adding or renaming public routes, keep `NAV` in `components/premium-home/data.ts`, `Footer.tsx`, `SiteShell.tsx` (`isCustomShell`), `constants/tokens.ts` (if applicable), and `app/admin/pages/page.tsx` in sync.

---

## 7. Technical SEO & Performance Rules

- **Metadata API on Every Route:** Every public `app/*/page.tsx` must export a typed `Metadata` object (or `generateMetadata`) with unique `title` and `description` (and `openGraph`/`twitter`/`alternates.canonical` where appropriate).
- **Semantic HTML5 Hierarchy:** Strictly **one `<h1>` per page**; logical heading order (`h1` -> `h2` -> `h3`); proper `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, and `<footer>` landmarks.
- **Structured Data (JSON-LD):** Place Schema.org builders (`Organization`, `WebSite`, `BreadcrumbList`, `FAQPage`, `Service`, `Article`) in `lib/schema.ts` and render via `<script type="application/ld+json">` when adding structured data.
- **Images & Links:**
  - Descriptive `alt` text for meaningful images (`alt=""` only for decorative backgrounds).
  - Prefer `next/image` with explicit dimensions (`fill` + sized parent, `priority` for above-the-fold hero LCP images) on new components (configure `images.remotePatterns` in `next.config.ts` if needed). Existing `components/premium-home/` animations (Ken Burns / parallax `Photo`) intentionally use `<img>` with `@next/next/no-img-element` disabled in `eslint.config.mjs`.
  - Always use `next/link` for internal navigation with descriptive anchor text.
- **Crawlability:** Maintain `app/sitemap.ts` and `app/robots.ts` when adding or updating crawlable public routes (not yet created — add them when implementing full technical SEO).

---

## 8. Execution & Verification Workflow

1. **Plan First:** Identify exact files to create/edit, whether `SiteShell.tsx` / `NAV` / `lib/db/schema.ts` / `.env.local` / SEO metadata are affected, how mobile & desktop viewports will respond, and whether any new packages are needed.
2. **Implement Modularly:** Separate RSC pages, client leaves, shared helpers, and secured API handlers.
3. **Verify Before Finishing:** Run `npm run lint` and `npm run build` (plus `npx drizzle-kit` checks if `lib/db/schema.ts` changed), and verify responsive behavior across mobile (`375px`), tablet (`768px`), and desktop (`1280px+`) layouts without horizontal overflow.

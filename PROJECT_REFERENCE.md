# PROJECT_REFERENCE.md — Shahriar Tamjid Portfolio (Current State)

> **Purpose:** This document is a complete, source-accurate handoff/reference for this repository.  
> An AI agent (or developer) should be able to understand the full project structure, content, tech stack, behavior, and current state from this file alone.

---

## 1) Project Identity

- **Project name (package):** `shahriar-tamjid-portfolio`
- **Version:** `1.0.0`
- **Type:** Private frontend web app (single-page app with client-side routing)
- **Owner / site identity (from `src/data/site.ts`):**
  - Name: `Shahriar Tamjid`
  - First name: `Tamjid`
  - Role: `Systems Architect`
  - Tagline: `Building scalable systems with clean, reliable engineering.`
  - Bio: `I build full-stack applications and engineer the data-intensive systems behind them. Passionate about system design, backend architecture, and building the data and cloud infrastructure that powers modern software.`
  - Email: `shahriartamjid@gmail.com`
  - Location/status line: `Available for work`
  - GitHub: `https://github.com/shahriar-tamjid`
  - LinkedIn: `https://www.linkedin.com/in/shahriar-tamjid`
  - X/Twitter: `https://twitter.com/tamjidlive`
  - Instagram: `https://instagram.com/tamjidlive`
- **Current positioning:** Personal portfolio with projects, services, store (affiliate links), blog, and CV/resume pages.

---

## 2) Current Project State (Important)

- The project is currently a **React + Vite + TypeScript** portfolio (migrated away from an Astro template).
- The working tree is **dirty / mid-migration cleanup state** (old Astro files are deleted, new React files are present/untracked/modified). `git status --short` shows:
  - Modified: `.gitignore`, `README.md`, `package.json`, `public/favicon.svg`, `tsconfig.json`
  - Deleted (legacy Astro): `.npmrc`, `.vscode/*`, `astro.config.mjs`, `pnpm-lock.yaml`, old `src/components/*.astro`, old `src/content/*`, old `src/layouts/*.astro`, old `src/lib/createSlug.ts`, old `src/pages/*.astro`, `src/styles/global.css`, `tailwind.config.cjs`, etc.
  - Untracked/new (current app): `index.html`, `package-lock.json`, `vite.config.ts`, `src/App.tsx`, `src/main.tsx`, `src/components/{Navbar,Footer,ProjectCard,Reveal}.tsx`, `src/data/site.ts`, `src/layouts/RootLayout.tsx`, `src/pages/*.tsx`, `src/styles/globals.css`, new public SVG/JPG assets.
- **Build status (last verified in-session):** `npm run build` passes (`tsc -b && vite build`).
- `README.md` exists but is slightly stale relative to the actual current code (for example it still mentions `profile.webp` and affiliate "Get It Now!" only; current code also includes `Research Works` button, Instagram link, `profile-navbar.jpg`, `portfolio-pic.jpg`, and footer no longer shows the Astrofy template credit). **This file (`PROJECT_REFERENCE.md`) is the accurate current-state reference.**

---

## 3) Tech Stack & Tools

### Runtime / UI
- **React** `^19.1.1`
- **React DOM** `^19.1.1`
- **React Router DOM** `^7.8.2` (client-side routing via `BrowserRouter`, `Routes`, `Route`, `NavLink`, `Link`, `Outlet`, `useParams`, `useLocation`)

### Build / Language / Styling
- **Vite** `^7.1.2` (dev server/build)
- **@vitejs/plugin-react** `^5.0.0` (React Fast Refresh / JSX transform)
- **TypeScript** `~5.8.3` (strict mode enabled)
- **Tailwind CSS v4** `^4.1.12`
- **@tailwindcss/vite** `^4.1.12` (Tailwind v4 Vite integration)

### Animation / UX
- **Motion** (`motion` package) `^12.23.12` (used as `motion/react` for reveal/hover animations)
- **Lenis** `^1.3.11` (smooth scrolling)

### Fonts / Icons
- **Inter** font loaded via Google Fonts in `index.html` (also `@fontsource/inter` is in dependencies, but the app currently loads Inter from Google Fonts link in HTML; `globals.css` sets `--font-sans: Inter, sans-serif`)
- **Material Symbols Rounded** loaded via Google Fonts in `index.html` (icon font used for UI icons like arrows/menu/terminal)

### Tooling / Config
- TypeScript config: `tsconfig.json` (bundler module resolution, `react-jsx`, strict, no emit)
- Vite config: `vite.config.ts` with `react()` and `tailwindcss()` plugins
- Package manager lockfile present: `package-lock.json` (npm)

---

## 4) Scripts / How to Run

From `package.json`:

```bash
npm install      # install dependencies
npm run dev      # start Vite dev server
npm run build    # type-check/build: tsc -b && vite build
npm run preview  # preview production build
```

---

## 5) Project Structure (Current)

```text
portfolio-v7/
├── .git/                         # Git repository metadata
├── .github/                      # GitHub folder (present; not part of app runtime)
├── .gitignore                    # Git ignore rules (node_modules, dist, env, tsbuildinfo, .vite, etc.)
├── dist/                         # Production build output (generated)
├── index.html                    # Vite HTML entry point (meta tags, fonts, root div)
├── LICENSE                       # License file
├── node_modules/                 # Installed dependencies
├── package.json                  # Scripts + dependencies
├── package-lock.json             # npm lockfile
├── PROJECT_REFERENCE.md          # This handoff/reference document
├── README.md                     # Project README (slightly stale vs current code)
├── tsconfig.json                 # TypeScript config
├── tsconfig.tsbuildinfo          # TS incremental build cache artifact
├── vite.config.ts                # Vite config (React + Tailwind plugins)
├── public/                       # Static assets served from site root
│   ├── aws-svgrepo-com.svg       # Tech logo (AWS) - color-adjusted for dark bg
│   ├── favicon.ico               # Favicon (also referenced by index.html)
│   ├── favicon.svg               # React-themed SVG favicon (asset present)
│   ├── itemPreview.webp          # Store item placeholder image
│   ├── laravel-svgrepo-com.svg   # Tech logo (Laravel)
│   ├── portfolio-pic.jpg         # Hero/profile portrait image
│   ├── post_img.webp             # Placeholder image for projects/blog posts
│   ├── postgresql-svgrepo-com.svg# Tech logo (PostgreSQL)
│   ├── profile-navbar.jpg        # Navbar brand/avatar image
│   ├── profile.webp              # Legacy/alternate profile image asset (present)
│   ├── python-svgrepo-com.svg    # Tech logo (Python)
│   ├── react-svgrepo-com.svg     # Tech logo (React)
│   ├── robots.txt                # Robots file
│   └── social_img.webp           # Social preview image asset (present)
└── src/
    ├── App.tsx                   # Route definitions
    ├── main.tsx                  # React bootstrap entry
    ├── components/
    │   ├── Footer.tsx            # Global footer (copyright + socials)
    │   ├── Navbar.tsx            # Global top nav (desktop/mobile + active pill)
    │   ├── ProjectCard.tsx       # Reusable project card (Read More link)
    │   └── Reveal.tsx            # Reusable scroll-reveal animation wrapper
    ├── data/
    │   └── site.ts               # Centralized content/config/data (main content source)
    ├── layouts/
    │   └── RootLayout.tsx        # Shared app shell + Lenis smooth scroll + scroll reset
    ├── pages/
    │   ├── BlogDetailPage.tsx    # Single blog post detail page (/blog/:slug)
    │   ├── BlogPage.tsx          # Blog listing page (/blog)
    │   ├── CvPage.tsx            # CV/Resume page (/cv)
    │   ├── HomePage.tsx          # Landing page (/)
    │   ├── NotFoundPage.tsx      # 404 page (*)
    │   ├── ProjectDetailPage.tsx # Single project detail page (/projects/:slug)
    │   ├── ProjectsPage.tsx      # Projects listing page (/projects)
    │   ├── ServicesPage.tsx      # Services page (/services)
    │   └── StorePage.tsx         # Store page (/store)
    └── styles/
        └── globals.css           # Global design system / Tailwind + custom utilities/components
```

---

## 6) Routing / Navigation

Defined in `src/App.tsx` using `BrowserRouter`:

- `/` → `HomePage`
- `/projects` → `ProjectsPage`
- `/projects/:slug` → `ProjectDetailPage` (dynamic project detail)
- `/services` → `ServicesPage`
- `/store` → `StorePage`
- `/blog` → `BlogPage`
- `/blog/:slug` → `BlogDetailPage` (dynamic blog detail)
- `/cv` → `CvPage`
- `*` → `NotFoundPage`

All routes are rendered inside the shared `RootLayout` via `<Route element={<RootLayout />}>`.

### Navigation items (from `src/data/site.ts`)
1. `Home` → `/`
2. `Projects` → `/projects`
3. `Services` → `/services`
4. `Store` → `/store`
5. `Blog` → `/blog`
6. `CV` → `/cv`

---

## 7) App Shell & Runtime Behavior

### Entry (`src/main.tsx`)
- Imports global styles: `./styles/globals.css`
- Mounts React app into `#root` from `index.html`
- Throws error if root element is missing: `"Root element (#root) was not found in index.html."`
- Wraps app in `React.StrictMode`

### Root layout (`src/layouts/RootLayout.tsx`)
- Renders shared structure: `Navbar` + `<main><Outlet /></main>` + `Footer`
- Initializes Lenis smooth scrolling once on mount:
  - `duration: 1.1`
  - `smoothWheel: true`
  - `wheelMultiplier: 1`
  - Runs via `requestAnimationFrame` loop
  - Cleans up on unmount (`cancelAnimationFrame`, `lenis.destroy()`)
- On route/pathname change, scrolls to top: `window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })`

### Navbar behavior (`src/components/Navbar.tsx`)
- Fixed top header.
- Brand area links to `/` and shows:
  - Circular image: `/profile-navbar.jpg` (alt: `Profile`)
  - Site name (`site.name`) on small+ screens
- Desktop: horizontal nav links; active link gets white moving "active box" (`.active-box`) positioned by measuring the active link (`top/left/width/height`).
- Mobile: menu toggle button (`aria-label="Toggle menu"`, `aria-controls="primary-nav"`, `aria-expanded` bound to state). Icon toggles between `close` and `menu` Material Symbols.
- Mobile menu closes when route changes or a nav link is clicked.
- Includes desktop contact CTA button (`mailto:${site.email}`) labeled `Contact`.
- Uses `navItems` from `src/data/site.ts`; Home link uses `end` matching for exact `/`.

### Footer behavior (`src/components/Footer.tsx`)
- Shows copyright: `© {site.currentYear} {site.name}`
- Shows social links: GitHub, LinkedIn, X (Twitter), Instagram
- No Astrofy template credit in current footer code (credit was removed/replaced in current state).

---

## 8) Design System / Styling (Current)

### Global style source
- `src/styles/globals.css` (imported once in `src/main.tsx`)
- Uses Tailwind v4 via `@import "tailwindcss";` and `@theme` token for font.
- Also uses custom utility/component classes (`@apply`) for the portfolio's visual system.

### Visual/theme characteristics (from globals.css)
- Dark zinc base (`body: bg-zinc-900 text-zinc-50`)
- Teal accent (`#2dd4bf` / teal-400 classes) used for highlights/buttons/accents
- Inter as default sans font
- Gradient headline text style (`.headline-1`, `.headline-2`)
- Reusable classes include: `.container`, `.section`, `.img-box`, `.img-cover`, `.btn`, `.btn-primary`, `.btn-outline`, `.btn-secondary`, `.navbar`, `.nav-link`, `.active-box`, `.card-surface`, `.reveal-up`, `.menu-btn`, `.label`, `.text-field`
- Material Symbols helper class: `.material-symbols-rounded`
- Lenis base CSS rules included
- Selection color customized to teal-tinted highlight

### Notes
- The design system is the visual foundation ("UI soul") and is intentionally reused across pages.
- Some components use direct Tailwind utility classes in JSX in addition to globals.css classes.

---

## 9) Data / Content Model (Centralized)

Primary source: `src/data/site.ts`

### Exported types
- `NavItem = { label: string; path: string; }`
- `Project = { slug: string; title: string; description: string; image: string; badge?: string; details: string[]; stack: string[]; liveUrl?: string; }`
- `StoreItem = { slug: string; title: string; description: string; price: string; oldPrice: string; image: string; badge?: string; affiliateUrl: string; }`
- `BlogPost = { slug: string; title: string; description: string; date: string; image: string; tag?: string; badge?: string; content: string[]; }`

### Exported data objects/arrays
- `site` (identity/contact/socials + `currentYear` getter)
- `navItems` (6 nav items)
- `projects` (5 placeholder projects)
- `services` (4 placeholder services; inline object array, no exported type alias)
- `storeItems` (3 placeholder store items)
- `blogPosts` (3 placeholder posts)

### Important implementation detail
- `site.currentYear` is a getter (`return new Date().getFullYear();`) used by Footer.

---

## 10) Hardcoded Static Texts & Values (Comprehensive)

This section lists hardcoded/static content and key values currently present in the codebase.

### A. `index.html` (static document metadata/assets)
- `<html lang="en">`
- Meta description: `Personal portfolio of Shahriar Tamjid, a Systems Architect focused on scalable data-intensive systems.`
- Meta author: `Shahriar Tamjid`
- Favicon link: `/favicon.ico` (`type="image/svg+xml"` attribute is present in tag)
- Google Fonts (Inter): `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap`
- Material Symbols Rounded stylesheet: `https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0`
- Page title: `Shahriar Tamjid`
- Root mount node: `<div id="root"></div>`

### B. `src/data/site.ts` (main content/config values)

#### `site`
- `name`: `"Shahriar Tamjid"`
- `firstName`: `"Tamjid"`
- `role`: `"Systems Architect"`
- `tagline`: `"Building scalable systems with clean, reliable engineering."`
- `bio`: `"I build full-stack applications and engineer the data-intensive systems behind them. Passionate about system design, backend architecture, and building the data and cloud infrastructure that powers modern software."`
- `email`: `"shahriartamjid@gmail.com"`
- `location`: `"Available for work"`
- `socials.github`: `"https://github.com/shahriar-tamjid"`
- `socials.linkedin`: `"https://www.linkedin.com/in/shahriar-tamjid"`
- `socials.twitter`: `"https://twitter.com/tamjidlive"`
- `socials.instagram`: `"https://instagram.com/tamjidlive"`

#### `navItems`
- `Home` → `/`
- `Projects` → `/projects`
- `Services` → `/services`
- `Store` → `/store`
- `Blog` → `/blog`
- `CV` → `/cv`

#### `projects` (5 items)
Common placeholder description (used by all 5):
- `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."`

Common image for all projects: `/post_img.webp`
Common live URL for all projects: `#`

1. `demo-project-1` — `Demo Project 1` — badge `NEW`
   - Details:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study."`
     - `"You can describe the problem, your approach, architecture decisions, and the outcome here. Keep it clear and focused on impact."`
     - `"Add links to the live demo, repository, or documentation when the project is ready to share."`
   - Stack: `React`, `TypeScript`, `Node.js`
2. `demo-project-2` — `Demo Project 2` — no badge
   - Details:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study."`
     - `"Use this space to explain the technical challenges, the solution you built, and what you learned from the project."`
   - Stack: `API Design`, `Backend`, `PostgreSQL`
3. `demo-project-3` — `Demo Project 3` — badge `FOSS`
   - Details:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study."`
     - `"Highlight open-source contributions, community impact, and the engineering decisions behind the project."`
   - Stack: `Open Source`, `Tooling`, `DX`
4. `demo-project-4` — `Demo Project 4` — no badge
   - Details:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study."`
     - `"Describe the system design, performance considerations, and reliability improvements delivered by this project."`
   - Stack: `System Design`, `Performance`, `Scalability`
5. `demo-project-5` — `Demo Project 5` — no badge
   - Details:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study."`
     - `"Use this page to document the product goals, implementation details, and measurable outcomes."`
   - Stack: `Product`, `Engineering`, `UX`

#### `services` (4 items)
Common placeholder description:
- `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."`

Items:
- `Service 1` (badge `NEW`)
- `Service 2`
- `Service 3` (badge `NEW`)
- `Service 4`

#### `storeItems` (3 items)
Common image: `/itemPreview.webp`
Common old price: `$25.5`
Common description:
- `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."`

Items:
1. `demo-item-1` — `Demo Item 1` — `$15` / `$25.5` — badge `Featured` — affiliate `https://example.com/affiliate/demo-item-1`
2. `demo-item-2` — `Demo Item 2` — `$10` / `$25.5` — no badge — affiliate `https://example.com/affiliate/demo-item-2`
3. `demo-item-3` — `Demo Item 3` — `$15` / `$25.5` — no badge — affiliate `https://example.com/affiliate/demo-item-3`

#### `blogPosts` (3 items)
Common image: `/post_img.webp`
Common description:
- `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."`

1. `demo-post-1` — `Demo Post 1` — date `Sep 10 2022` — tag `tokio`
   - Content:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content."`
     - `"Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur."`
     - `"Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Replace this with your real article when ready."`
2. `demo-post-2` — `Demo Post 2` — date `Sep 11 2022`
   - Content:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content."`
     - `"Use this page to share technical insights, lessons learned, or project breakdowns. Keep the writing clear and practical."`
3. `demo-post-3` — `Demo Post 3` — date `Sep 12 2022` — badge `Demo badge`
   - Content:
     - `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content."`
     - `"You can structure posts with sections, code examples, and key takeaways. This template keeps the layout clean and readable."`

### C. `src/pages/HomePage.tsx` (hardcoded UI/content values)
- Tech logo strip (ordered list, hardcoded in page):
  1. `AWS` → `/aws-svgrepo-com.svg`
  2. `Python` → `/python-svgrepo-com.svg`
  3. `PostgreSQL` → `/postgresql-svgrepo-com.svg`
  4. `Laravel` → `/laravel-svgrepo-com.svg`
  5. `React` → `/react-svgrepo-com.svg`
- Hero CTA labels/links:
  - `Let's Connect` (mailto link to `site.email`)
  - `Research Works` → `https://shahriar-tamjid.github.io/` (external link, new tab)
  - `View Projects` → `/projects`
- Hero image: `/portfolio-pic.jpg` (alt: ``Portrait of ${site.name}``)
- Section labels/headings/text:
  - `Work`
  - `Featured projects`
  - `See all`
  - `A selection of projects showcasing my focus on solid engineering and practical solutions.`
  - `Writing`
  - `Latest from the blog`
  - `All posts`
- Blog card button label: `Read More`
- Icon text values used: `arrow_outward`, `arrow_forward`
- Aria label: `Technologies I work with`
- Section IDs: `projects-heading`, `blog-heading`

### D. `src/components/Navbar.tsx`
- Brand image: `/profile-navbar.jpg` (alt: `Profile`)
- Fallback/brand text: `{site.name}`
- Menu button aria-label: `Toggle menu`
- Menu icon text toggles: `close` / `menu`
- Nav aria-label: `Primary`
- Contact CTA text: `Contact`

### E. `src/components/Footer.tsx`
- Copyright text pattern: `© {site.currentYear} {site.name}`
- Social labels: `GitHub`, `LinkedIn`, `X (Twitter)`, `Instagram`

### F. `src/components/ProjectCard.tsx`
- CTA label: `Read More`
- Icon: `arrow_forward`
- Badge examples come from data (`NEW`, `FOSS`)

### G. `src/pages/ProjectsPage.tsx`
- Eyebrow: `Portfolio`
- Heading: `Projects`
- Intro: `A collection of work and experiments. (Placeholder content — update with your real projects.)`
- Group headings (both): `Projects Header`
- Layout split: first 2 projects in group 1, remaining projects in group 2

### H. `src/pages/ProjectDetailPage.tsx`
- Not-found state:
  - Eyebrow: `Project`
  - Heading: `Project not found`
  - Message: `The project you're looking for doesn't exist.`
  - Button: `Back to projects`
- Detail page labels:
  - Back link text: `Back to projects`
  - Eyebrow: `Project`
  - Section heading: `Project overview`
  - Stack label: `Tech / Focus`
  - Primary action: `Visit Project` (shown only if `project.liveUrl` exists)
  - Secondary action: `All Projects`
- Icons: `arrow_back`, `arrow_outward`

### I. `src/pages/ServicesPage.tsx`
- Eyebrow: `What I do`
- Heading: `Services`
- Intro: `Placeholder service offerings. Replace these with your real services.`
- Service icon (Material Symbol): `terminal`

### J. `src/pages/StorePage.tsx`
- Eyebrow: `Shop`
- Heading: `Store`
- Intro: `Placeholder store items. Replace with your real products and affiliate links.`
- CTA button label: `Get It Now!`
- CTA icon: `arrow_outward`
- Affiliate link attributes: `target="_blank" rel="noopener noreferrer sponsored"`

### K. `src/pages/BlogPage.tsx`
- Eyebrow: `Writing`
- Heading: `Blog`
- Intro: `Thoughts, notes, and write-ups. (Placeholder posts for now.)`
- CTA label: `Read More`
- Tag display format: `#${post.tag}`
- Icon: `arrow_forward`

### L. `src/pages/BlogDetailPage.tsx`
- Not-found state:
  - Eyebrow: `Blog`
  - Heading: `Post not found`
  - Message: `The blog post you're looking for doesn't exist.`
  - Button: `Back to blog`
- Detail page labels:
  - Back link: `Back to blog`
  - Eyebrow: `Blog`
  - Footer action: `All posts`
- Tag display format: `#${post.tag}`
- Icon: `arrow_back`

### M. `src/pages/CvPage.tsx` (contains local hardcoded CV data)
- Eyebrow: `Resume`
- Heading: `Curriculum Vitae`
- Section headings: `Profile`, `Education`, `Experience`, `Certifications`, `Skills`

#### Education (hardcoded array)
1. `B.Sc. in Computer Science and Engineering` — `2019 to 2023 at Notre Dame University Bangladesh, Dhaka, Bangladesh`
2. `Higher Secondary Certificate (HSC)` — `2017 to 2019 at Notre Dame College, Dhaka, Bangladesh`
3. `Secondary School Certificate (SSC)` — `2007 to 2017 at St. Gregory's High School & College, Dhaka, Bangladesh`

#### Experience (hardcoded array)
1. `Software Engineer II` — `From 2025 to Present at Pridesys IT Ltd., Dhaka, Bangladesh`
   - Description: `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."`
2. `Software Engineer I` — `From 2023 to 2025 at Pridesys IT Ltd., Dhaka, Bangladesh`
   - Description: `"Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."`

#### Certifications (hardcoded array)
- `Certification Name (with link)`
- `Certification Name (with link)`
- Links currently point to `#`

#### Skills (hardcoded array)
- `AWS`, `Python`, `PostgreSQL`, `React (TypeScript)`, `Laravel (Rust)`, `Git`, `Docker`, `Kubernetes`, `Terraform`, `Redis`, `Apache Spark`, `Apache Airflow`, `Apache Kafka`, `dbt`, `Rust`
- A commented-out placeholder line also exists: `// const skills = Array.from({ length: 15 }, () => "Skill Name");`

### N. `src/pages/NotFoundPage.tsx`
- Eyebrow: `404`
- Heading: `Page not found`
- Message: `The page you're looking for doesn't exist or has been moved.`
- Button: `Go home` (links to `/`)

### O. `src/main.tsx`
- Error string: `"Root element (#root) was not found in index.html."`

### P. Accessibility / UI attribute strings (hardcoded)
- `aria-label="Toggle menu"`
- `aria-controls="primary-nav"`
- `aria-label="Primary"`
- `aria-label="Technologies I work with"`
- `aria-hidden="true"` used on decorative icons/shapes
- Image alts include: `Profile`, project/blog titles, ``Portrait of ${site.name}``

---

## 11) Page-by-Page Behavior Summary

### Home (`/`)
- Hero with availability/location pill, intro headline (`Hi, I'm {firstName}` + role), bio, CTA buttons (email, external research link, projects link).
- Tech logo strip (single row): AWS, Python, PostgreSQL, Laravel, React.
- Featured projects section: shows first 3 projects from `projects` using `ProjectCard`.
- Latest blog section: shows all `blogPosts` (currently 3) with inline cards and `Read More` links to detail pages.

### Projects (`/projects`)
- Listing page with intro.
- Two grouped sections (both labeled `Projects Header`).
- Group 1 renders `projects.slice(0, 2)`.
- Group 2 renders `projects.slice(2)`.
- Uses `ProjectCard` for each project.

### Project Detail (`/projects/:slug`)
- Looks up project by `slug` from `projects` array.
- If not found: shows "Project not found" message and back link.
- If found: shows back link, title, badge, description, hero image, overview paragraphs, stack chips, optional "Visit Project" external link, and "All Projects" link.

### Services (`/services`)
- Simple grid of service cards from `services` array.
- Each card shows terminal icon, optional badge, title, description.

### Store (`/store`)
- Grid of store items from `storeItems`.
- Each card shows image, title, optional badge, description, current price, old price (strikethrough), and `Get It Now!` affiliate CTA.
- Affiliate CTA opens in new tab with `rel="noopener noreferrer sponsored"`.

### Blog (`/blog`)
- Grid of blog post cards from `blogPosts`.
- Each card shows image, date, optional tag (`#tag`), optional badge, title, description, and `Read More` link to detail page.

### Blog Detail (`/blog/:slug`)
- Looks up post by `slug` from `blogPosts`.
- If not found: shows "Post not found" message and back link.
- If found: shows back link, title, date/tag/badge, description, hero image, full content paragraphs, and `All posts` button.

### CV (`/cv`)
- Renders Profile (uses `site.bio`), Education timeline, Experience timeline, Certifications list, Skills list.
- CV data (except profile bio) is hardcoded locally in `CvPage.tsx`, not in `site.ts`.

### 404 (`*`)
- Simple not-found page with `Go home` button.

---

## 12) Components (Reusable)

### `Reveal.tsx`
- Reusable Motion wrapper (`motion.div`).
- Props: `children`, `className`, `delay` (default `0`), `y` (default `24`), plus other `motion.div` props.
- Animation: fade/slide in on viewport enter (`opacity 0->1`, `y -> 0`), once only, viewport margin `-80px`, duration `0.7`, custom ease.

### `ProjectCard.tsx`
- Reusable card for project listings.
- Props: `title`, `description`, `image`, `badge?`, `to`.
- Includes hover lift (Motion + CSS transition), image zoom on hover, optional badge, and `Read More` link.

### `Navbar.tsx`
- Global responsive navigation with mobile toggle and desktop active-pill indicator.

### `Footer.tsx`
- Global footer with copyright and social links.

---

## 13) Public Assets (Current)

Files in `public/`:
- `aws-svgrepo-com.svg` (AWS logo; dark text fill adjusted to `#F4F4F5` for dark background; orange smile `#FF9900`)
- `favicon.ico` (referenced by `index.html`)
- `favicon.svg` (React logo SVG; present as asset)
- `itemPreview.webp` (store placeholder)
- `laravel-svgrepo-com.svg`
- `portfolio-pic.jpg` (used by Home hero)
- `post_img.webp` (used by projects/blog placeholders)
- `postgresql-svgrepo-com.svg`
- `profile-navbar.jpg` (used by Navbar brand)
- `profile.webp` (present, not currently referenced by code)
- `python-svgrepo-com.svg`
- `react-svgrepo-com.svg`
- `robots.txt`
- `social_img.webp` (present, not currently referenced by code)

---

## 14) Styling / UX Notes & Implementation Details

- Smooth scrolling is implemented with Lenis in `RootLayout` (not CSS-only smooth scroll behavior for the main experience).
- Route changes reset scroll to top manually.
- Home hero image uses `fetchPriority="high"` and explicit width/height.
- Project/blog/store images use `loading="lazy"`.
- External links generally use `target="_blank"` + `rel="noopener noreferrer"`; store affiliate CTA also includes `sponsored`.
- The project uses a mix of centralized data (`site.ts`) and some page-local hardcoded content (notably Home tech logo array and most CV content).
- `site.ts` contains a comment `// placeholder contact (kept as placeholder)` on email even though the email value is currently a real-looking address (`shahriartamjid@gmail.com`).

---

## 15) Known Quirks / Things an Agent Should Know

- **Stale README:** `README.md` does not fully match current code/content (this file is the accurate reference).
- **Dirty git state:** migration from Astro to React is reflected in git status (many deletions + new files).
- **Favicon mismatch note:** `index.html` links to `/favicon.ico`; `public/favicon.svg` also exists (React icon). If you want SVG favicon behavior, update `index.html` link.
- **Some assets unused by code:** `profile.webp`, `social_img.webp`, possibly `favicon.svg` depending on favicon choice.
- **CV data is local to `CvPage.tsx`** (not centralized in `site.ts`), unlike projects/blog/store/nav/site identity.
- **Home tech logos are local to `HomePage.tsx`** (not in `site.ts`).
- **Projects page group headings are placeholders** (`Projects Header` repeated).
- **Many projects/blog/store/services values are placeholder Lorem Ipsum/demo content**.
- **All project `liveUrl` values are currently `#`**.
- **No tests/lint script configured** in `package.json` (only `dev`, `build`, `preview`).
- **No router basename / deployment config customization** in Vite config; default Vite SPA setup.
- **TypeScript settings:** strict is on, but `noUnusedLocals`/`noUnusedParameters` are disabled.

---

## 16) Quick "Where to Edit" Guide

- **Site identity / social links / nav / projects / store / blog data:** `src/data/site.ts`
- **Home hero text/buttons + tech logo strip:** `src/pages/HomePage.tsx`
- **CV content (education/experience/certifications/skills):** `src/pages/CvPage.tsx`
- **Global layout / smooth scroll / scroll-to-top:** `src/layouts/RootLayout.tsx`
- **Navbar / footer:** `src/components/Navbar.tsx`, `src/components/Footer.tsx`
- **Project card UI:** `src/components/ProjectCard.tsx`
- **Animations:** `src/components/Reveal.tsx` (and Motion usage in cards)
- **Global styles/design tokens/classes:** `src/styles/globals.css`
- **Routes:** `src/App.tsx`
- **HTML metadata/fonts/title:** `index.html`
- **Static images/icons:** `public/`

---

## 17) Source-of-Truth Files (for fast onboarding)

If an agent reads only a few files first, read these in order:
1. `package.json`
2. `src/App.tsx`
3. `src/layouts/RootLayout.tsx`
4. `src/data/site.ts`
5. `src/pages/HomePage.tsx`
6. `src/components/Navbar.tsx`
7. `src/components/Footer.tsx`
8. `src/components/ProjectCard.tsx`
9. `src/pages/ProjectDetailPage.tsx`
10. `src/pages/BlogDetailPage.tsx`
11. `src/pages/CvPage.tsx`
12. `src/styles/globals.css`
13. `index.html`

This gives a complete understanding of structure, routing, content model, UI behavior, and styling.

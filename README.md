# Shahriar Tamjid — Portfolio

A premium, end-to-end personal portfolio website built from scratch with **React 19**, **TypeScript**, and **Vite**.

This project uses a custom design system from `src/styles/globals.css` as the visual foundation (the “UI soul” of the portfolio). It includes smooth scrolling, subtle animations, and a clean, modular code structure that is easy to maintain and extend.

---

## Project Overview

**Owner:** Shahriar Tamjid  
**Role:** Software Engineer

The website includes the main portfolio sections and dedicated detail pages:

- Home
- Projects (with dedicated project detail pages)
- Services
- Store (with affiliate “Get It Now!” links)
- Blog (with dedicated blog detail pages)
- CV / Resume
- 404 page

---

## Tech Stack

- **React 19** — UI library
- **TypeScript** — type safety and better developer experience
- **Vite** — fast dev server and production build tool
- **React Router** — client-side routing
- **Tailwind CSS v4** — utility classes (used alongside the custom global design system)
- **Lenis** — smooth scrolling
- **Motion** — animations (scroll/entrance effects)

---

## Getting Started

### Prerequisites

- Node.js 18+ (recommended: latest LTS)
- npm

### Install dependencies

```bash
npm install
```

### Start development server

```bash
npm run dev
```

### Create a production build

```bash
npm run build
```

### Preview the production build locally

```bash
npm run preview
```

---

## Project Structure

```text
public/
├── favicon.svg                 # React favicon
├── profile.webp                # Profile image
├── post_img.webp               # Placeholder project/blog image
└── ...                         # Other static assets

src/
├── components/                 # Reusable UI components
│   ├── Navbar.tsx              # Top navigation (desktop + mobile)
│   ├── Footer.tsx              # Global footer
│   ├── Reveal.tsx              # Reusable scroll animation wrapper (Motion)
│   └── ProjectCard.tsx         # Reusable project card with "Read More"
│
├── data/
│   └── site.ts                 # Centralized content/config (single source of truth)
│
├── layouts/
│   └── RootLayout.tsx          # Shared app shell (Navbar + Outlet + Footer + Lenis)
│
├── pages/                      # Route-level pages
│   ├── HomePage.tsx
│   ├── ProjectsPage.tsx
│   ├── ProjectDetailPage.tsx   # Dedicated project details (/projects/:slug)
│   ├── ServicesPage.tsx
│   ├── StorePage.tsx           # Store items with affiliate CTA buttons
│   ├── BlogPage.tsx
│   ├── BlogDetailPage.tsx      # Dedicated blog post page (/blog/:slug)
│   ├── CvPage.tsx
│   └── NotFoundPage.tsx
│
├── styles/
│   └── globals.css             # Design system / global styles (UI soul)
│
├── App.tsx                     # Route configuration
└── main.tsx                    # React app entry point

index.html                      # Vite HTML entry file
vite.config.ts                  # Vite configuration
tsconfig.json                   # TypeScript configuration
package.json                    # Scripts and dependencies
```

---

## How the Code Is Organized (React Best Practices)

This project follows practical React best practices to keep the code clean, readable, and scalable.

### 1. Clear separation of concerns
- **`pages/`** contains route-level screens.
- **`components/`** contains reusable UI pieces.
- **`layouts/`** contains the shared page shell.
- **`data/`** contains content/configuration.
- **`styles/`** contains the global design system.

This makes it easier to find code and change things safely.

### 2. Single source of truth for content
Most editable content is stored in `src/data/site.ts` (name, bio, links, projects, blog posts, store items, affiliate URLs).

This avoids duplicating text across multiple files and makes updates faster.

### 3. Reusable components
Common UI is built once and reused:
- `ProjectCard` for project listings
- `Reveal` for animation behavior
- `Navbar` and `Footer` for global layout

This keeps the UI consistent and reduces repeated code.

### 4. Route-based page structure
Routes are defined in `src/App.tsx` using React Router.  
Dedicated detail pages use dynamic route params:
- `/projects/:slug`
- `/blog/:slug`

This is a clean and scalable pattern for content detail pages.

### 5. Typed data and props (TypeScript)
The project uses TypeScript types for shared data structures (for example project/blog/store types in `src/data/site.ts`) and component props.

This helps catch mistakes early and makes the code easier to understand.

### 6. Shared layout with `<Outlet />`
`RootLayout.tsx` handles the common app frame (navbar, footer, smooth scroll, route scroll reset).  
Page components only focus on their own content.

### 7. Simple, readable side effects
`useEffect` is used only where needed:
- Lenis smooth-scroll initialization/cleanup
- Scroll-to-top on route change
- Mobile nav close on route change
- Active nav indicator positioning

Effects are small and focused, which keeps behavior predictable.

### 8. Accessible and semantic UI basics
The code uses semantic elements (`header`, `main`, `footer`, `section`, `article`, `nav`) and accessibility-friendly attributes where useful (`aria-label`, `aria-expanded`, `aria-controls`, `alt` text).

### 9. Styling consistency
The visual style is driven by `src/styles/globals.css` (custom theme/utilities) plus Tailwind utility classes for layout and spacing.  
This keeps the design consistent across pages.

---

## Content & Customization Guide

### Update personal info / site content
Edit:
- `src/data/site.ts`

You can change:
- Name, role, bio
- Email and social links
- Project cards and project detail content
- Blog posts and blog detail content
- Store items and affiliate links (`affiliateUrl`)

### Update design (colors, typography, buttons, UI feel)
Edit:
- `src/styles/globals.css`

### Update routing
Edit:
- `src/App.tsx`

### Update global layout behavior
Edit:
- `src/layouts/RootLayout.tsx`

Examples:
- Smooth scroll settings (Lenis)
- Route change scroll behavior
- Global page shell

---

## Notes

- The `store` page uses **“Get It Now!”** buttons that open affiliate/partner links.
- Project and blog cards use **“Read More”** buttons that open dedicated detail pages.
- Static assets (images/favicon) are stored in `public/`.

---

## Scripts

```bash
npm run dev      # Start local development server
npm run build    # Build for production
npm run preview  # Preview the production build
```

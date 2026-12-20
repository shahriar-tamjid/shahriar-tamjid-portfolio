/**
 * site.ts
 * --------------------------------------------------
 * This file stores the main website content in one place.
 *
 * Why this is useful:
 * - You can update text/data without touching page UI code.
 * - Pages and components read data from here.
 *
 * You can edit:
 * - Your name, role, bio, and social links
 * - Projects, blog posts, store items
 * - Affiliate links for store products
 */

export const site = {
  name: "Shahriar Tamjid",
  firstName: "Tamjid",
  role: "Systems Architect",
  // Short intro shown in hero.
  tagline: "Building scalable systems with clean, reliable engineering.",
  // Bio provided by the site owner.
  bio: "I build full-stack applications and engineer the data-intensive systems behind them. Passionate about system design, backend architecture, and building the data and cloud infrastructure that powers modern software.",
  email: "shahriartamjid@gmail.com", // placeholder contact (kept as placeholder)
  location: "Available for work",
  socials: {
    github: "https://github.com/shahriar-tamjid",
    linkedin: "https://www.linkedin.com/in/shahriar-tamjid",
    twitter: "https://twitter.com/tamjidlive",
    instagram: "https://instagram.com/tamjidlive"
  },
  get currentYear(): number {
    return new Date().getFullYear();
  },
} as const;

export type NavItem = {
  label: string;
  path: string;
};

/** Main navigation (matches the original site structure). */
export const navItems: NavItem[] = [
  { label: "Home", path: "/" },
  { label: "Projects", path: "/projects" },
  { label: "Services", path: "/services" },
  { label: "Store", path: "/store" },
  { label: "Blog", path: "/blog" },
  { label: "CV", path: "/cv" },
];

export type Project = {
  slug: string;
  title: string;
  description: string;
  image: string;
  badge?: string;
  /** Longer detail content shown on the dedicated project page. */
  details: string[];
  /** Tech/keywords shown on the detail page. */
  stack: string[];
  /** Optional external/live link. */
  liveUrl?: string;
};

/** Placeholder project data. */
export const projects: Project[] = [
  {
    slug: "demo-project-1",
    title: "Demo Project 1",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    image: "/post_img.webp",
    badge: "NEW",
    details: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study.",
      "You can describe the problem, your approach, architecture decisions, and the outcome here. Keep it clear and focused on impact.",
      "Add links to the live demo, repository, or documentation when the project is ready to share.",
    ],
    stack: ["React", "TypeScript", "Node.js"],
    liveUrl: "#",
  },
  {
    slug: "demo-project-2",
    title: "Demo Project 2",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    image: "/post_img.webp",
    details: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study.",
      "Use this space to explain the technical challenges, the solution you built, and what you learned from the project.",
    ],
    stack: ["API Design", "Backend", "PostgreSQL"],
    liveUrl: "#",
  },
  {
    slug: "demo-project-3",
    title: "Demo Project 3",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    image: "/post_img.webp",
    badge: "FOSS",
    details: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study.",
      "Highlight open-source contributions, community impact, and the engineering decisions behind the project.",
    ],
    stack: ["Open Source", "Tooling", "DX"],
    liveUrl: "#",
  },
  {
    slug: "demo-project-4",
    title: "Demo Project 4",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    image: "/post_img.webp",
    details: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study.",
      "Describe the system design, performance considerations, and reliability improvements delivered by this project.",
    ],
    stack: ["System Design", "Performance", "Scalability"],
    liveUrl: "#",
  },
  {
    slug: "demo-project-5",
    title: "Demo Project 5",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    image: "/post_img.webp",
    details: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study.",
      "Use this page to document the product goals, implementation details, and measurable outcomes.",
    ],
    stack: ["Product", "Engineering", "UX"],
    liveUrl: "#",
  },
];

/** Placeholder services data. */
export const services = [
  {
    title: "Service 1",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    badge: "NEW",
  },
  {
    title: "Service 2",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  },
  {
    title: "Service 3",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    badge: "NEW",
  },
  {
    title: "Service 4",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  },
];

export type StoreItem = {
  slug: string;
  title: string;
  description: string;
  price: string;
  oldPrice: string;
  image: string;
  badge?: string;
  /** Affiliate/partner link (replace with your real tracking URL). */
  affiliateUrl: string;
};

/** Placeholder store items. */
export const storeItems: StoreItem[] = [
  {
    slug: "demo-item-1",
    title: "Demo Item 1",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    price: "$15",
    oldPrice: "$25.5",
    image: "/itemPreview.webp",
    badge: "Featured",
    affiliateUrl: "https://example.com/affiliate/demo-item-1",
  },
  {
    slug: "demo-item-2",
    title: "Demo Item 2",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    price: "$10",
    oldPrice: "$25.5",
    image: "/itemPreview.webp",
    affiliateUrl: "https://example.com/affiliate/demo-item-2",
  },
  {
    slug: "demo-item-3",
    title: "Demo Item 3",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    price: "$15",
    oldPrice: "$25.5",
    image: "/itemPreview.webp",
    affiliateUrl: "https://example.com/affiliate/demo-item-3",
  },
];

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  image: string;
  tag?: string;
  badge?: string;
  /** Full post content (placeholder paragraphs). */
  content: string[];
};

/** Placeholder blog posts. */
export const blogPosts: BlogPost[] = [
  {
    slug: "demo-post-1",
    title: "Demo Post 1",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    date: "Sep 10 2022",
    image: "/post_img.webp",
    tag: "tokio",
    content: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
      "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Replace this with your real article when ready.",
    ],
  },
  {
    slug: "demo-post-2",
    title: "Demo Post 2",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    date: "Sep 11 2022",
    image: "/post_img.webp",
    content: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content.",
      "Use this page to share technical insights, lessons learned, or project breakdowns. Keep the writing clear and practical.",
    ],
  },
  {
    slug: "demo-post-3",
    title: "Demo Post 3",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    date: "Sep 12 2022",
    image: "/post_img.webp",
    badge: "Demo badge",
    content: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content.",
      "You can structure posts with sections, code examples, and key takeaways. This template keeps the layout clean and readable.",
    ],
  },
];

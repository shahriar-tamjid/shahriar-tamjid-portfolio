/**
 * Defaults for every editable page-copy string.
 *
 * These values must equal the original hardcoded strings exactly. They are
 * used by the seed script and as a compiled-in fallback in the UI, so a
 * missing database row can never break the page.
 */
export const PAGE_COPY_DEFAULTS = {
  // Shared
  "common.readMore": "Read More",

  // Navigation / footer
  "nav.contact": "Contact",
  "footer.socialsAria": "Social links",

  // Home
  "home.hero.greeting": "Hi, I'm",
  "home.hero.connectLabel": "Let's Connect",
  "home.hero.researchLabel": "Research Works",
  "home.hero.researchUrl": "https://shahriar-tamjid.github.io/",
  "home.hero.projectsLabel": "View Projects",
  "home.hero.projectsUrl": "/projects",
  "home.hero.techAria": "Technologies I work with",
  "home.work.eyebrow": "Work",
  "home.projects.heading": "Featured projects",
  "home.projects.seeAll": "See all",
  "home.projects.intro":
    "A selection of projects showcasing my focus on solid engineering and practical solutions.",
  "home.writing.eyebrow": "Writing",
  "home.blog.heading": "Latest from the blog",
  "home.blog.allPosts": "All posts",

  // Projects listing
  "projects.eyebrow": "Portfolio",
  "projects.heading": "Projects",
  "projects.intro":
    "A collection of work and experiments. (Placeholder content — update with your real projects.)",
  "projects.group1.heading": "Projects Header",
  "projects.group2.heading": "Projects Header",

  // Project detail
  "projectDetail.eyebrow": "Project",
  "projectDetail.backLink": "Back to projects",
  "projectDetail.overviewHeading": "Project overview",
  "projectDetail.stackLabel": "Tech / Focus",
  "projectDetail.visitLabel": "Visit Project",
  "projectDetail.allLabel": "All Projects",
  "projectDetail.notFound.eyebrow": "Project",
  "projectDetail.notFound.heading": "Project not found",
  "projectDetail.notFound.message": "The project you're looking for doesn't exist.",
  "projectDetail.notFound.button": "Back to projects",

  // Services
  "services.eyebrow": "What I do",
  "services.heading": "Services",
  "services.intro": "Placeholder service offerings. Replace these with your real services.",

  // Store
  "store.eyebrow": "Shop",
  "store.heading": "Store",
  "store.intro": "Placeholder store items. Replace with your real products and affiliate links.",
  "store.ctaLabel": "Get It Now!",

  // Blog listing
  "blog.eyebrow": "Writing",
  "blog.heading": "Blog",
  "blog.intro": "Thoughts, notes, and write-ups. (Placeholder posts for now.)",

  // Blog detail
  "blogDetail.eyebrow": "Blog",
  "blogDetail.backLink": "Back to blog",
  "blogDetail.allPosts": "All posts",
  "blogDetail.notFound.eyebrow": "Blog",
  "blogDetail.notFound.heading": "Post not found",
  "blogDetail.notFound.message": "The blog post you're looking for doesn't exist.",
  "blogDetail.notFound.button": "Back to blog",

  // CV
  "cv.eyebrow": "Resume",
  "cv.heading": "Curriculum Vitae",
  "cv.profile.heading": "Profile",
  "cv.education.heading": "Education",
  "cv.experience.heading": "Experience",
  "cv.certifications.heading": "Certifications",
  "cv.skills.heading": "Skills",
  "cv.education.template": "{start} to {end} at {institution}, {location}",
  "cv.experience.template": "From {start} to {end} at {company}, {location}",
  "cv.experience.present": "Present",

  // 404
  "notFound.eyebrow": "404",
  "notFound.heading": "Page not found",
  "notFound.message": "The page you're looking for doesn't exist or has been moved.",
  "notFound.button": "Go home",
} as const;

export type PageCopyKey = keyof typeof PAGE_COPY_DEFAULTS;

export const PAGE_COPY_KEYS = Object.keys(PAGE_COPY_DEFAULTS) as PageCopyKey[];

/** Groups used to display page copy in the admin UI. */
export const PAGE_COPY_GROUPS: Array<{ label: string; keys: PageCopyKey[] }> = [
  { label: "Shared", keys: ["common.readMore", "nav.contact", "footer.socialsAria"] },
  {
    label: "Home",
    keys: [
      "home.hero.greeting",
      "home.hero.connectLabel",
      "home.hero.researchLabel",
      "home.hero.researchUrl",
      "home.hero.projectsLabel",
      "home.hero.projectsUrl",
      "home.hero.techAria",
      "home.work.eyebrow",
      "home.projects.heading",
      "home.projects.seeAll",
      "home.projects.intro",
      "home.writing.eyebrow",
      "home.blog.heading",
      "home.blog.allPosts",
    ],
  },
  {
    label: "Projects",
    keys: [
      "projects.eyebrow",
      "projects.heading",
      "projects.intro",
      "projects.group1.heading",
      "projects.group2.heading",
      "projectDetail.eyebrow",
      "projectDetail.backLink",
      "projectDetail.overviewHeading",
      "projectDetail.stackLabel",
      "projectDetail.visitLabel",
      "projectDetail.allLabel",
      "projectDetail.notFound.eyebrow",
      "projectDetail.notFound.heading",
      "projectDetail.notFound.message",
      "projectDetail.notFound.button",
    ],
  },
  { label: "Services", keys: ["services.eyebrow", "services.heading", "services.intro"] },
  { label: "Store", keys: ["store.eyebrow", "store.heading", "store.intro", "store.ctaLabel"] },
  {
    label: "Blog",
    keys: [
      "blog.eyebrow",
      "blog.heading",
      "blog.intro",
      "blogDetail.eyebrow",
      "blogDetail.backLink",
      "blogDetail.allPosts",
      "blogDetail.notFound.eyebrow",
      "blogDetail.notFound.heading",
      "blogDetail.notFound.message",
      "blogDetail.notFound.button",
    ],
  },
  {
    label: "CV",
    keys: [
      "cv.eyebrow",
      "cv.heading",
      "cv.profile.heading",
      "cv.education.heading",
      "cv.experience.heading",
      "cv.certifications.heading",
      "cv.skills.heading",
      "cv.education.template",
      "cv.experience.template",
      "cv.experience.present",
    ],
  },
  {
    label: "404",
    keys: ["notFound.eyebrow", "notFound.heading", "notFound.message", "notFound.button"],
  },
];

/** Compiled-in fallback for a copy key. */
export function defaultCopy(key: PageCopyKey): string {
  return PAGE_COPY_DEFAULTS[key];
}

/** Fill `{placeholders}` in a template string. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? values[name] : match
  );
}

/** Format an ISO date (YYYY-MM-DD) in the original site format: "Sep 10 2022". */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function formatPostDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIndex < 0 || monthIndex > 11) return isoDate;
  return `${MONTHS[monthIndex]} ${day} ${match[1]}`;
}

/**
 * Seed content for a fresh database.
 * These values are copied from the original hardcoded site content
 * (site.ts, HomePage tech logos, CvPage data, page copy defaults).
 */
import { PAGE_COPY_DEFAULTS } from "../src/shared/copy-defaults";

export const seedSiteSettings = {
  name: "Shahriar Tamjid",
  firstName: "Tamjid",
  role: "Systems Architect",
  tagline: "Building scalable systems with clean, reliable engineering.",
  bio: "I build full-stack applications and engineer the data-intensive systems behind them. Passionate about system design, backend architecture, and building the data and cloud infrastructure that powers modern software.",
  email: "shahriartamjid@gmail.com",
  availabilityStatus: "Available for work",
  heroImage: "/portfolio-pic.jpg",
  navbarImage: "/profile-navbar.jpg",
  metaTitle: "Shahriar Tamjid",
  metaDescription:
    "Personal portfolio of Shahriar Tamjid, a Systems Architect focused on scalable data-intensive systems.",
};

export const seedSocials = [
  { platform: "github", label: "GitHub", url: "https://github.com/shahriar-tamjid" },
  { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/shahriar-tamjid" },
  { platform: "twitter", label: "X (Twitter)", url: "https://twitter.com/tamjidlive" },
  { platform: "instagram", label: "Instagram", url: "https://instagram.com/tamjidlive" },
];

export const seedNavItems = [
  { label: "Home", path: "/" },
  { label: "Projects", path: "/projects" },
  { label: "Services", path: "/services" },
  { label: "Store", path: "/store" },
  { label: "Blog", path: "/blog" },
  { label: "CV", path: "/cv" },
];

export const seedTechLogos = [
  { name: "AWS", imageUrl: "/aws-svgrepo-com.svg" },
  { name: "Python", imageUrl: "/python-svgrepo-com.svg" },
  { name: "PostgreSQL", imageUrl: "/postgresql-svgrepo-com.svg" },
  { name: "Laravel", imageUrl: "/laravel-svgrepo-com.svg" },
  { name: "React", imageUrl: "/react-svgrepo-com.svg" },
];

const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

export const seedProjects = [
  {
    slug: "demo-project-1",
    title: "Demo Project 1",
    description: LOREM,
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
    description: LOREM,
    image: "/post_img.webp",
    badge: null,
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
    description: LOREM,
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
    description: LOREM,
    image: "/post_img.webp",
    badge: null,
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
    description: LOREM,
    image: "/post_img.webp",
    badge: null,
    details: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This page is a placeholder for a full project case study.",
      "Use this page to document the product goals, implementation details, and measurable outcomes.",
    ],
    stack: ["Product", "Engineering", "UX"],
    liveUrl: "#",
  },
];

export const seedServices = [
  { title: "Service 1", description: LOREM, badge: "NEW", icon: "terminal" },
  { title: "Service 2", description: LOREM, badge: null, icon: "terminal" },
  { title: "Service 3", description: LOREM, badge: "NEW", icon: "terminal" },
  { title: "Service 4", description: LOREM, badge: null, icon: "terminal" },
];

export const seedStoreItems = [
  {
    slug: "demo-item-1",
    title: "Demo Item 1",
    description: LOREM,
    price: "$15",
    oldPrice: "$25.5",
    image: "/itemPreview.webp",
    badge: "Featured",
    affiliateUrl: "https://example.com/affiliate/demo-item-1",
  },
  {
    slug: "demo-item-2",
    title: "Demo Item 2",
    description: LOREM,
    price: "$10",
    oldPrice: "$25.5",
    image: "/itemPreview.webp",
    badge: null,
    affiliateUrl: "https://example.com/affiliate/demo-item-2",
  },
  {
    slug: "demo-item-3",
    title: "Demo Item 3",
    description: LOREM,
    price: "$15",
    oldPrice: "$25.5",
    image: "/itemPreview.webp",
    badge: null,
    affiliateUrl: "https://example.com/affiliate/demo-item-3",
  },
];

export const seedBlogPosts = [
  {
    slug: "demo-post-1",
    title: "Demo Post 1",
    description: LOREM,
    publishedOn: "2022-09-10",
    image: "/post_img.webp",
    tag: "tokio",
    badge: null,
    content: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
      "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Replace this with your real article when ready.",
    ],
  },
  {
    slug: "demo-post-2",
    title: "Demo Post 2",
    description: LOREM,
    publishedOn: "2022-09-11",
    image: "/post_img.webp",
    tag: null,
    badge: null,
    content: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content.",
      "Use this page to share technical insights, lessons learned, or project breakdowns. Keep the writing clear and practical.",
    ],
  },
  {
    slug: "demo-post-3",
    title: "Demo Post 3",
    description: LOREM,
    publishedOn: "2022-09-12",
    image: "/post_img.webp",
    tag: null,
    badge: "Demo badge",
    content: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. This is a placeholder for the full blog post content.",
      "You can structure posts with sections, code examples, and key takeaways. This template keeps the layout clean and readable.",
    ],
  },
];

export const seedCvEducation = [
  {
    title: "B.Sc. in Computer Science and Engineering",
    institution: "Notre Dame University Bangladesh",
    location: "Dhaka, Bangladesh",
    startYear: "2019",
    endYear: "2023",
  },
  {
    title: "Higher Secondary Certificate (HSC)",
    institution: "Notre Dame College",
    location: "Dhaka, Bangladesh",
    startYear: "2017",
    endYear: "2019",
  },
  {
    title: "Secondary School Certificate (SSC)",
    institution: "St. Gregory's High School & College",
    location: "Dhaka, Bangladesh",
    startYear: "2007",
    endYear: "2017",
  },
];

export const seedCvExperience = [
  {
    role: "Software Engineer II",
    company: "Pridesys IT Ltd.",
    location: "Dhaka, Bangladesh",
    startYear: "2025",
    endYear: null,
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
  {
    role: "Software Engineer I",
    company: "Pridesys IT Ltd.",
    location: "Dhaka, Bangladesh",
    startYear: "2023",
    endYear: "2025",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
];

export const seedCvCertifications = [
  { title: "Certification Name (with link)", url: "#" },
  { title: "Certification Name (with link)", url: "#" },
];

export const seedCvSkills = [
  "AWS",
  "Python",
  "PostgreSQL",
  "React (TypeScript)",
  "Laravel (Rust)",
  "Git",
  "Docker",
  "Kubernetes",
  "Terraform",
  "Redis",
  "Apache Spark",
  "Apache Airflow",
  "Apache Kafka",
  "dbt",
  "Rust",
].map((name) => ({ name }));

export const seedPageCopy: Record<string, string> = { ...PAGE_COPY_DEFAULTS };

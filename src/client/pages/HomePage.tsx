import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import ProjectCard from "../components/ProjectCard";
import { site, projects, blogPosts } from "../data/site";

// Tech logos shown under the hero buttons, in the exact order they should appear.
// Files live in the public/ folder, so they are referenced from the site root.
const techLogos = [
  { name: "AWS", src: "/aws-svgrepo-com.svg" },
  { name: "Python", src: "/python-svgrepo-com.svg" },
  { name: "PostgreSQL", src: "/postgresql-svgrepo-com.svg" },
  { name: "Laravel", src: "/laravel-svgrepo-com.svg" },
  { name: "React", src: "/react-svgrepo-com.svg" },
];

/**
 * HomePage
 * ------------------------------------------------------------
 * Landing page with hero, featured projects, and latest blog posts.
 * Structure mirrors the original portfolio while using the new design system.
 */
export default function HomePage() {
  return (
    <>
      {/* ==================== HERO ==================== */}
      <section className="section pt-32 lg:pt-40">
        <div className="container grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
          {/* Left: intro copy */}
          <div>
            <Reveal>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-zinc-50/5 px-3 py-1.5 text-sm text-zinc-300 ring-1 ring-inset ring-zinc-50/10">
                <span className="h-2 w-2 rounded-full bg-teal-400" />
                {site.location}
              </p>
            </Reveal>

            <Reveal delay={0.05}>
              <h1 className="headline-1">
                Hi, I&apos;m {site.firstName}.
                <br />
                <span className="text-zinc-200">{site.role}.</span>
              </h1>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 md:text-lg">
                {site.bio}
              </p>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href={`mailto:${site.email}`} className="btn btn-primary">
                  Let&apos;s Connect
                  <span className="material-symbols-rounded" aria-hidden="true">arrow_outward</span>
                </a>
                <a href="https://shahriar-tamjid.github.io/" target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                  Research Works
                  <span className="material-symbols-rounded" aria-hidden="true">arrow_outward</span>
                </a>
                <Link to="/projects" className="btn btn-outline">
                  View Projects
                </Link>
              </div>
            </Reveal>

            {/* Tech logo strip (single row, evenly spaced) */}
            <Reveal delay={0.2}>
              <ul
                className="mt-10 flex flex-nowrap items-center justify-between gap-4 border-t border-zinc-50/10 pt-6"
                aria-label="Technologies I work with"
              >
                {techLogos.map((logo) => (
                  <li key={logo.name} className="flex items-center">
                    <img
                      src={logo.src}
                      alt={logo.name}
                      loading="lazy"
                      className="h-8 w-auto object-contain sm:h-10"
                    />
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Right: profile image */}
          <Reveal delay={0.15} className="mx-auto w-full max-w-[420px]">
            <div className="relative">
              <div className="absolute -inset-1 rounded-[28px] bg-gradient-to-b from-teal-400/20 to-transparent blur-2xl" aria-hidden="true" />
              <figure className="img-box relative aspect-[4/5] rounded-[28px] ring-1 ring-inset ring-zinc-50/10">
                <img
                  src="/portfolio-pic.jpg"
                  alt={`Portrait of ${site.name}`}
                  className="img-cover"
                  width={800}
                  height={1000}
                  fetchPriority="high"
                />
              </figure>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ==================== FEATURED PROJECTS ==================== */}
      <section className="section" aria-labelledby="projects-heading">
        <div className="container">
          <Reveal>
            <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">Work</p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="projects-heading" className="headline-2">Featured projects</h2>
              <Link to="/projects" className="btn btn-outline">See all</Link>
            </div>
            <p className="mt-4 max-w-2xl text-zinc-400">
              A selection of projects showcasing my focus on solid engineering and practical solutions.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.slice(0, 3).map((project, i) => (
              <Reveal key={project.slug} delay={i * 0.06}>
                <ProjectCard
                  title={project.title}
                  description={project.description}
                  image={project.image}
                  badge={project.badge}
                  to={`/projects/${project.slug}`}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== LATEST BLOG POSTS ==================== */}
      <section className="section pb-20 lg:pb-32" aria-labelledby="blog-heading">
        <div className="container">
          <Reveal>
            <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">Writing</p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="blog-heading" className="headline-2">Latest from the blog</h2>
              <Link to="/blog" className="btn btn-outline">All posts</Link>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {blogPosts.map((post, i) => (
              <Reveal key={post.slug} delay={i * 0.06}>
                <article className="card-surface group overflow-hidden">
                  <figure className="img-box aspect-[16/9] overflow-hidden">
                    <img
                      src={post.image}
                      alt={post.title}
                      loading="lazy"
                      className="img-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </figure>
                  <div className="p-5">
                    <div className="flex items-center gap-3 text-xs text-zinc-400">
                      <span>{post.date}</span>
                      {post.badge && (
                        <span className="rounded-md bg-zinc-50/5 px-2 py-0.5 ring-1 ring-inset ring-zinc-50/10">
                          {post.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-lg font-semibold tracking-tight text-zinc-100">{post.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">{post.description}</p>
                    <div className="mt-5">
                      <Link to={`/blog/${post.slug}`} className="btn btn-outline inline-flex">
                        Read More
                        <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

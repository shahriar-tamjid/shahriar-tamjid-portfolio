import Reveal from "../components/Reveal";
import ProjectCard from "../components/ProjectCard";
import { projects } from "../data/site";

/**
 * ProjectsPage
 * ------------------------------------------------------------
 * Projects listing page (same structure/content grouping as original).
 * Each card links to a dedicated project detail page.
 */
export default function ProjectsPage() {
  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">Portfolio</p>
          <h1 className="headline-1">Projects</h1>
          <p className="mt-4 max-w-2xl text-zinc-400">
            A collection of work and experiments. (Placeholder content — update with your real projects.)
          </p>
        </Reveal>

        {/* Group 1 */}
        <Reveal className="mt-14">
          <h2 className="headline-2">Projects Header</h2>
        </Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.slice(0, 2).map((project, i) => (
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

        {/* Group 2 */}
        <Reveal className="mt-16">
          <h2 className="headline-2">Projects Header</h2>
        </Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.slice(2).map((project, i) => (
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
  );
}

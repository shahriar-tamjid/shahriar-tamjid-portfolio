import Reveal from "@/components/Reveal";
import ProjectCard from "@/components/ProjectCard";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";

/**
 * ProjectsPage
 * ------------------------------------------------------------
 * Projects listing page (same structure/content grouping as original).
 * Each card links to a dedicated project detail page.
 */
export default function ProjectsPage() {
  const { projects } = useBootstrapData();
  const copy = useCopy();

  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("projects.eyebrow")}</p>
          <h1 className="headline-1">{copy("projects.heading")}</h1>
          <p className="mt-4 max-w-2xl text-zinc-400">
            {copy("projects.intro")}
          </p>
        </Reveal>

        {/* Group 1 */}
        <Reveal className="mt-14">
          <h2 className="headline-2">{copy("projects.group1.heading")}</h2>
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
          <h2 className="headline-2">{copy("projects.group2.heading")}</h2>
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

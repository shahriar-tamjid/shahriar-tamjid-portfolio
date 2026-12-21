import { Link, useParams } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";

/**
 * ProjectDetailPage
 * ------------------------------------------------------------
 * Dedicated detail page for a single project.
 * Routed via /projects/:slug
 */
export default function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { projects } = useBootstrapData();
  const copy = useCopy();
  const project = projects.find((p) => p.slug === slug);

  // Simple not-found state for unknown slugs.
  if (!project) {
    return (
      <section className="section pt-32 lg:pt-40 pb-20">
        <div className="container">
          <Reveal>
            <p className="text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("projectDetail.notFound.eyebrow")}</p>
            <h1 className="headline-1 mt-3">{copy("projectDetail.notFound.heading")}</h1>
            <p className="mt-4 text-zinc-400">{copy("projectDetail.notFound.message")}</p>
            <Link to="/projects" className="btn btn-outline mt-8 inline-flex">{copy("projectDetail.notFound.button")}</Link>
          </Reveal>
        </div>
      </section>
    );
  }

  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container max-w-4xl">
        {/* Back link */}
        <Reveal>
          <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-teal-300">
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">arrow_back</span>
            {copy("projectDetail.backLink")}
          </Link>
        </Reveal>

        {/* Header */}
        <Reveal delay={0.05}>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("projectDetail.eyebrow")}</p>
            {project.badge && (
              <span className="rounded-lg bg-teal-400/10 px-2.5 py-1 text-[11px] font-medium text-teal-300 ring-1 ring-inset ring-teal-400/20">
                {project.badge}
              </span>
            )}
          </div>
          <h1 className="headline-1 mt-3">{project.title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-400">{project.description}</p>
        </Reveal>

        {/* Hero image */}
        <Reveal delay={0.1} className="mt-10">
          <figure className="img-box aspect-[16/9] rounded-2xl ring-1 ring-inset ring-zinc-50/10">
            <img src={project.image} alt={project.title} className="img-cover" />
          </figure>
        </Reveal>

        {/* Details */}
        <Reveal delay={0.15} className="mt-10">
          <div className="card-surface p-6 md:p-8">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-100">{copy("projectDetail.overviewHeading")}</h2>
            <div className="mt-4 space-y-4">
              {project.details.map((paragraph, i) => (
                <p key={i} className="leading-relaxed text-zinc-400">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Stack */}
            <div className="mt-8 border-t border-zinc-50/10 pt-6">
              <p className="text-sm font-medium text-zinc-200">{copy("projectDetail.stackLabel")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-zinc-50/5 px-3 py-1.5 text-sm text-zinc-300 ring-1 ring-inset ring-zinc-50/10"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-wrap gap-3">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary inline-flex"
                >
                  {copy("projectDetail.visitLabel")}
                  <span className="material-symbols-rounded" aria-hidden="true">arrow_outward</span>
                </a>
              )}
              <Link to="/projects" className="btn btn-outline inline-flex">
                {copy("projectDetail.allLabel")}
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

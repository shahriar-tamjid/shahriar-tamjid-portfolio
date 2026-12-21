import { Link, useParams } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";
import { formatPostDate } from "@shared/copy-defaults";

/**
 * BlogDetailPage
 * ------------------------------------------------------------
 * Dedicated detail page for a single blog post.
 * Routed via /blog/:slug
 */
export default function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { blogPosts } = useBootstrapData();
  const copy = useCopy();
  const post = blogPosts.find((p) => p.slug === slug);

  // Simple not-found state for unknown slugs.
  if (!post) {
    return (
      <section className="section pt-32 lg:pt-40 pb-20">
        <div className="container">
          <Reveal>
            <p className="text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("blogDetail.notFound.eyebrow")}</p>
            <h1 className="headline-1 mt-3">{copy("blogDetail.notFound.heading")}</h1>
            <p className="mt-4 text-zinc-400">{copy("blogDetail.notFound.message")}</p>
            <Link to="/blog" className="btn btn-outline mt-8 inline-flex">{copy("blogDetail.notFound.button")}</Link>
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
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-teal-300">
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">arrow_back</span>
            {copy("blogDetail.backLink")}
          </Link>
        </Reveal>

        {/* Header */}
        <Reveal delay={0.05}>
          <p className="mt-6 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("blogDetail.eyebrow")}</p>
          <h1 className="headline-1 mt-3">{post.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-zinc-400">
            <span>{formatPostDate(post.publishedOn)}</span>
            {post.tag && (
              <span className="rounded-md bg-zinc-50/5 px-2 py-0.5 ring-1 ring-inset ring-zinc-50/10">
                #{post.tag}
              </span>
            )}
            {post.badge && (
              <span className="rounded-md bg-teal-400/10 px-2 py-0.5 text-teal-300 ring-1 ring-inset ring-teal-400/20">
                {post.badge}
              </span>
            )}
          </div>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-400">{post.description}</p>
        </Reveal>

        {/* Hero image */}
        <Reveal delay={0.1} className="mt-10">
          <figure className="img-box aspect-[16/9] rounded-2xl ring-1 ring-inset ring-zinc-50/10">
            <img src={post.image} alt={post.title} className="img-cover" />
          </figure>
        </Reveal>

        {/* Content */}
        <Reveal delay={0.15} className="mt-10">
          <article className="card-surface p-6 md:p-8">
            <div className="space-y-5">
              {post.content.map((paragraph, i) => (
                <p key={i} className="leading-relaxed text-zinc-300">
                  {paragraph}
                </p>
              ))}
            </div>
          </article>
        </Reveal>

        {/* Footer action */}
        <Reveal delay={0.2} className="mt-8">
          <Link to="/blog" className="btn btn-outline inline-flex">
            <span className="material-symbols-rounded" aria-hidden="true">arrow_back</span>
            {copy("blogDetail.allPosts")}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

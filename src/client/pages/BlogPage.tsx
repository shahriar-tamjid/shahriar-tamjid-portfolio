import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";
import { formatPostDate } from "@shared/copy-defaults";

/**
 * BlogPage
 * ------------------------------------------------------------
 * Blog listing page. Each post links to a dedicated detail page.
 */
export default function BlogPage() {
  const { blogPosts } = useBootstrapData();
  const copy = useCopy();

  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("blog.eyebrow")}</p>
          <h1 className="headline-1">{copy("blog.heading")}</h1>
          <p className="mt-4 max-w-2xl text-zinc-400">
            {copy("blog.intro")}
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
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
                  <h2 className="mt-3 text-lg font-semibold tracking-tight text-zinc-100">{post.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{post.description}</p>

                  {/* Read more action */}
                  <div className="mt-5">
                    <Link to={`/blog/${post.slug}`} className="btn btn-outline inline-flex">
                      {copy("common.readMore")}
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
  );
}

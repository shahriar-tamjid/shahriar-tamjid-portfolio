import Reveal from "@/components/Reveal";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";

/**
 * StorePage
 * ------------------------------------------------------------
 * Store listing page.
 * Each item includes a "Get It Now!" affiliate CTA button.
 */
export default function StorePage() {
  const { storeItems } = useBootstrapData();
  const copy = useCopy();

  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("store.eyebrow")}</p>
          <h1 className="headline-1">{copy("store.heading")}</h1>
          <p className="mt-4 max-w-2xl text-zinc-400">
            {copy("store.intro")}
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {storeItems.map((item, i) => (
            <Reveal key={item.slug} delay={i * 0.06}>
              <article className="card-surface group overflow-hidden">
                <figure className="img-box aspect-[4/3] overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="img-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </figure>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-100">{item.title}</h2>
                    {item.badge && (
                      <span className="rounded-lg bg-teal-400/10 px-2.5 py-1 text-[11px] font-medium text-teal-300 ring-1 ring-inset ring-teal-400/20">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.description}</p>

                  <div className="mt-4 flex items-center gap-3">
                    <span className="text-lg font-semibold text-zinc-100">{item.price}</span>
                    <span className="text-sm text-zinc-500 line-through">{item.oldPrice}</span>
                  </div>

                  {/* Affiliate CTA */}
                  <div className="mt-5">
                    <a
                      href={item.affiliateUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="btn btn-primary inline-flex"
                    >
                      {copy("store.ctaLabel")}
                      <span className="material-symbols-rounded" aria-hidden="true">arrow_outward</span>
                    </a>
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

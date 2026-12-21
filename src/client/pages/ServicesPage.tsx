import Reveal from "@/components/Reveal";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";

/**
 * ServicesPage
 * ------------------------------------------------------------
 * Services listing page (placeholder content, same structure as original).
 */
export default function ServicesPage() {
  const { services } = useBootstrapData();
  const copy = useCopy();

  return (
    <section className="section pt-32 lg:pt-40 pb-20 lg:pb-32">
      <div className="container">
        <Reveal>
          <p className="mb-3 text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("services.eyebrow")}</p>
          <h1 className="headline-1">{copy("services.heading")}</h1>
          <p className="mt-4 max-w-2xl text-zinc-400">
            {copy("services.intro")}
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {services.map((service, i) => (
            <Reveal key={service.id} delay={i * 0.06}>
              <article className="card-surface p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-teal-400/10 text-teal-300 ring-1 ring-inset ring-teal-400/20">
                    <span className="material-symbols-rounded" aria-hidden="true">{service.icon}</span>
                  </div>
                  {service.badge && (
                    <span className="rounded-lg bg-teal-400/10 px-2.5 py-1 text-[11px] font-medium tracking-wide text-teal-300 ring-1 ring-inset ring-teal-400/20">
                      {service.badge}
                    </span>
                  )}
                </div>
                <h2 className="mt-5 text-xl font-semibold tracking-tight text-zinc-100">{service.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{service.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

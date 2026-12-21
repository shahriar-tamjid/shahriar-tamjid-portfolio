import { Link } from "react-router-dom";
import Reveal from "@/components/Reveal";
import { useCopy } from "@/hooks/useBootstrap";

/**
 * NotFoundPage
 * ------------------------------------------------------------
 * Simple 404 page styled to match the portfolio.
 */
export default function NotFoundPage() {
  const copy = useCopy();

  return (
    <section className="section pt-32 lg:pt-40 pb-20">
      <div className="container">
        <Reveal className="mx-auto max-w-xl text-center">
          <p className="text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">{copy("notFound.eyebrow")}</p>
          <h1 className="headline-1 mx-auto mt-3">{copy("notFound.heading")}</h1>
          <p className="mt-4 text-zinc-400">
            {copy("notFound.message")}
          </p>
          <Link to="/" className="btn btn-primary mx-auto mt-8 inline-flex">
            {copy("notFound.button")}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

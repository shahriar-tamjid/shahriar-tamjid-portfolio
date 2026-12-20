import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";

/**
 * NotFoundPage
 * ------------------------------------------------------------
 * Simple 404 page styled to match the portfolio.
 */
export default function NotFoundPage() {
  return (
    <section className="section pt-32 lg:pt-40 pb-20">
      <div className="container">
        <Reveal className="mx-auto max-w-xl text-center">
          <p className="text-sm font-medium tracking-[0.18em] text-teal-300 uppercase">404</p>
          <h1 className="headline-1 mx-auto mt-3">Page not found</h1>
          <p className="mt-4 text-zinc-400">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
          <Link to="/" className="btn btn-primary mx-auto mt-8 inline-flex">
            Go home
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

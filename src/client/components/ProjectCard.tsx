import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { useCopy } from "@/hooks/useBootstrap";

type ProjectCardProps = {
  title: string;
  description: string;
  image: string;
  badge?: string | null;
  /** Link to the project's detail page. */
  to: string;
};

/**
 * ProjectCard.tsx
 * --------------------------------------------------
 * This component shows one project card.
 * It is reused on the Home page and Projects page.
 *
 * The "Read More" button takes the user to a dedicated project page.
 */
export default function ProjectCard({ title, description, image, badge, to }: ProjectCardProps) {
  const copy = useCopy();

  return (
    <motion.article
      className="card-surface group overflow-hidden transition-transform duration-300 hover:-translate-y-1"
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
    >
      {/* Project image */}
      <figure className="img-box aspect-[16/9] overflow-hidden">
        <img
          src={image}
          alt={title}
          loading="lazy"
          className="img-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </figure>

      {/* Project text content */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold tracking-tight text-zinc-100">{title}</h3>

          {/* Optional small badge (e.g. NEW, FOSS) */}
          {badge && (
            <span className="shrink-0 rounded-lg bg-teal-400/10 px-2.5 py-1 text-[11px] font-medium tracking-wide text-teal-300 ring-1 ring-inset ring-teal-400/20">
              {badge}
            </span>
          )}
        </div>

        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{description}</p>

        {/* Button to open the full project page */}
        <div className="mt-5">
          <Link to={to} className="btn btn-outline inline-flex">
            {copy("common.readMore")}
            <span className="material-symbols-rounded" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

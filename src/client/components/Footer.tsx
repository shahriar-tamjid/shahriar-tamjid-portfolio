import { site } from "../data/site";

/**
 * Footer.tsx
 * --------------------------------------------------
 * This component shows the bottom footer on every page.
 * It includes copyright text and social links.
 */
export default function Footer() {
  return (
    <footer className="border-t border-zinc-50/10 py-10">
      <div className="container flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
        {/* Left side: copyright and credit */}
        <div>
          <p className="text-sm text-zinc-300">&copy; {site.currentYear} {site.name}</p>
        </div>

        {/* Right side: social links */}
        <div className="flex items-center gap-4 text-sm text-zinc-400">
          <a href={site.socials.github} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-teal-300">
            GitHub
          </a>
          <a href={site.socials.linkedin} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-teal-300">
            LinkedIn
          </a>
          <a href={site.socials.twitter} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-teal-300">
            X (Twitter)
          </a>
          <a href={site.socials.instagram} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-teal-300">
            Instagram
          </a>
        </div>
      </div>
    </footer>
  );
}

import { useBootstrapData } from "@/hooks/useBootstrap";

/**
 * Footer.tsx
 * --------------------------------------------------
 * This component shows the bottom footer on every page.
 * It includes copyright text and social links.
 */
export default function Footer() {
  const { settings, socials } = useBootstrapData();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-50/10 py-10">
      <div className="container flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
        {/* Left side: copyright and credit */}
        <div>
          <p className="text-sm text-zinc-300">&copy; {currentYear} {settings.name}</p>
        </div>

        {/* Right side: social links */}
        <div className="flex items-center gap-4 text-sm text-zinc-400">
          {socials.map((social) => (
            <a
              key={social.id}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-teal-300"
            >
              {social.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

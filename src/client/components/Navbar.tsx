import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useBootstrapData, useCopy } from "@/hooks/useBootstrap";

/**
 * Navbar.tsx
 * --------------------------------------------------
 * This component shows the top navigation bar.
 *
 * How it works:
 * - On desktop: links are visible in one row.
 * - On mobile: a menu button opens/closes the nav.
 * - The white "active box" moves behind the current page link (desktop).
 */
export default function Navbar() {
  // Controls mobile menu open/close state.
  const [open, setOpen] = useState(false);

  // Refs are used to measure link positions for the active box.
  const navRef = useRef<HTMLDivElement | null>(null);
  const activeBoxRef = useRef<HTMLSpanElement | null>(null);

  const location = useLocation();
  const { settings, nav: navItems } = useBootstrapData();
  const copy = useCopy();

  // Close mobile menu when user goes to a different page.
  // Adjusting state during render (instead of in an effect) keeps the same
  // behaviour and avoids an extra render pass.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  // Move the active white box behind the current desktop link.
  useEffect(() => {
    const nav = navRef.current;
    const box = activeBoxRef.current;
    if (!nav || !box) return;

    const activeLink = nav.querySelector<HTMLAnchorElement>("a.nav-link.active-desktop");

    // If no active link is found, hide the box.
    if (!activeLink) {
      box.style.opacity = "0";
      return;
    }

    // Place the box exactly behind the active link.
    box.style.opacity = "1";
    box.style.top = `${activeLink.offsetTop}px`;
    box.style.left = `${activeLink.offsetLeft}px`;
    box.style.width = `${activeLink.offsetWidth}px`;
    box.style.height = `${activeLink.offsetHeight}px`;
  }, [location.pathname, open]);

  return (
    <header className="fixed top-0 left-0 z-50 w-full">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 lg:px-8">
        {/* Brand / logo */}
        <Link to="/" className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-400 text-sm font-bold text-zinc-950">
            <img src={settings.navbarImage} alt="Profile" className="img-cover rounded-[28px]" />
          </div>
          <span className="hidden text-sm font-medium tracking-wide text-zinc-200 sm:block">
            {settings.name}
          </span>
        </Link>

        {/* Navigation area */}
        <div className="relative">
          {/* Mobile menu button */}
          <button
            type="button"
            className="menu-btn a1"
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="primary-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="material-symbols-rounded text-[20px] text-zinc-50">
              {open ? "close" : "menu"}
            </span>
          </button>

          {/* Nav links */}
          <nav
            id="primary-nav"
            ref={navRef}
            className={`navbar md:relative ${open ? "active" : ""}`}
            aria-label="Primary"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"} // Only mark Home active on exact "/"
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active active-desktop" : ""}`
                }
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}

            {/* White active indicator (desktop only) */}
            <span
              ref={activeBoxRef}
              className="active-box hidden md:block !right-auto"
              aria-hidden="true"
              style={{ opacity: 0 }}
            />
          </nav>
        </div>

        {/* Contact button (desktop) */}
        <a href={`mailto:${settings.email}`} className="btn btn-primary hidden md:inline-flex">
          {copy("nav.contact")}
        </a>
      </div>
    </header>
  );
}

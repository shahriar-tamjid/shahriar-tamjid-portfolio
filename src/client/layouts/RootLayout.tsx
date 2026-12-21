import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Lenis from "lenis";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import NotFoundPage from "@/pages/NotFoundPage";
import { useBootstrap } from "@/hooks/useBootstrap";

/**
 * RootLayout.tsx
 * --------------------------------------------------
 * This is the shared layout for every page.
 *
 * It includes:
 * 1. Navbar (top navigation)
 * 2. Page content (changes based on the route)
 * 3. Footer
 *
 * It also handles:
 * - Smooth scrolling with Lenis
 * - Scroll reset when the user opens a new page
 * - Waiting for the site content before rendering the page
 */
export default function RootLayout() {
  const location = useLocation();
  const { status, data } = useBootstrap();

  // Start Lenis smooth scrolling when the app loads.
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.1,      // Scroll speed/feel
      smoothWheel: true,  // Smooth mouse wheel scrolling
      wheelMultiplier: 1, // Keep normal wheel sensitivity
    });

    let frameId = 0;

    // This loop updates Lenis on every animation frame.
    const raf = (time: number) => {
      lenis.raf(time);
      frameId = requestAnimationFrame(raf);
    };

    frameId = requestAnimationFrame(raf);

    // Cleanup when layout unmounts.
    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
    };
  }, []);

  // When route changes, move the page back to the top.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  // Keep the document title and meta description in sync with site settings.
  useEffect(() => {
    if (!data) return;
    if (data.settings.metaTitle) document.title = data.settings.metaTitle;
    if (data.settings.metaDescription) {
      let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "description";
        document.head.appendChild(meta);
      }
      meta.content = data.settings.metaDescription;
    }
  }, [data]);

  // While content loads, show the same page background (no flash, no spinner).
  if (status === "pending") {
    return <div className="min-h-screen bg-zinc-900" aria-busy="true" />;
  }

  // If the content request fails, show the existing 404/error style.
  if (status === "error") {
    return (
      <div className="min-h-screen bg-zinc-900 text-zinc-50">
        <main>
          <NotFoundPage />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-50">
      {/* Global navigation */}
      <Navbar />

      {/* The current page will be rendered here */}
      <main>
        <Outlet />
      </main>

      {/* Global footer */}
      <Footer />
    </div>
  );
}

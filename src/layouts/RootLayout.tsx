import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Lenis from "lenis";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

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
 */
export default function RootLayout() {
  const location = useLocation();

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

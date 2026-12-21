import { Suspense, lazy } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import RootLayout from "@/layouts/RootLayout";
import HomePage from "@/pages/HomePage";
import ProjectsPage from "@/pages/ProjectsPage";
import ProjectDetailPage from "@/pages/ProjectDetailPage";
import ServicesPage from "@/pages/ServicesPage";
import StorePage from "@/pages/StorePage";
import BlogPage from "@/pages/BlogPage";
import BlogDetailPage from "@/pages/BlogDetailPage";
import CvPage from "@/pages/CvPage";
import NotFoundPage from "@/pages/NotFoundPage";
import { queryClient } from "@/lib/queryClient";

// The admin CMS is code-split so it never affects the public bundle.
const AdminApp = lazy(() => import("@/admin/AdminApp"));

/**
 * App.tsx
 * --------------------------------------------------
 * This file defines all website routes (URLs).
 *
 * Main pages:
 * - /            -> Home
 * - /projects    -> Projects list
 * - /services    -> Services
 * - /store       -> Store
 * - /blog        -> Blog list
 * - /cv          -> CV / Resume
 *
 * Detail pages:
 * - /projects/:slug -> One project's full details
 * - /blog/:slug     -> One blog post's full details
 *
 * Admin (private, lazy-loaded, outside RootLayout):
 * - /admin/*     -> CMS
 */
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Admin renders outside the public layout (no navbar, footer or Lenis). */}
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<div className="admin-root min-h-screen bg-zinc-900" />}>
                <AdminApp />
              </Suspense>
            }
          />

          {/* RootLayout wraps every public page with the navbar, footer, and smooth scroll. */}
          <Route element={<RootLayout />}>
            <Route path="/" element={<HomePage />} />

            {/* Project pages */}
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />

            {/* Other main pages */}
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/store" element={<StorePage />} />

            {/* Blog pages */}
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />

            <Route path="/cv" element={<CvPage />} />

            {/* Fallback page for unknown URLs */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

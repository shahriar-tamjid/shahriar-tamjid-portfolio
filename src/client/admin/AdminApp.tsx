import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ADMIN_UNAUTHORIZED_EVENT,
  fetchMe,
  logout,
  takeReturnPath,
} from "@/admin/lib/adminApi";
import { LoadingBlock, ToastProvider, confirmLeaveIfDirty, useToast } from "@/admin/components/ui";
import LoginPage from "@/admin/pages/LoginPage";
import "./admin.css";

// Every admin screen is code-split inside the admin chunk.
const DashboardPage = lazy(() => import("@/admin/pages/DashboardPage"));
const SettingsPage = lazy(() => import("@/admin/pages/SettingsPage"));
const CopyPage = lazy(() => import("@/admin/pages/CopyPage"));
const CvPage = lazy(() => import("@/admin/pages/CvPage"));
const MediaPage = lazy(() => import("@/admin/pages/MediaPage"));

const ProjectsListPage = lazy(() =>
  import("@/admin/pages/ProjectsPages").then((module) => ({ default: module.ProjectsListPage }))
);
const ProjectEditor = lazy(() =>
  import("@/admin/pages/ProjectsPages").then((module) => ({ default: module.ProjectEditor }))
);
const ServicesListPage = lazy(() =>
  import("@/admin/pages/ServicesPages").then((module) => ({ default: module.ServicesListPage }))
);
const ServiceEditor = lazy(() =>
  import("@/admin/pages/ServicesPages").then((module) => ({ default: module.ServiceEditor }))
);
const StoreListPage = lazy(() =>
  import("@/admin/pages/StorePages").then((module) => ({ default: module.StoreListPage }))
);
const StoreEditor = lazy(() =>
  import("@/admin/pages/StorePages").then((module) => ({ default: module.StoreEditor }))
);
const BlogListPage = lazy(() =>
  import("@/admin/pages/BlogPages").then((module) => ({ default: module.BlogListPage }))
);
const BlogEditor = lazy(() =>
  import("@/admin/pages/BlogPages").then((module) => ({ default: module.BlogEditor }))
);

const NAV_LINKS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/settings", label: "Site settings" },
  { to: "/admin/copy", label: "Page copy" },
  { to: "/admin/projects", label: "Projects" },
  { to: "/admin/services", label: "Services" },
  { to: "/admin/store", label: "Store" },
  { to: "/admin/blog", label: "Blog" },
  { to: "/admin/cv", label: "CV" },
  { to: "/admin/media", label: "Media" },
];

/** Admin root: sets noindex, provides toasts, renders admin routes outside the public layout. */
export default function AdminApp() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    document.title = "Admin — Portfolio CMS";
    const previousLenis = document.documentElement.classList.contains("lenis");
    return () => {
      meta.remove();
      if (previousLenis) document.documentElement.classList.remove("lenis");
    };
  }, []);

  return (
    <ToastProvider>
      <div className="admin-root">
        <Suspense fallback={<div className="admin-main"><LoadingBlock /></div>}>
          <Routes>
            <Route path="login" element={<LoginPage />} />
            <Route element={<AdminShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="copy" element={<CopyPage />} />
              <Route path="projects" element={<ProjectsListPage />} />
              <Route path="projects/new" element={<ProjectEditor />} />
              <Route path="projects/:id" element={<ProjectEditor />} />
              <Route path="services" element={<ServicesListPage />} />
              <Route path="services/new" element={<ServiceEditor />} />
              <Route path="services/:id" element={<ServiceEditor />} />
              <Route path="store" element={<StoreListPage />} />
              <Route path="store/new" element={<StoreEditor />} />
              <Route path="store/:id" element={<StoreEditor />} />
              <Route path="blog" element={<BlogListPage />} />
              <Route path="blog/new" element={<BlogEditor />} />
              <Route path="blog/:id" element={<BlogEditor />} />
              <Route path="cv" element={<CvPage />} />
              <Route path="media" element={<MediaPage />} />
              <Route
                path="*"
                element={
                  <div className="admin-stack">
                    <h1 className="admin-title">Page not found</h1>
                    <p className="admin-subtitle">This admin page does not exist.</p>
                    <Link className="admin-btn admin-btn-primary" to="/admin" style={{ maxWidth: "max-content" }}>
                      Go to dashboard
                    </Link>
                  </div>
                }
              />
            </Route>
          </Routes>
        </Suspense>
      </div>
    </ToastProvider>
  );
}

function AdminShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [returnPath] = useState(() => takeReturnPath());

  const me = useQuery({ queryKey: ["admin", "me"], queryFn: fetchMe, staleTime: 30_000, retry: false });

  // On 401 from any admin request: drop the session cache and go to login with a return path.
  useEffect(() => {
    const onUnauthorized = () => {
      qc.setQueryData(["admin", "me"], { authenticated: false });
      const next = `${window.location.pathname}${window.location.search}`;
      toast("Your session has expired. Sign in again.", "error");
      navigate(`/admin/login?next=${encodeURIComponent(next)}`, { replace: true });
    };
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, onUnauthorized);
  }, [navigate, qc, toast]);

  if (me.isPending) {
    return (
      <div className="admin-main">
        <LoadingBlock label="Checking your session" />
      </div>
    );
  }

  if (!me.data?.authenticated) {
    const next = `${location.pathname}${location.search}`;
    const target = next && next !== "/admin" ? `/admin/login?next=${encodeURIComponent(next)}` : "/admin/login";
    return <Navigate to={target} replace />;
  }

  if (returnPath && location.pathname === "/admin") {
    return <Navigate to={returnPath} replace />;
  }

  const user = me.data.user;

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Even if the request failed, clear local state and go to login.
    }
    qc.setQueryData(["admin", "me"], { authenticated: false });
    qc.removeQueries({ predicate: (query) => Array.isArray(query.queryKey) && query.queryKey[0] === "admin" });

    toast("Signed out.");
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="admin-shell">
      <aside id="admin-sidebar" className={`admin-sidebar${menuOpen ? " is-open" : ""}`} aria-label="Admin navigation">
        <Link to="/admin" className="admin-brand">
          <img className="admin-brand-mark" src="/favicon.ico" alt="" width={32} height={32} aria-hidden="true" />
          <span>Portfolio CMS</span>
        </Link>
        <nav aria-label="Admin sections" style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `admin-nav-link${isActive ? " is-active" : ""}`}
              onClick={(event) => {
                if (!confirmLeaveIfDirty()) {
                  event.preventDefault();
                  return;
                }
                setMenuOpen(false);
              }}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <a href="/" target="_blank" rel="noreferrer" className="admin-nav-link">
            View site ↗
          </a>
          {user ? (
            <div className="admin-user">
              {user.avatarUrl ? (
                <img className="admin-avatar" src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
              ) : null}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.githubLogin}</span>
            </div>
          ) : null}
          <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => void handleLogout()}>
            Log out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-mobile-bar">
          <Link to="/admin" className="admin-brand" style={{ padding: 0 }}>
            <img className="admin-brand-mark" src="/favicon.ico" alt="" width={32} height={32} aria-hidden="true" />
            <span>Portfolio CMS</span>
          </Link>
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-btn-sm"
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? "Close menu" : "Menu"}
          </button>
        </div>
        <Outlet />
      </div>
    </div>
  );
}

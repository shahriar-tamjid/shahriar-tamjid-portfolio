import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchMe, loginWithGitHub } from "@/admin/lib/adminApi";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_state: "The sign-in attempt expired or was not valid. Please try again.",
  not_authorised: "This GitHub account is not allowed to sign in to this site.",
  oauth_failed: "GitHub sign-in did not complete. Please try again.",
  not_configured: "GitHub sign-in is not set up on this server yet.",
};

export default function LoginPage() {
  const [params] = useSearchParams();
  const rawNext = params.get("next") ?? "";
  const next = rawNext.startsWith("/admin") && !rawNext.startsWith("/admin/login") ? rawNext : "/admin";
  const errorCode = params.get("error");
  const me = useQuery({ queryKey: ["admin", "me"], queryFn: fetchMe, staleTime: 0 });

  if (me.data?.authenticated) return <Navigate to={next} replace />;

  return (
    <div className="admin-login-wrap">
      <main className="admin-card admin-login-card admin-stack" style={{ alignItems: "center" }}>
        <img className="admin-brand-mark" src="/favicon.ico" alt="" width={32} height={32} aria-hidden="true" />
        <p className="admin-eyebrow" style={{ margin: 0 }}>
          Portfolio CMS
        </p>
        <h1 className="admin-title" style={{ fontSize: "1.6rem" }}>
          Admin sign in
        </h1>
        <p className="admin-subtitle">
          Sign in with the GitHub account that owns this site. Other accounts are rejected.
        </p>
        {errorCode ? (
          <p className="admin-field-error" role="alert" style={{ fontSize: "0.85rem" }}>
            {ERROR_MESSAGES[errorCode] ?? "Sign-in failed. Please try again."}
          </p>
        ) : null}
        <a
          href="/api/auth/github/login"
          className="admin-btn admin-btn-primary"
          style={{ width: "100%", justifyContent: "center" }}
          onClick={(event) => {
            event.preventDefault();
            loginWithGitHub(next);
          }}
        >
          Continue with GitHub
        </a>
        <Link to="/" className="admin-btn admin-btn-ghost admin-btn-sm">
          Back to the site
        </Link>
      </main>
    </div>
  );
}

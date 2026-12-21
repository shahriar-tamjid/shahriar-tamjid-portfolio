import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchDashboard } from "@/admin/lib/adminApi";
import { formatBytes } from "@/admin/lib/optimise";
import { ErrorNotice, LoadingBlock, PageHeader } from "@/admin/components/ui";

const COLLECTIONS = [
  { key: "projects", label: "Projects", to: "/admin/projects", create: "/admin/projects/new" },
  { key: "services", label: "Services", to: "/admin/services", create: "/admin/services/new" },
  { key: "storeItems", label: "Store items", to: "/admin/store", create: "/admin/store/new" },
  { key: "blogPosts", label: "Blog posts", to: "/admin/blog", create: "/admin/blog/new" },
] as const;

const ACTION_LABELS: Record<string, string> = {
  create: "Created",
  update: "Updated",
  delete: "Deleted",
  publish: "Published",
  unpublish: "Unpublished",
  reorder: "Reordered",
  duplicate: "Duplicated",
  upload: "Uploaded image",
};

export default function DashboardPage() {
  const query = useQuery({ queryKey: ["admin", "dashboard"], queryFn: fetchDashboard });

  if (query.isPending) {
    return (
      <div className="admin-stack">
        <PageHeader title="Dashboard" subtitle="Overview of your site content." />
        <LoadingBlock label="Loading dashboard" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="admin-stack">
        <PageHeader title="Dashboard" subtitle="Overview of your site content." />
        <ErrorNotice message="Could not load the dashboard." onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const data = query.data;
  const percent = Math.min(100, Math.round((data.media.usedBytes / Math.max(1, data.media.quotaBytes)) * 100));
  const barClass = percent >= 100 ? " is-full" : percent >= 80 ? " is-warn" : "";

  return (
    <div className="admin-stack">
      <PageHeader title="Dashboard" subtitle="Overview of your site content." />

      <div className="admin-grid-2">
        {COLLECTIONS.map((collection) => (
          <div key={collection.key} className="admin-card" style={{ padding: "1.1rem" }}>
            <p className="admin-eyebrow">{collection.label}</p>
            <p style={{ fontSize: "2rem", fontWeight: 600, lineHeight: 1.2, marginTop: "0.25rem" }}>
              {data.counts[collection.key] ?? 0}
            </p>
            <p className="admin-subtitle">
              {data.drafts[collection.key] ?? 0} draft{(data.drafts[collection.key] ?? 0) === 1 ? "" : "s"} awaiting
              publishing
            </p>
            <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
              <Link className="admin-btn admin-btn-outline admin-btn-sm" to={collection.to}>
                View all
              </Link>
              <Link className="admin-btn admin-btn-ghost admin-btn-sm" to={collection.create}>
                Add new
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-card" style={{ padding: "1.1rem" }}>
        <p className="admin-eyebrow">Media storage</p>
        <p style={{ marginTop: "0.4rem", fontSize: "0.95rem" }}>
          {formatBytes(data.media.usedBytes)} of {formatBytes(data.media.quotaBytes)} used ({percent}%) ·{" "}
          {data.media.count} image{data.media.count === 1 ? "" : "s"}
        </p>
        <div
          className="admin-progress"
          style={{ marginTop: "0.6rem" }}
          role="progressbar"
          aria-label="Media storage used"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className={`admin-progress-bar${barClass}`} style={{ width: `${percent}%` }} />
        </div>
        <p className="admin-help">
          Images are stored in the database. The soft quota is 300 MB; delete unused images if it fills up.
        </p>
        <div style={{ marginTop: "0.6rem" }}>
          <Link className="admin-btn admin-btn-outline admin-btn-sm" to="/admin/media">
            Manage media
          </Link>
        </div>
      </div>

      <div className="admin-card" style={{ padding: "1.1rem" }}>
        <p className="admin-eyebrow" style={{ marginBottom: "0.5rem" }}>
          Recent changes
        </p>
        {data.recentAudit.length === 0 ? (
          <p className="admin-subtitle">No changes recorded yet.</p>
        ) : (
          <div className="admin-table-wrap" tabIndex={0} role="region" aria-label="Recent changes table">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Action</th>
                  <th scope="col">Item</th>
                  <th scope="col">When</th>
                </tr>
              </thead>
              <tbody>
                {data.recentAudit.map((entry) => (
                  <tr key={entry.id}>
                    <td>{ACTION_LABELS[entry.action] ?? entry.action}</td>
                    <td>
                      {entry.entity}
                      {entry.entityId ? ` #${entry.entityId}` : ""}
                    </td>
                    <td>{new Date(entry.createdAt).toLocaleString("en-GB")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card" style={{ padding: "1.1rem" }}>
        <p className="admin-eyebrow" style={{ marginBottom: "0.5rem" }}>
          Quick actions
        </p>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link className="admin-btn admin-btn-outline admin-btn-sm" to="/admin/settings">
            Edit site settings
          </Link>
          <Link className="admin-btn admin-btn-outline admin-btn-sm" to="/admin/copy">
            Edit page copy
          </Link>
          <Link className="admin-btn admin-btn-outline admin-btn-sm" to="/admin/cv">
            Edit CV
          </Link>
          <Link className="admin-btn admin-btn-outline admin-btn-sm" to="/admin/media">
            Upload an image
          </Link>
        </div>
      </div>
    </div>
  );
}

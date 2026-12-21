import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

// ---------------------------------------------------------------------------
// Toasts (aria-live region)
// ---------------------------------------------------------------------------

type ToastVariant = "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => {
      for (const id of list) window.clearTimeout(id);
      list.length = 0;
    };
  }, []);

  const toast = useCallback((message: string, variant: ToastVariant = "success") => {
    const id = nextId.current++;
    setItems((current) => [...current, { id, message, variant }]);
    const timer = window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, variant === "error" ? 6000 : 4000);
    timers.current.push(timer);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="admin-toasts" role="status" aria-live="polite" aria-atomic="false">
        {items.map((item) => (
          <div key={item.id} className={`admin-toast${item.variant === "error" ? " is-error" : ""}`}>
            <span aria-hidden="true">{item.variant === "error" ? "!" : "✓"}</span>
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

// ---------------------------------------------------------------------------
// Basic layout pieces
// ---------------------------------------------------------------------------

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="admin-topbar">
      <div>
        <h1 className="admin-title">{title}</h1>
        {subtitle ? <p className="admin-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>{actions}</div> : null}
    </div>
  );
}

export function Badge({ children, tone }: { children: ReactNode; tone?: "teal" | "amber" }) {
  const cls = tone === "teal" ? "admin-badge admin-badge-teal" : tone === "amber" ? "admin-badge admin-badge-amber" : "admin-badge";
  return <span className={cls}>{children}</span>;
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="admin-stack" aria-busy="true" aria-label={label}>
      <div className="admin-skeleton" style={{ height: "2.5rem", width: "40%" }} />
      <div className="admin-skeleton" style={{ height: "6rem" }} />
      <div className="admin-skeleton" style={{ height: "6rem" }} />
    </div>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="admin-card" style={{ padding: "1rem", display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }} role="alert">
      <span style={{ color: "#fca5a5", flex: "1 1 12rem" }}>{message}</span>
      {onRetry ? (
        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Form field wrapper
// ---------------------------------------------------------------------------

export function Field({
  label,
  htmlFor,
  error,
  help,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string | string[];
  help?: string;
  children: ReactNode;
}) {
  const errorText = Array.isArray(error) ? error[0] : error;
  return (
    <div>
      <label className="admin-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {help ? <p className="admin-help">{help}</p> : null}
      {errorText ? (
        <p className="admin-field-error" role="alert">
          {errorText}
        </p>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modal + confirm dialog
// ---------------------------------------------------------------------------

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={wide ? { width: "min(56rem, 100%)", maxHeight: "calc(100vh - 2rem)", overflowY: "auto" } : undefined}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "1rem" }}>
          <h2 id={titleId} style={{ fontSize: "1.1rem", fontWeight: 600 }}>
            {title}
          </h2>
          <button type="button" className="admin-icon-btn" aria-label="Close dialog" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p style={{ fontSize: "0.9rem", color: "rgb(250 250 250 / 0.7)", lineHeight: 1.55 }}>{message}</p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "1.25rem" }}>
        <button type="button" className="admin-btn admin-btn-outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="admin-btn admin-btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Unsaved-changes guard
// ---------------------------------------------------------------------------

let dirtyFlag = false;

/** True while a mounted admin form has unsaved edits. */
export function isAdminFormDirty(): boolean {
  return dirtyFlag;
}

/** Ask before leaving via an in-app link. Returns true when navigation may continue. */
export function confirmLeaveIfDirty(): boolean {
  if (!dirtyFlag) return true;
  return window.confirm("You have unsaved changes. Leave this page?");
}

/** Warn on reload/close while `dirty` is true. */
export function useUnsavedChanges(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;
    dirtyFlag = true;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => {
      dirtyFlag = false;
      window.removeEventListener("beforeunload", handler);
    };
  }, [dirty]);
}

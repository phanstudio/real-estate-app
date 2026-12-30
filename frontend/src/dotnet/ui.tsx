import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { get } from "./api";
import { useAuth } from "../lib/auth-context";
export const input =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm";
export const button =
  "inline-flex items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
export const secondary =
  "inline-flex items-center justify-center rounded-xl border border-line px-4 py-2.5 text-sm font-medium";
export const panel = "rounded-2xl border border-line bg-white p-5 sm:p-7";
export function money(amount: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(
    amount,
  );
}
export function useResource<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    setLoading(!!path);
    if (path)
      get<T>(path)
        .then((d) => {
          if (active) setData(d);
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    return () => {
      active = false;
    };
  }, [path, revision]);
  return { data, error, loading, reload: () => setRevision((v) => v + 1) };
}
export function useAction() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to complete this request.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, notice, setNotice, run };
}
export function Feedback({
  error,
  notice,
}: {
  error?: string;
  notice?: string;
}) {
  return (
    <>
      {error && (
        <p
          role="alert"
          className="my-4 rounded-xl bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="my-4 rounded-xl bg-green-50 p-3 text-sm text-green-900"
        >
          {notice}
        </p>
      )}
    </>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Workspace({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { hasPermission, logout } = useAuth();
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <nav
        aria-label="Account navigation"
        className="flex flex-wrap gap-3 text-sm"
      >
        <Link to="/account">Account</Link>
        <Link to="/bookings">Inspections</Link>
        <Link to="/saved">Saved homes</Link>
        <Link to="/messages">Messages</Link>
        <Link to="/notifications">Notifications</Link>
        <Link to="/settings">Settings</Link>
        {hasPermission("dashboard.uploader") && (
          <Link to="/studio">My listings</Link>
        )}
        {hasPermission("dashboard.admin") && (
          <Link to="/admin">Administration</Link>
        )}
        <button onClick={logout} className="ml-auto">
          Sign out
        </button>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}
export function Pager({
  page,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPage: (p: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="my-6 flex items-center gap-4">
      <button
        className={secondary}
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm">
        Page {page} · {total} results
      </span>
      <button
        className={secondary}
        disabled={page * pageSize >= total}
        onClick={() => onPage(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, CheckCheck, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { GlassBentoCard, PageHeader } from "../../components/ui";
import { notificationsApi, type NotificationItem } from "../../lib/api";
import { cn, formatDateTime } from "../../lib/format";

const PAGE_SIZE = 25;

export function NotificationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(
    async (offset: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const rows = await notificationsApi.list({
          unreadOnly,
          category: categoryFilter !== "all" ? categoryFilter : undefined,
          limit: PAGE_SIZE,
          offset,
        });
        setHasMore(rows.length === PAGE_SIZE);
        setItems((prev) => (append ? [...prev, ...rows] : rows));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load notifications.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [unreadOnly, categoryFilter],
  );

  useEffect(() => {
    void fetchNotifications(0, false);
  }, [fetchNotifications]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    items.forEach((n) => {
      if (n.category) seen.add(n.category);
    });
    return Array.from(seen).sort();
  }, [items]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  async function handleMarkAllRead() {
    setError("");
    try {
      await notificationsApi.markAllRead();
      if (unreadOnly) {
        setItems([]);
        setHasMore(false);
      } else {
        setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not mark notifications read.");
    }
  }

  async function handleOpenNotification(item: NotificationItem) {
    if (!item.is_read) {
      notificationsApi.markRead(item.id).catch(() => {});
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_read: true } : x)));
    }
    if (item.target_route) {
      navigate(item.target_route);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Notifications"
        description="Track offers, inspections, listing approvals, and account activity."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="btn-tertiary px-3.5 py-2 text-xs"
              >
                <CheckCheck size={14} /> Mark All Read
              </button>
            )}
            <Link to="/settings" className="btn-primary px-3.5 py-2 text-xs">
              <Settings size={14} /> Preferences
            </Link>
          </div>
        }
      />

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-danger">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setUnreadOnly(false);
            setCategoryFilter("all");
          }}
          className={cn(
            "min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
            !unreadOnly && categoryFilter === "all"
              ? "border-ink bg-ink text-white"
              : "border-line bg-white text-ink-muted hover:bg-stone hover:text-ink",
          )}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setUnreadOnly((v) => !v)}
          className={cn(
            "min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
            unreadOnly
              ? "border-ink bg-ink text-white"
              : "border-line bg-white text-ink-muted hover:bg-stone hover:text-ink",
          )}
        >
          Unread Only
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter((prev) => (prev === cat ? "all" : cat))}
            className={cn(
              "min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
              categoryFilter === cat
                ? "border-brand bg-brand text-white"
                : "border-line bg-white text-ink-muted hover:bg-stone hover:text-ink",
            )}
          >
            {cat.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      <GlassBentoCard title={`Activity Feed (${items.length})`} icon={<Bell size={15} />}>
        {loading ? (
          <p className="py-8 text-center text-xs text-ink-muted">Loading notifications...</p>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-white/60 p-8 text-center">
            <p className="text-sm font-medium text-ink">
              {unreadOnly ? "No unread notifications" : "You are all caught up"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              New updates about your listings, viewings, and offers will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center",
                  item.is_read
                    ? "border-line bg-white/85"
                    : "border-amber-200 bg-amber-50/50",
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
                    <span className="rounded-md bg-stone px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                      {item.category.replace(/_/g, " ")}
                    </span>
                    <span className="text-[11px] tabular-nums text-ink-faint">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink">{item.title}</p>
                  <p className="text-xs text-ink-muted">{item.body}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await notificationsApi.markRead(item.id).catch(() => {});
                        setItems((prev) =>
                          prev.map((x) => (x.id === item.id ? { ...x, is_read: true } : x)),
                        );
                      }}
                      className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                    >
                      Mark Read
                    </button>
                  )}
                  {item.target_route && (
                    <button
                      type="button"
                      onClick={() => void handleOpenNotification(item)}
                      className="rounded-xl bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            ))}

            {hasMore && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void fetchNotifications(items.length, true)}
                className="w-full rounded-xl border border-line bg-white py-2.5 text-xs font-medium text-ink hover:bg-stone disabled:opacity-50"
              >
                {loadingMore ? "Loading more..." : "Load More Notifications"}
              </button>
            )}
          </div>
        )}
      </GlassBentoCard>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ClipboardCheck, Download, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";
import {
  CHART_COLORS,
  DeltaChip,
  HBarList,
  SegmentedBar,
  SemiGauge,
  Sparkline,
  StackedBarChart,
  type HBarRow,
} from "../../components/charts";
import { DashCard } from "../../components/ui";
import { BuyerLedgerTable, TransactionDetailDrawer } from "../../features/deals";
import { RecentUsersTable } from "../../features/admin";
import { catalogApi, transactionsApi, usersApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { cn, formatNaira, listingTypeLabel } from "../../lib/format";
import type { AdminAnalytics, Transaction, UserPublic } from "../../types";

const PIPELINE_ROWS: { status: string; label: string; color: string }[] = [
  { status: "published", label: "Published", color: CHART_COLORS.primary },
  { status: "pending_review", label: "Pending review", color: CHART_COLORS.amber },
  { status: "changes_requested", label: "Changes requested", color: CHART_COLORS.orange },
  { status: "draft", label: "Drafts", color: CHART_COLORS.soft },
  { status: "reserved", label: "Reserved", color: CHART_COLORS.mint },
];

const TYPE_COLORS = [CHART_COLORS.primary, CHART_COLORS.amber, CHART_COLORS.soft, CHART_COLORS.mint];

function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function exportAnalyticsCsv(analytics: AdminAnalytics) {
  const rows: (string | number)[][] = [
    ["Metric", "Value"],
    ["Total users", analytics.total_users],
    ["New users (30 days)", analytics.new_users_30d],
    ["Published listings", analytics.published_count],
    ["Pending review", analytics.pending_review_count],
    ["Closed deals", analytics.closed_deals_count],
    ["Closed deal volume (NGN)", analytics.gmv_ngn],
    ["Pending KYC", analytics.kyc_pending_count],
    ["Open ops cases", analytics.ops_open_count],
    [],
    ["Month", "Year", "Listings created", "Listings published", "Deals closed", "Volume (NGN)"],
    ...analytics.monthly_series.map((m) => [
      m.label,
      m.year,
      m.listings_created,
      m.listings_published,
      m.deals_closed,
      m.gmv_ngn,
    ]),
  ];
  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `jajarent-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminOverviewPage() {
  const { user, hasPermission } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [recentUsers, setRecentUsers] = useState<UserPublic[] | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [activityMode, setActivityMode] = useState<"listings" | "volume">("listings");
  const [tableTab, setTableTab] = useState<"users" | "deals">("users");
  const [error, setError] = useState("");
  const canManageUsers = hasPermission("users.manage");

  useEffect(() => {
    catalogApi
      .getAdminAnalytics()
      .then(setAnalytics)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load analytics"));
    transactionsApi
      .listAll({ limit: 5 })
      .then(setRecentTxns)
      .catch(() => {});
    if (canManageUsers) {
      usersApi
        .listAll()
        .then((all) =>
          setRecentUsers(
            [...all].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")).slice(0, 6),
          ),
        )
        .catch(() => setRecentUsers([]));
    } else {
      setTableTab("deals");
    }
  }, [canManageUsers]);

  const derived = useMemo(() => {
    if (!analytics) return null;
    const roles = analytics.role_breakdown ?? { admin: 0, landlord: 0, agent: 0, customer: 0 };
    const advertisers = roles.landlord + roles.agent;
    const totalListings = Object.values(analytics.status_breakdown).reduce<number>((a, b) => a + Number(b), 0);
    const publishRate = totalListings > 0 ? Math.round((analytics.published_count / totalListings) * 100) : 0;

    const types = analytics.listing_type_breakdown ?? [];
    const topTypes = types.slice(0, 3);
    const otherCount = types.slice(3).reduce((acc, t) => acc + t.count, 0);
    const typeSegments = [
      ...topTypes.map((t, i) => ({ label: listingTypeLabel(t.listing_type), value: t.count, color: TYPE_COLORS[i] })),
      ...(otherCount > 0 ? [{ label: "Other", value: otherCount, color: TYPE_COLORS[3] }] : []),
    ];

    const queue = [
      { label: "Listing reviews", value: analytics.pending_review_count, color: CHART_COLORS.primary, to: "/admin/reviews" },
      { label: "Advertiser KYC", value: analytics.kyc_pending_count ?? 0, color: CHART_COLORS.amber, to: "/admin/kyc" },
      { label: "Payment checks", value: analytics.pending_deal_verifications, color: CHART_COLORS.soft, to: "/admin/ledger" },
      { label: "Ops cases", value: analytics.ops_open_count ?? 0, color: CHART_COLORS.orange, to: "/admin/ops" },
    ];
    const queueTotal = queue.reduce((acc, q) => acc + q.value, 0);

    const pipelineRows: HBarRow[] = PIPELINE_ROWS.map((row) => ({
      label: row.label,
      value: analytics.status_breakdown[row.status] ?? 0,
      color: row.color,
      to: `/admin/properties?status=${row.status}`,
    }));
    pipelineRows.push({
      label: "Sold / rented",
      value: analytics.sold_or_rented_count,
      color: "var(--color-ink)",
      to: "/admin/ledger",
    });

    const stateRows: HBarRow[] = [...analytics.state_breakdown]
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((row) => ({ label: row.state, value: row.count }));

    const series = analytics.monthly_series ?? [];
    return {
      roles,
      advertisers,
      totalListings,
      publishRate,
      typeSegments,
      queue,
      queueTotal,
      pipelineRows,
      stateRows,
      extraStates: Math.max(0, analytics.state_breakdown.length - stateRows.length),
      series,
      gmvSeries: series.map((m) => m.gmv_ngn),
      dealsThisYear: series.reduce((acc, m) => acc + m.deals_closed, 0),
    };
  }, [analytics]);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-danger">{error}</div>
    );
  }

  if (!analytics || !derived) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="skeleton-shimmer h-12 w-72 rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton-shimmer h-40 rounded-[18px]" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="skeleton-shimmer h-80 rounded-[18px] lg:col-span-5" />
          <div className="skeleton-shimmer h-80 rounded-[18px] lg:col-span-7" />
        </div>
        <div className="skeleton-shimmer h-72 rounded-[18px]" />
      </div>
    );
  }

  const firstName = user?.name?.split(" ")[0] ?? "Admin";
  const half = Math.ceil(derived.stateRows.length / 2);

  return (
    <div className="space-y-5">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            {new Date().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })} · here's
            what needs your attention on JajaRent.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/reviews"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink hover:bg-stone"
          >
            <ClipboardCheck size={14} /> Review queue
            <span className="rounded-md bg-chart-2/20 px-1.5 text-[10px] font-semibold text-amber-800">
              {analytics.pending_review_count}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => exportAnalyticsCsv(analytics)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-brand-hover"
          >
            <Download size={14} /> Export data
          </button>
        </div>
      </div>

      {/* Row 1 — KPI cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DashCard
          title="Total Users"
          action={
            canManageUsers && (
              <Link to="/admin/users" className="text-[11px] font-semibold text-chart-1 hover:underline">
                Manage
              </Link>
            )
          }
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-xl bg-chart-4/45 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-semibold tabular-nums text-ink">{derived.advertisers}</span>
                <DeltaChip value={analytics.new_users_30d} tone="teal" />
              </div>
              <span className="text-[11px] font-semibold text-chart-1">Landlords &amp; agents</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-chart-2/15 px-3 py-2.5">
              <span className="font-display text-xl font-semibold tabular-nums text-ink">{derived.roles.customer}</span>
              <span className="text-[11px] font-semibold text-amber-800">Buyers &amp; tenants</span>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-ink-faint">
            <strong className="text-ink">{analytics.total_users}</strong> accounts · {derived.roles.admin} admins ·{" "}
            {analytics.new_users_30d} joined in the last 30 days
          </p>
        </DashCard>

        <DashCard title="Listings Overview">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="font-display text-3xl font-semibold tabular-nums text-ink">
                {analytics.published_count}
              </span>
              <span className="ml-2 text-xs text-ink-muted">live of {derived.totalListings}</span>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] text-ink-faint">
              <DeltaChip value={analytics.new_listings_30d} /> last 30 days
            </span>
          </div>
          <SegmentedBar segments={derived.typeSegments} className="mt-4" />
        </DashCard>

        <DashCard title="Action Queue" className="md:col-span-2 xl:col-span-1">
          <div className="flex items-center gap-4">
            <SemiGauge
              segments={derived.queue}
              centerValue={derived.queueTotal}
              centerLabel="open items"
              className="shrink-0 basis-[48%]"
            />
            <ul className="min-w-0 flex-1 space-y-2">
              {derived.queue.map((q) => (
                <li key={q.label}>
                  <Link to={q.to} className="flex items-center justify-between gap-2 text-xs hover:opacity-80">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-3.5 w-1 shrink-0 rounded-full" style={{ background: q.color }} />
                      <strong className="font-semibold tabular-nums text-ink">{q.value}</strong>
                    </span>
                    <span className="truncate text-ink-faint">{q.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </DashCard>
      </div>

      {/* Row 2 — pipeline + activity */}
      <div className="grid gap-4 lg:grid-cols-12">
        <DashCard title="Listing Pipeline" className="lg:col-span-5">
          <div className="mb-5 flex items-start gap-3">
            <span className="font-display text-3xl font-semibold tabular-nums text-ink">{derived.publishRate}%</span>
            <p className="max-w-[220px] text-[11px] leading-snug text-ink-faint">
              of all {derived.totalListings} listings are live. Tap a stage to open it in All Properties.
            </p>
          </div>
          <HBarList rows={derived.pipelineRows} />
        </DashCard>

        <DashCard
          title="Marketplace Activity"
          subtitle="Trailing 12 months"
          className="lg:col-span-7"
          action={
            <div className="flex rounded-lg border border-line bg-stone p-0.5 text-[11px] font-medium">
              {(
                [
                  ["listings", "Listings"],
                  ["volume", "Deal volume"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActivityMode(key)}
                  aria-pressed={activityMode === key}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    activityMode === key ? "bg-white text-ink shadow-xs" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          }
        >
          {activityMode === "listings" ? (
            <StackedBarChart
              data={derived.series.map((m) => ({
                label: m.label,
                primary: m.listings_published,
                secondary: m.listings_created,
              }))}
              primaryLabel="Published"
              secondaryLabel="New listings"
            />
          ) : (
            <StackedBarChart
              data={derived.series.map((m) => ({ label: m.label, primary: m.gmv_ngn }))}
              primaryLabel="Closed volume"
              formatValue={(v) => formatNaira(v, true)}
            />
          )}
        </DashCard>
      </div>

      {/* Row 3 — volume + states */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="flex flex-col justify-between overflow-hidden rounded-[18px] bg-brand p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-sans text-sm font-semibold">
              <ReceiptText size={15} className="text-white/70" /> Closed Deal Volume
            </h2>
            <Link to="/admin/ledger" className="text-white/70 hover:text-white" aria-label="Open buyer ledger">
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="mt-4">
            <p className="font-display text-3xl font-semibold tabular-nums">{formatNaira(analytics.gmv_ngn, true)}</p>
            <p className="mt-1 text-xs text-white/70">
              {analytics.closed_deals_count} verified ledger entries · {derived.dealsThisYear} in the last 12 months
            </p>
          </div>
          <Sparkline values={derived.gmvSeries} color="var(--color-chart-2)" height={56} className="mt-4 -mb-1" />
        </section>

        <DashCard
          title="Inventory by State"
          subtitle={derived.extraStates > 0 ? `Top ${derived.stateRows.length} · ${derived.extraStates} more states` : undefined}
          className="lg:col-span-2"
        >
          {derived.stateRows.length === 0 ? (
            <p className="text-xs text-ink-faint">No listings yet.</p>
          ) : (
            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <HBarList rows={derived.stateRows.slice(0, half)} showShare />
              <HBarList rows={derived.stateRows.slice(half)} showShare />
            </div>
          )}
        </DashCard>
      </div>

      {/* Row 4 — tables */}
      <DashCard
        title={
          <span className="flex gap-1">
            {canManageUsers && (
              <button
                type="button"
                onClick={() => setTableTab("users")}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition-colors",
                  tableTab === "users" ? "bg-stone text-ink" : "font-medium text-ink-faint hover:text-ink",
                )}
              >
                Newest accounts
              </button>
            )}
            <button
              type="button"
              onClick={() => setTableTab("deals")}
              className={cn(
                "rounded-lg px-2.5 py-1 transition-colors",
                tableTab === "deals" ? "bg-stone text-ink" : "font-medium text-ink-faint hover:text-ink",
              )}
            >
              Latest closed deals
            </button>
          </span>
        }
        action={
          <Link
            to={tableTab === "users" ? "/admin/users" : "/admin/ledger"}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-chart-1 hover:underline"
          >
            View all <ArrowUpRight size={12} />
          </Link>
        }
      >
        {tableTab === "users" ? (
          <RecentUsersTable users={recentUsers} />
        ) : (
          <BuyerLedgerTable transactions={recentTxns} onSelect={setSelectedTxn} embedded />
        )}
      </DashCard>

      <TransactionDetailDrawer transaction={selectedTxn} onClose={() => setSelectedTxn(null)} />
    </div>
  );
}

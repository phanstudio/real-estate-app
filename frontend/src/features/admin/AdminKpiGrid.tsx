import { ArrowUpRight, Building2, ClipboardCheck, ReceiptText, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { GlassBentoCard } from "../../components/ui";
import { formatNaira } from "../../lib/format";
import type { AdminAnalytics } from "../../types";

export function AdminKpiGrid({ analytics }: { analytics: AdminAnalytics }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <GlassBentoCard title="Closed Deal Volume" icon={<ReceiptText size={15} />} dark>
        <p className="font-mono text-3xl font-semibold tabular-nums text-white">
          {formatNaira(analytics.gmv_ngn, true)}
        </p>
        <p className="mt-1 text-xs tabular-nums text-white/70">
          {analytics.closed_deals_count} verified ledger entries
        </p>
      </GlassBentoCard>

      <Link to="/admin/reviews" className="group block transition-transform hover:-translate-y-0.5">
        <GlassBentoCard
          title="Review Queue"
          icon={<ClipboardCheck size={15} />}
          action={
            <ArrowUpRight
              size={15}
              className="text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
            />
          }
          className="h-full group-hover:border-line-strong"
        >
          <p className="font-mono text-3xl font-semibold tabular-nums text-ink">
            {analytics.pending_review_count}
          </p>
          <p className="mt-1 text-xs text-amber-700">
            Listings awaiting title &amp; admin sign-off
          </p>
        </GlassBentoCard>
      </Link>

      <Link to="/admin/ledger" className="group block transition-transform hover:-translate-y-0.5">
        <GlassBentoCard
          title="Pending Verifications"
          icon={<Building2 size={15} />}
          action={
            <ArrowUpRight
              size={15}
              className="text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
            />
          }
          className="h-full group-hover:border-line-strong"
        >
          <p className="font-mono text-3xl font-semibold tabular-nums text-ink">
            {analytics.pending_deal_verifications}
          </p>
          <p className="mt-1 text-xs tabular-nums text-ink-muted">
            {analytics.published_count} published · {analytics.sold_or_rented_count} closed
          </p>
        </GlassBentoCard>
      </Link>

      <Link to="/admin/users" className="group block transition-transform hover:-translate-y-0.5">
        <GlassBentoCard
          title="Platform Accounts"
          icon={<Users size={15} />}
          action={
            <ArrowUpRight
              size={15}
              className="text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
            />
          }
          className="h-full group-hover:border-line-strong"
        >
          <p className="font-mono text-3xl font-semibold tabular-nums text-ink">
            {analytics.total_users}
          </p>
          <p className="mt-1 text-xs tabular-nums text-ink-muted">
            {analytics.total_views} total marketplace views
          </p>
        </GlassBentoCard>
      </Link>
    </div>
  );
}

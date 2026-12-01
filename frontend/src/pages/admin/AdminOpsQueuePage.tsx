import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, MessageSquareWarning, ShieldAlert, Sliders, Star, UserX } from "lucide-react";
import { GlassBentoCard, StatusPill } from "../../components/ui";
import {
  opsApi,
  reviewsApi,
  type AgentOpsRecord,
  type OpsReviewCase,
  type OpsSettings,
  type ReviewItem,
} from "../../lib/api";
import { formatDateTime } from "../../lib/format";

export function AdminOpsQueuePage() {
  const [cases, setCases] = useState<OpsReviewCase[]>([]);
  const [modReviews, setModReviews] = useState<ReviewItem[]>([]);
  const [settings, setSettings] = useState<OpsSettings | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<AgentOpsRecord | null>(null);
  const [notesByCase, setNotesByCase] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    const [caseRows, reviewRows, cfg] = await Promise.all([
      opsApi.listCases().catch(() => []),
      reviewsApi.listModerationQueue().catch(() => []),
      opsApi.getSettings().catch(() => null),
    ]);
    setCases(caseRows);
    setModReviews(reviewRows);
    setSettings(cfg);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleResolve(
    caseId: string,
    outcome: "warning" | "lower_ranking" | "suspend" | "keep_review" | "remove_review" | "dismissed",
  ) {
    await opsApi.resolveCase(caseId, {
      outcome,
      notes: notesByCase[caseId] ?? "",
    });
    setToast(`Case resolved with outcome: ${outcome.replace("_", " ")}.`);
    await load();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const updated = await opsApi.updateSettings({
      cancellation_threshold_count: settings.cancellation_threshold_count,
      cancellation_window_days: settings.cancellation_window_days,
      low_rating_threshold: settings.low_rating_threshold,
      low_rating_min_reviews: settings.low_rating_min_reviews,
    });
    setSettings(updated);
    setToast("Ops pattern thresholds updated.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Ops Review Queue</h1>
        <p className="text-sm text-ink-muted">
          Review agent cancellation patterns, low-rating trends, and disputed reviews. Agent cancellation logs are visible to Ops only.
        </p>
      </div>

      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {toast}
        </div>
      )}

      {settings && (
        <GlassBentoCard title="Adjustable Pattern Detection Thresholds" icon={<Sliders size={15} />}>
          <form onSubmit={handleSaveSettings} className="grid gap-3 sm:grid-cols-5 sm:items-end">
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-ink-muted">Cancellations</span>
              <input
                type="number"
                min={1}
                value={settings.cancellation_threshold_count}
                onChange={(e) =>
                  setSettings({ ...settings, cancellation_threshold_count: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-ink-muted">Window (Days)</span>
              <input
                type="number"
                min={1}
                value={settings.cancellation_window_days}
                onChange={(e) =>
                  setSettings({ ...settings, cancellation_window_days: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-ink-muted">Low Rating &le;</span>
              <input
                type="number"
                step={0.1}
                min={1}
                max={5}
                value={settings.low_rating_threshold}
                onChange={(e) =>
                  setSettings({ ...settings, low_rating_threshold: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold uppercase text-ink-muted">Min Reviews</span>
              <input
                type="number"
                min={1}
                value={settings.low_rating_min_reviews}
                onChange={(e) =>
                  setSettings({ ...settings, low_rating_min_reviews: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-ink px-4 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Save Thresholds
            </button>
          </form>
        </GlassBentoCard>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <GlassBentoCard title={`Ops Review Cases (${cases.length})`} icon={<ShieldAlert size={15} />}>
            <div className="space-y-3">
              {cases.length === 0 ? (
                <p className="text-xs text-ink-muted">No flagged cases in the Ops queue.</p>
              ) : (
                cases.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-line bg-white p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusPill status={c.status} />
                        <span className="rounded-full bg-stone px-2.5 py-0.5 text-[11px] font-medium capitalize text-ink">
                          {c.trigger_type.replaceAll("_", " ")}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const rec = await opsApi.getAgentRecord(c.agent_id);
                          setSelectedRecord(rec);
                        }}
                        className="text-xs font-semibold text-ink underline"
                      >
                        Inspect Agent Record
                      </button>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {c.agent?.name ?? c.agent_id}{" "}
                        {c.agent?.agency_name ? `· ${c.agent.agency_name}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">{c.summary}</p>
                    </div>

                    {c.status === "open" ? (
                      <div className="space-y-2 border-t border-line pt-3">
                        <input
                          type="text"
                          value={notesByCase[c.id] ?? ""}
                          onChange={(e) =>
                            setNotesByCase((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          placeholder="Ops resolution notes (sent to agent if actioned)..."
                          className="w-full rounded-xl border border-line bg-stone/40 px-3 py-2 text-xs text-ink"
                        />
                        <div className="flex flex-wrap gap-2">
                          {c.trigger_type === "review_dispute" && c.related_entity_id ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await reviewsApi.resolveDispute(c.related_entity_id!, {
                                    decision: "keep",
                                    notes: notesByCase[c.id] ?? "",
                                  });
                                  setToast("Dispute resolved — review kept published.");
                                  await load();
                                }}
                                className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900"
                              >
                                Keep Review
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await reviewsApi.resolveDispute(c.related_entity_id!, {
                                    decision: "remove",
                                    notes: notesByCase[c.id] ?? "",
                                  });
                                  setToast("Dispute resolved — review removed.");
                                  await load();
                                }}
                                className="rounded-full bg-danger px-3 py-1.5 text-xs font-medium text-white"
                              >
                                Remove Review
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleResolve(c.id, "warning")}
                                className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900"
                              >
                                Issue Warning
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleResolve(c.id, "lower_ranking")}
                                className="rounded-full border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-900"
                              >
                                Lower Ranking
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleResolve(c.id, "suspend")}
                                className="inline-flex items-center gap-1 rounded-full bg-danger px-3 py-1.5 text-xs font-medium text-white"
                              >
                                <UserX size={12} /> Suspend Agent
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleResolve(c.id, "dismissed")}
                                className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-muted"
                              >
                                Dismiss
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-emerald-800">
                        Resolved: <span className="capitalize">{c.outcome?.replaceAll("_", " ")}</span>
                        {c.resolution_notes ? ` — ${c.resolution_notes}` : ""}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </GlassBentoCard>

          <GlassBentoCard
            title={`Review Moderation Queue (${modReviews.length})`}
            icon={<MessageSquareWarning size={15} />}
          >
            <div className="space-y-3">
              {modReviews.length === 0 ? (
                <p className="text-xs text-ink-muted">No pending or held customer reviews.</p>
              ) : (
                modReviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-line bg-white p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <Star size={12} className="fill-amber-400 text-amber-400" /> {rev.rating}.0
                      </span>
                      <StatusPill status={rev.moderation_status} />
                    </div>
                    <p className="text-xs font-semibold text-ink">
                      {rev.property?.title} · by {rev.customer?.name}
                    </p>
                    <p className="text-xs text-ink-muted">{rev.comment}</p>
                    {rev.auto_flag_reason && (
                      <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-900">
                        Auto-check flag: {rev.auto_flag_reason}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await reviewsApi.moderate(rev.id, { decision: "publish" });
                          setToast("Review published to listing and agent profile.");
                          await load();
                        }}
                        className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                      >
                        Approve &amp; Publish
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await reviewsApi.moderate(rev.id, {
                            decision: "hold",
                            notes: "Held back for policy violation.",
                          });
                          setToast("Review held and reviewer notified.");
                          await load();
                        }}
                        className="rounded-full border border-line px-3 py-1.5 text-xs text-danger"
                      >
                        Hold / Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassBentoCard>
        </div>

        <div className="lg:col-span-5">
          <GlassBentoCard title="Agent Record (Ops Only — Private)" icon={<AlertTriangle size={15} />}>
            {!selectedRecord ? (
              <p className="text-xs text-ink-muted">
                Select &ldquo;Inspect Agent Record&rdquo; on any case to view their private cancellation logs, reasons, and notice given.
              </p>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-ink">{selectedRecord.agent.name}</p>
                  <p className="text-xs text-ink-muted">{selectedRecord.agent.email}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-stone p-3">
                    <span className="block text-[10px] text-ink-muted">Warnings</span>
                    <strong className="font-mono text-base text-ink">{selectedRecord.warning_count}</strong>
                  </div>
                  <div className="rounded-2xl bg-stone p-3">
                    <span className="block text-[10px] text-ink-muted">Rank Penalty</span>
                    <strong className="font-mono text-base text-ink">{selectedRecord.ranking_penalty}</strong>
                  </div>
                  <div className="rounded-2xl bg-stone p-3">
                    <span className="block text-[10px] text-ink-muted">Status</span>
                    <strong className="text-xs text-ink">
                      {selectedRecord.is_suspended ? "Suspended" : "Active"}
                    </strong>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink">
                    Cancellation &amp; No-Show History ({selectedRecord.cancellations_total})
                  </p>
                  {selectedRecord.cancellation_logs.length === 0 ? (
                    <p className="text-xs text-ink-muted">No cancellations logged.</p>
                  ) : (
                    selectedRecord.cancellation_logs.map((log) => (
                      <div key={log.id} className="rounded-xl border border-line bg-white p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-ink">
                            {log.is_no_show ? "No-Show" : "Cancelled"}
                          </span>
                          <span className="text-[11px] text-ink-faint">
                            Notice: {log.notice_minutes} min
                          </span>
                        </div>
                        <p className="mt-1 text-ink-muted">{log.reason}</p>
                        <span className="mt-1 block text-[10px] text-ink-faint">
                          {formatDateTime(log.created_at)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </GlassBentoCard>
        </div>
      </div>
    </div>
  );
}

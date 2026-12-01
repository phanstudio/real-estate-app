import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GlassBentoCard } from "../../components/ui";
import { InquiryChatPane, InquiryThreadList } from "../../features/messages";
import { inquiriesApi } from "../../lib/api";
import type { InquiryMessage, InquiryThread } from "../../types";

export function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [threads, setThreads] = useState<InquiryThread[]>([]);
  const selectedId = searchParams.get("thread") || threads[0]?.id || null;

  useEffect(() => {
    inquiriesApi.listThreads().then(setThreads).catch(() => {});
  }, []);

  const handleMessage = useCallback((msg: InquiryMessage) => {
    setThreads((prev) => {
      const idx = prev.findIndex((t) => t.id === msg.thread_id);
      if (idx === -1) return prev;
      const updated: InquiryThread = {
        ...prev[idx],
        last_message: msg.content,
        updated_at: msg.sent_at,
      };
      return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
  }, []);

  const activeThread = threads.find((t) => t.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Property Inquiries</h1>
        <p className="text-sm text-ink-muted">
          Live WebSocket messaging between Buyers/Tenants, Agents, and Landlords.
        </p>
      </div>

      <GlassBentoCard className="overflow-hidden p-0">
        <div className="grid md:grid-cols-12">
          <div className="border-b border-line md:col-span-4 md:border-r md:border-b-0">
            <InquiryThreadList
              threads={threads}
              selectedId={selectedId}
              onSelect={(id) => setSearchParams({ thread: id })}
            />
          </div>
          <div className="md:col-span-8">
            <InquiryChatPane thread={activeThread} onMessage={handleMessage} />
          </div>
        </div>
      </GlassBentoCard>
    </div>
  );
}

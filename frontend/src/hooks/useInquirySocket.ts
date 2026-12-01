import { useCallback, useEffect, useRef, useState } from "react";
import { inquiriesApi } from "../lib/api";
import type { InquiryMessage } from "../types";

export function useInquirySocket(
  threadId: string | null,
  onMessage?: (msg: InquiryMessage) => void,
) {
  const [messages, setMessages] = useState<InquiryMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!threadId) {
      return;
    }

    let active = true;
    setLoading(true);
    inquiriesApi
      .listMessages(threadId)
      .then((rows) => {
        if (!active) return;
        setMessages((prev) => {
          const seen = new Set(rows.map((r) => r.id));
          const extra = prev.filter((m) => m.thread_id === threadId && !seen.has(m.id));
          return [...rows, ...extra];
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const ws = new WebSocket(inquiriesApi.socketUrl(threadId));
    wsRef.current = ws;

    ws.onopen = () => {
      if (active) setConnected(true);
    };
    ws.onclose = () => {
      if (active) setConnected(false);
    };
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data) as InquiryMessage;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        onMessageRef.current?.(msg);
      } catch {
        /* ignore malformed frame */
      }
    };

    return () => {
      active = false;
      ws.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [threadId]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!threadId || !content.trim()) return;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ content: content.trim() }));
        return;
      }
      const created = await inquiriesApi.sendMessage(threadId, content.trim());
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      onMessageRef.current?.(created);
    },
    [threadId],
  );

  return {
    messages: threadId ? messages : [],
    loading,
    connected: threadId ? connected : false,
    sendMessage,
  };
}

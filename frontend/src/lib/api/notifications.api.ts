import type { NotificationPreferences } from "../../types";
import { get, post, remove } from "../../dotnet/api";
import type { Notification, Page } from "../../dotnet/contracts";
export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  target_route: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}
function map(n: Notification): NotificationItem {
  return {
    id: n.id,
    category: n.kind,
    title: n.kind.replaceAll("_", " "),
    body: "",
    target_route:
      n.kind.includes("inspection") || n.kind.includes("booking")
        ? "/bookings"
        : "/account",
    metadata: { targetId: n.targetId },
    is_read: !!n.readAt,
    created_at: n.createdAt,
  };
}
export const notificationsApi = {
  list: async (
    params:
      | boolean
      | {
          unreadOnly?: boolean;
          category?: string;
          limit?: number;
          offset?: number;
        } = false,
  ) => {
    const opts = typeof params === "boolean" ? { unreadOnly: params } : params;
    const rows = await get<Page<Notification>>(
      `me/notifications?PageSize=${Math.min(opts.limit ?? 50, 100)}&PageNumber=1`,
    );
    return rows.items.filter((n) => !opts.unreadOnly || !n.readAt).map(map);
  },
  markRead: async (id: string): Promise<NotificationItem> => {
    await post(`me/notifications/${id}/read`);
    return {
      id,
      category: "",
      title: "",
      body: "",
      target_route: "/account",
      metadata: {},
      is_read: true,
      created_at: "",
    };
  },
  markAllRead: async () => {
    const rows = await get<Page<Notification>>("me/notifications?PageSize=100");
    await Promise.all(
      rows.items
        .filter((n) => !n.readAt)
        .map((n) => post(`me/notifications/${n.id}/read`)),
    );
    return { marked_read: rows.items.filter((n) => !n.readAt).length };
  },
  getPreferences: async (): Promise<NotificationPreferences> => {
    throw new Error("Notification preferences are not available yet.");
  },
  updatePreferences: async (
    _p: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences> => {
    throw new Error("Notification preferences are not available yet.");
  },
  registerPushToken: async (token: string, _label = "web") => {
    const id = await post<string>("me/devices", {
      installationId: token,
      platform: "web",
    });
    localStorage.setItem("jajarent.dotnet.device", id);
    return { registered: true };
  },
  unregisterPushToken: async (_token: string) => {
    const id = localStorage.getItem("jajarent.dotnet.device");
    if (id) await remove(`me/devices/${id}`);
    localStorage.removeItem("jajarent.dotnet.device");
  },
};

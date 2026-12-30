// A separate namespace prevents legacy Python tokens from reaching the .NET API.
const API_BASE = (
  import.meta.env.VITE_API_URL ?? "https://api.jajarent.com"
).replace(/\/$/, "");
const TOKEN_KEY = "jajarent.dotnet.session";
export interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}
export function getSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(TOKEN_KEY) ?? "null");
  } catch {
    return null;
  }
}
export function saveSession(session: Session | null) {
  if (session) localStorage.setItem(TOKEN_KEY, JSON.stringify(session));
  else localStorage.removeItem(TOKEN_KEY);
}
export function getToken() {
  return getSession()?.accessToken ?? null;
}
export function setToken(token: string | null) {
  if (!token) saveSession(null);
  else {
    const session = getSession();
    if (session) saveSession({ ...session, accessToken: token });
  }
}
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export function resolveMediaUrl(url?: string | null) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE}/${url.replace(/^\//, "")}`;
}
let refreshing: Promise<void> | null = null;
async function refreshSession() {
  if (refreshing) return refreshing;
  const previous = getSession();
  if (!previous) throw new ApiError(401, "Please sign in again.");
  refreshing = (async () => {
    const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: previous.refreshToken }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      if (
        res.status === 401 &&
        getSession()?.refreshToken === previous.refreshToken
      )
        saveSession(null);
      throw new ApiError(
        res.status,
        "Your session could not be refreshed. Please sign in again.",
      );
    }
    const next: Session = await res.json();
    // A logout or another login may have happened while this request was running.
    if (getSession()?.refreshToken === previous.refreshToken) saveSession(next);
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}
export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  if (!path.startsWith("/api/v1/"))
    throw new ApiError(
      501,
      "This feature is not available on the shared API yet.",
    );
  const authEndpoint =
    path.startsWith("/api/v1/auth/") && !path.endsWith("/me");
  const session = getSession();
  if (
    !authEndpoint &&
    session &&
    Date.parse(session.expiresAt) < Date.now() + 30000
  )
    await refreshSession();
  const send = () => {
    const headers = new Headers(init?.headers);
    if (init?.body && !(init.body instanceof FormData))
      headers.set("Content-Type", "application/json");
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      signal: init?.signal ?? AbortSignal.timeout(15000),
    });
  };
  let res = await send();
  if (res.status === 401 && !authEndpoint && getSession()) {
    await refreshSession();
    res = await send();
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      const problem = await res.json();
      const errors = Object.values(problem.errors ?? {})
        .flat()
        .join(" ");
      message = errors || problem.detail || problem.title || message;
    } catch {
      /* A reverse proxy may return HTML. */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204 || res.headers.get("content-length") === "0")
    return undefined as T;
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}
export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  return sp.size ? `?${sp}` : "";
}
export { API_BASE };

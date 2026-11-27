import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, ApiError, getToken, setToken } from "./api";
import { mockEmployees } from "./mockData";
import { DEMO_PASSWORD } from "./constants";
import type { Employee } from "../types";

const USER_KEY = "roster.user";
const OFFLINE_PREFIX = "offline-";

interface AuthContextValue {
  user: Employee | null;
  loading: boolean;
  offline: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): Employee | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Employee;
  } catch {
    return null;
  }
}

function storeUser(user: Employee | null) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const token = getToken();
    const stored = readStoredUser();

    if (!token) {
      setLoading(false);
      return;
    }

    if (token.startsWith(OFFLINE_PREFIX)) {
      if (stored) {
        setUser(stored);
        setOffline(true);
      } else {
        setToken(null);
      }
      setLoading(false);
      return;
    }

    api
      .me()
      .then((u) => {
        setUser(u);
        storeUser(u);
        setOffline(false);
      })
      .catch((err) => {
        if (err instanceof ApiError) {
          // token rejected by the server - session really is invalid
          setToken(null);
          storeUser(null);
        } else if (stored) {
          // backend unreachable - keep the person signed in with cached data
          setUser(stored);
          setOffline(true);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    try {
      const { token, user: loggedInUser } = await api.login(email, password);
      setToken(token);
      storeUser(loggedInUser);
      setUser(loggedInUser);
      setOffline(false);
    } catch (err) {
      if (err instanceof ApiError) {
        // backend reachable, credentials were rejected - surface the real reason
        throw new Error(err.message || "Incorrect email or password");
      }
      // backend unreachable - fall back to the bundled demo roster so the
      // app is still browsable offline, using the same demo password.
      const match = mockEmployees.find(
        (e) => e.email.toLowerCase() === email.toLowerCase(),
      );
      if (!match || password !== DEMO_PASSWORD) {
        throw new Error("Incorrect email or password");
      }
      setToken(`${OFFLINE_PREFIX}${match.id}`);
      storeUser(match);
      setUser(match);
      setOffline(true);
    }
  }

  function logout() {
    if (!getToken()?.startsWith(OFFLINE_PREFIX)) {
      api.logout().catch(() => {
        /* best-effort - token is discarded client-side regardless */
      });
    }
    setToken(null);
    storeUser(null);
    setUser(null);
    setOffline(false);
  }

  return (
    <AuthContext.Provider value={{ user, loading, offline, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

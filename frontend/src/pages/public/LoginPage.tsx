import { useState } from "react";
import { Building2 } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { peekPendingAction } from "../../lib/pending-action";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@urbanova.ng" },
  { label: "Landlord", email: "landlord@urbanova.ng" },
  { label: "Agent", email: "agent@urbanova.ng" },
  { label: "Customer", email: "customer@urbanova.ng" },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pending = peekPendingAction();
  const from = (location.state as { from?: string } | null)?.from || pending?.returnTo;

  const [email, setEmail] = useState("admin@urbanova.ng");
  const [password, setPassword] = useState("urbanova2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(from || user.home_route || "/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-line bg-white p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
            <Building2 size={18} />
          </span>
          <div>
            <h1 className="font-display text-xl font-semibold text-ink">Sign in to Urbanova</h1>
            <p className="text-xs text-ink-muted">Access your role workspace or marketplace portal</p>
          </div>
        </div>

        <div className="mb-5 rounded-2xl bg-stone p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
            Quick Demo Role Fill (Password: urbanova2026)
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("urbanova2026");
                }}
                className="rounded-xl border border-line bg-white px-2 py-1.5 text-xs font-medium text-ink hover:border-ink"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Email Address
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Password
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </label>

          {error && <p className="text-xs text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-ink py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          New to Urbanova?{" "}
          <Link to="/register" className="font-semibold text-ink underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

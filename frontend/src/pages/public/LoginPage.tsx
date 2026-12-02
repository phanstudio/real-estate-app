import { useState } from "react";
import { ArrowRight, Building2, Sparkles } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { cn } from "../../lib/format";
import { peekPendingAction, type PendingActionType } from "../../lib/pending-action";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "customer@urbanova.ng" },
  { label: "Agent", email: "agent@urbanova.ng" },
  { label: "Landlord", email: "landlord@urbanova.ng" },
  { label: "Admin", email: "admin@urbanova.ng" },
];

function getContinuationCopy(actionType?: PendingActionType, hasReturnTo?: boolean): string | null {
  if (actionType === "save_property") {
    return "Sign in to save this property — we'll return you right where you left off.";
  }
  if (actionType === "open_offer") {
    return "Sign in to place your offer — your listing and scroll position are saved.";
  }
  if (actionType === "open_booking") {
    return "Sign in to schedule your viewing — we'll open your booking right away.";
  }
  if (actionType === "create_alert") {
    return "Sign in to activate your search alert — we'll notify you as soon as a match goes live.";
  }
  if (hasReturnTo) {
    return "Sign in to continue — we'll take you right back to your page.";
  }
  return null;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pending = peekPendingAction();
  const from = (location.state as { from?: string } | null)?.from || pending?.returnTo;
  const continuationCopy = getContinuationCopy(pending?.type, Boolean(from));

  const [email, setEmail] = useState(pending ? "customer@urbanova.ng" : "admin@urbanova.ng");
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
      <div className="surface-elevated rounded-3xl bg-white p-7">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink text-white">
            <Building2 size={18} />
          </span>
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-ink">
              Sign in to Urbanova
            </h1>
            <p className="text-xs text-ink-muted">
              Access your saved homes, viewings, or partner studio
            </p>
          </div>
        </div>

        {continuationCopy && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-3 text-xs text-emerald-950">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-emerald-700" />
            <span>{continuationCopy}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink">Email address</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3 text-sm"
          >
            {loading ? (
              "Signing in..."
            ) : (
              <>
                Sign In <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {/* Secondary Quick Demo Switcher placed subordinate below primary form */}
        <div className="mt-6 border-t border-line pt-4">
          <div className="mb-2 flex items-center justify-between text-[11px] text-ink-faint">
            <span>Demo workspace switcher</span>
            <span className="font-mono">pw: urbanova2026</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const active = email === acc.email;
              return (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("urbanova2026");
                  }}
                  className={cn(
                    "rounded-xl border px-2 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-stone/60 text-ink-muted hover:border-line-strong hover:text-ink",
                  )}
                >
                  {acc.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-ink-muted">
          New to Urbanova?{" "}
          <Link
            to="/register"
            state={from ? { from } : undefined}
            className="font-semibold text-ink underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

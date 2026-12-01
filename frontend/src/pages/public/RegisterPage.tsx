import { useMemo, useState } from "react";
import { Building2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Combobox, type ComboboxOption } from "../../components/ui";
import { useAuth } from "../../lib/auth-context";

export function RegisterPage() {
  const { register, rbac } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"customer" | "agent" | "landlord">("customer");
  const [agencyName, setAgencyName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const roleOptions = useMemo<ComboboxOption[]>(
    () =>
      rbac.roles
        .filter((r) => r.key !== "admin")
        .map((r) => ({ value: r.key, label: r.label, subtitle: r.description })),
    [rbac.roles],
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await register({
        name,
        email,
        phone,
        password,
        role,
        agency_name: agencyName || undefined,
      });
      navigate(user.home_route || "/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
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
            <h1 className="font-display text-xl font-semibold text-ink">Create Account</h1>
            <p className="text-xs text-ink-muted">Join as a Buyer/Tenant, Agent, or Landlord</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Combobox
            label="Account Role"
            options={roleOptions}
            value={role}
            onChange={(v) => setRole((v as "customer" | "agent" | "landlord") || "customer")}
            clearable={false}
          />
          <label className="block space-y-1">
            <span className="text-[11px] font-medium uppercase text-ink-muted">Full Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Phone</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 80..."
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          {role !== "customer" && (
            <label className="block space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">
                Agency / Holdings Name (Optional)
              </span>
              <input
                type="text"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                placeholder="e.g. PrimeKey Realty Lagos"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[11px] font-medium uppercase text-ink-muted">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"
            />
          </label>

          {error && <p className="text-xs text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-ink py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-ink underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { MapPin, ShieldCheck } from "lucide-react";
import { useAuth } from "../lib/auth";

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "authenticated") return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full bg-bg text-text flex items-center justify-center p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-500/5 blur-3xl" />
      </div>
      <div className="relative z-10 w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center shadow-glow">
            <MapPin size={20} className="text-accent" />
          </div>
          <div>
            <p className="font-heading font-bold text-xl leading-tight">Nexus FieldForce</p>
            <p className="text-xs text-muted">Manager Console</p>
          </div>
        </div>

        <div className="glass rounded-card p-6 shadow-card">
          <h1 className="font-heading text-2xl font-bold mb-1">Sign in</h1>
          <p className="text-sm text-muted mb-6">Use your manager or distributor account.</p>

          <form onSubmit={onSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs text-muted mb-1.5 block">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-button bg-bg/60 border border-white/10 px-3 py-2.5 text-sm text-text outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30"
                placeholder="manager@example.local"
              />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1.5 block">Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-button bg-bg/60 border border-white/10 px-3 py-2.5 text-sm text-text outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30"
                placeholder="••••••••"
              />
            </label>

            {error && (
              <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-button bg-accent text-slate-950 font-semibold py-2.5 text-sm hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 text-[11px] text-muted">
            <ShieldCheck size={14} className="mt-0.5 text-accent shrink-0" />
            <p>Access is role-protected. Sessions use a secure refresh cookie and in-memory access token.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

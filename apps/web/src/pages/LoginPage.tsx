import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import branding from '../lib/branding';

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (status === 'authenticated') return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full bg-bg text-text flex items-center justify-center p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
          style={{ backgroundImage: branding.logoUrl ? `url('${branding.logoUrl}')` : 'none' }}
        />
        <div
          className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-accent2/10 blur-3xl"
          style={{ backgroundImage: branding.lightLogo ? `url('${branding.lightLogo}')` : 'none' }}
        />
      </div>
      <div className="relative z-10 w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center shadow-glow">
            <MapPin size={20} className="text-primary" />
          </div>
          <div>
            <p className="font-heading font-bold text-xl leading-tight">{branding.companyName}</p>
            <p className="text-xs text-muted">{branding.companyName} Console</p>
          </div>
        </div>

        <div className="glass rounded-card p-6 shadow-card">
          <button
  type="submit"
  className="rounded-button bg-gradient-primary text-white font-semibold py-3 px-6 text-lg hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
  onClick={onSubmit}
>
  Sign in
</button>
          <p className="text-sm text-muted mb-6">Sign in with your account</p>

          <form onSubmit={onSubmit} className="space-y-5">
            <label className="block relative">
              <span className="text-xs text-muted mb-1.5 block">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-button bg-bg/60 border border-primary/30 pr-10 py-2.5 text-sm text-text outline-none focus:ring-2 ring-primary focus-offset-2"
                placeholder="manager@example.local"
              />
            </label>
            <label className="block relative">
              <span className="text-xs text-muted mb-1.5 block">Password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-button bg-bg/60 border border-primary/30 pr-10 py-2.5 text-sm text-text outline-none focus:ring-2 ring-primary focus-offset-2"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-primary shrink-0"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </label>

            {error && (
              <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-button bg-gradient-primary text-white font-semibold py-2.5 text-sm hover:bg-primary/90 transition-colors"
            >
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 text-[11px] text-muted">
            <ShieldCheck size={14} className="mt-0.5 text-primary shrink-0" />
            <p>
              Access is role-protected. Sessions use a secure refresh cookie and in-memory access
              token.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

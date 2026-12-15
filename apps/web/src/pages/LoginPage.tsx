import { useState, useEffect } from 'react';
import { Eye, EyeOff, Lock, Loader2 } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [backendReady, setBackendReady] = useState(false);

  function consoleLogLogin() {
    console.log('Login attempt:', email);
  }

  function consoleErrorLogin(err: unknown) {
    console.error('Login failed:', err instanceof Error ? err.message : err);
  }

  // Health check on mount
  useEffect(() => {
    async function checkHealth() {
      try {
        const res = await fetch('https://nexus-fieldforce-production.up.railway.app/health', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          setBackendReady(true);
        } else {
          setBackendReady(false);
        }
      } catch (e) {
        // Backend not ready yet (cold start); keep backendReady false
        setBackendReady(false);
      }
    }
    checkHealth();
    // Optional: retry health check every 10s until backend is up
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  async function handleSubmit() {
    consoleLogLogin();
    setError(null);
    setErrorMessage(null);
    setLoading(true);

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const controller = new AbortController();
      const response = await fetch(
        'https://nexus-fieldforce-production.up.railway.app/api/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
          signal: controller.signal,
          credentials: 'include',
        },
      );

      // Set a 30s timeout — abort the fetch if the backend doesn't respond
      timeoutId = setTimeout(() => controller.abort(), 30000);

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const status = response.status;

        // Handle Render cold start / backend waking up
        if (status === 503 || (!response.ok && !data.detail)) {
          setErrorMessage('Server is starting up. Please wait a moment and try again.');
          setLoading(false);
          return;
        }

        setErrorMessage(
          data.detail || 'Invalid email or password. Please check your credentials and try again.',
        );
        setLoading(false);
        setError(data.detail || 'Login failed');
        return;
      }

      // Successful login - redirect or success handling
      // Clear the timeout timer since we got a response
      clearTimeout(timeoutId);
      setLoading(false);
      // TODO: redirect to dashboard or show success
    } catch (err) {
      clearTimeout(timeoutId);
      consoleErrorLogin(err);

      // Network / timeout / cold start detection
      if (err instanceof Error) {
        if (err.name === 'AbortError' || err.message.includes('timeout')) {
          setErrorMessage('Backend is waking up (free tier). Please wait ~30s and try again.');
        } else {
          setErrorMessage('Network error. Please check your connection and try again.');
        }
      } else {
        setErrorMessage('Something went wrong. Please try again.');
      }
      setLoading(false);
    }
  }

  // If backend is not ready yet, show a subtle banner
  if (!backendReady && errorMessage === null) {
    return (
      <main
        className="min-h-screen flex items-center justify-center p-6"
        style={{ background: '#08090D' }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            padding: '40px 32px',
            borderRadius: '20px',
            background: 'rgba(14, 15, 20, 0.85)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(124, 92, 255, 0.15)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
            color: '#7C5CFF',
          }}
        >
          <div className="flex flex-col items-center mb-4">
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #7C5CFF 0%, #22D3EE 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <span style={{ color: 'white', fontWeight: 700, fontSize: '24px' }}>N</span>
            </div>
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#F1F5F9' }}>Sign in</h1>
            <p style={{ fontSize: '14px', color: '#8B93A5' }}>Backend waking up... Please wait.</p>
          </div>
          <p style={{ fontSize: '12px', color: '#6B7280', marginBottom: '20px' }}>
            This may take 30-50 seconds on Render free tier. Refresh to retry.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: '#08090D' }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '40px 32px',
          borderRadius: '20px',
          background: 'rgba(14, 15, 20, 0.85)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(124, 92, 255, 0.15)',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
        }}
      >
        {/* Logo - centered at top */}
        <div className="flex flex-col items-center mb-6">
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #7C5CFF 0%, #22D3EE 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <span style={{ color: 'white', fontWeight: 700, fontSize: '24px' }}>N</span>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#F1F5F9', marginBottom: '6px' }}>
            Sign in
          </h1>
          <p style={{ fontSize: '14px', color: '#8B93A5' }}>Sign in with your account</p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          {/* Email */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#8B93A5',
                marginBottom: '8px',
              }}
            >
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.1)',
                background: '#111318',
                color: '#F1F5F9',
                fontSize: '15px',
                outline: 'none',
              }}
            />
          </div>

          {/* Password with eye toggle INSIDE */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#8B93A5',
                marginBottom: '8px',
              }}
            >
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={{
                  width: '100%',
                  padding: '12px 44px 12px 16px', // right padding for eye icon
                  borderRadius: '10px',
                  border: '1px solid rgba(255,255,255,0.1)',
                  background: '#111318',
                  color: '#F1F5F9',
                  fontSize: '15px',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  padding: '4px',
                  cursor: 'pointer',
                  color: '#8B93A5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Error message banner */}
          {errorMessage && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(244, 63, 94, 0.4)',
                background: 'rgba(244, 63, 94, 0.08)',
                color: '#F43F5E',
                fontSize: '13px',
                marginBottom: '12px',
                textAlign: 'center',
              }}
            >
              {errorMessage}
            </div>
          )}

          {/* Gradient button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px 20px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #7C5CFF 0%, #22D3EE 100%)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '15px',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1,
              marginTop: '4px',
              boxShadow: '0 8px 24px rgba(124, 92, 255, 0.35)',
              transition: 'all 0.2s ease',
            }}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin mr-2" />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        {/* Footer note */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            marginTop: '20px',
            fontSize: '12px',
            color: '#8B93A5',
            lineHeight: 1.5,
          }}
        >
          <Lock size={14} style={{ flexShrink: 0, marginTop: '2px', color: '#7C5CFF' }} />
          <span>
            Access is role-protected. Sessions use a secure refresh cookie and in-memory access
            token.
          </span>
        </div>
      </div>
    </main>
  );
}

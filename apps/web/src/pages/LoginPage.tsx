import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleSubmit() {
    setLoading(true);
    // submission logic
    setTimeout(() => {
      setLoading(false);
    }, 2000);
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

          {/* Error message */}
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid rgba(244, 63, 94, 0.4)',
                background: 'rgba(244, 63, 94, 0.08)',
                color: '#F43F5E',
                fontSize: '13px',
              }}
            >
              {error}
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
            {loading ? 'Signing in...' : 'Sign in'}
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

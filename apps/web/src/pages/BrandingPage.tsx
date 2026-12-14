import { useState, useEffect } from 'react';
import { useAuth } from '../lib/auth';
import { useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle, Image, Loader2, X, Palette, Settings } from 'lucide-react';
import { PageHeader } from '../components/ui';

interface BrandingData {
  companyName: string;
  logoUrl: string | null;
  lightLogo: string | null;
  favicon: string | null;
}

const DEFAULT_BRANDING: BrandingData = {
  companyName: 'Nexus FieldForce',
  logoUrl: null,
  lightLogo: null,
  favicon: '/favicon.ico',
};

export function BrandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [branding, setBranding] = useState<BrandingData>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLightLogo, setShowLightLogo] = useState(false);

  useEffect(() => {
    // Load branding from localStorage on mount
    const saved = localStorage.getItem('branding');
    if (saved) {
      try {
        setBranding(JSON.parse(saved));
      } catch {
        setBranding(DEFAULT_BRANDING);
      }
    }
  }, []);

  useEffect(() => {
    // Save branding to localStorage on change
    localStorage.setItem('branding', JSON.stringify(branding));
  }, [branding]);

  const handleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'logo' | 'light' | 'favicon',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file type
    const validTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a PNG, JPG, or WEBP image.');
      return;
    }

    // Check file size (limit: 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError('Image size must be under 2MB.');
      return;
    }

    setLoading(true);
    setError(null);

    // Simulate upload - in a real app, this would be an API call
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (type === 'logo') {
        setBranding((prev) => ({ ...prev, logoUrl: result }));
      } else if (type === 'light') {
        setBranding((prev) => ({ ...prev, lightLogo: result }));
        setShowLightLogo(true);
      } else if (type === 'favicon') {
        setBranding((prev) => ({ ...prev, favicon: result }));
      }
      setLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (type: 'logo' | 'light' | 'favicon') => {
    if (type === 'logo') {
      setBranding((prev) => ({ ...prev, logoUrl: null }));
    } else if (type === 'light') {
      setBranding((prev) => ({ ...prev, lightLogo: null }));
      setShowLightLogo(false);
    } else if (type === 'favicon') {
      setBranding((prev) => ({ ...prev, favicon: DEFAULT_BRANDING.favicon }));
    }
  };

  const saveBranding = () => {
    // In a real app, this would API-call the backend
    // For now, just save to localStorage
    localStorage.setItem('branding', JSON.stringify(branding));
    setError('Branding saved successfully!');
    setTimeout(() => setError(''), 3000);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-6">
        <PageHeader title="Branding" subtitle="Customize your company's appearance" />

        <div className="grid gap-6 mb-8">
          {/* Company Name */}
          <div>
            <label className="block text-sm text-muted mb-2">Company Name</label>
            <input
              value={branding.companyName}
              onChange={(e) => setBranding((b) => ({ ...b, companyName: e.target.value }))}
              className="w-full rounded-button bg-bg/60 border border-primary/30 text-sm text-text px-3 py-2 outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Nexus FieldForce"
            />
          </div>

          {/* Logo Upload */}
          <div>
            <label className="block text-sm text-muted mb-2">Primary Logo</label>
            <div className="flex items-center gap-2 border rounded-button border-border/30 px-3 py-2 cursor-pointer">
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={(e) => handleImageChange(e, 'logo')}
                className="hidden"
              />
              <div
                className="flex-1 flex flex-col items-center gap-2 px-4 py-2"
                style={{
                  background: branding.logoUrl
                    ? `url('${branding.logoUrl}') no-repeat center/cover`
                    : 'rgba(124, 92, 255, 0.1)',
                  borderColor: branding.logoUrl ? 'transparent' : 'border-primary/30',
                }}
              >
                {!branding.logoUrl ? (
                  <div>
                    <Image size={20} className="text-primary" />
                    <span>Upload logo</span>
                  </div>
                ) : (
                  <div>
                    <Image size={20} className="text-primary" />
                    <span>Change logo</span>
                  </div>
                )}
                {branding.logoUrl && (
                  <button
                    onClick={() => removeImage('logo')}
                    className="ml-2 text-xs text-danger hover:text-danger/90"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          </div>

          {/* Light Logo (for dark background) */}
          <div>
            <label className="block text-sm text-muted mb-2">Light Logo (for dark mode)</label>
            <div className="flex items-center gap-2 border rounded-button border-border/30 px-3 py-2 cursor-pointer">
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={(e) => handleImageChange(e, 'light')}
                className="hidden"
              />
              <div
                className="flex-1 flex flex-col items-center gap-2 px-4 py-2"
                style={{
                  background: branding.lightLogo
                    ? `url('${branding.lightLogo}') no-repeat center/cover`
                    : 'rgba(124, 92, 255, 0.05)',
                  borderColor: branding.lightLogo ? 'transparent' : 'border-primary/30',
                }}
              >
                {!branding.lightLogo ? (
                  <div>
                    <Image size={20} className="text-primary" />
                    <span>Upload light logo</span>
                  </div>
                ) : (
                  <div>
                    <Image size={20} className="text-primary" />
                    <span>Change light logo</span>
                  </div>
                )}
                {branding.lightLogo && (
                  <button
                    onClick={() => removeImage('light')}
                    className="ml-2 text-xs text-gray-600 hover:text-gray-700"
                  >
                    Remove
                  </button>
                )}
              </div>
              {showLightLogo && (
                <p className="mt-1 text-xs text-gray-500">Light logo shown on dark backgrounds</p>
              )}
            </div>
          </div>

          {/* Favicon */}
          <div>
            <label className="block text-sm text-muted mb-2">Favicon</label>
            <div className="flex items-center gap-2 border rounded-button border-border/30 px-3 py-2 cursor-pointer">
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={(e) => handleImageChange(e, 'favicon')}
                className="hidden"
              />
              <div
                className="flex-1 flex flex-col items-center gap-2 px-4 py-2"
                style={{
                  background: branding.favicon
                    ? `url('${branding.favicon}') no-repeat center/cover`
                    : 'rgba(124, 92, 255, 0.05)',
                  borderColor: branding.favicon ? 'transparent' : 'border-primary/30',
                }}
              >
                {!branding.favicon ? (
                  <div>
                    <Image size={20} className="text-primary" />
                    <span>Upload favicon</span>
                  </div>
                ) : (
                  <div>
                    <Image size={20} className="text-primary" />
                    <span>Change favicon</span>
                  </div>
                )}
                {branding.favicon && (
                  <button
                    onClick={() => removeImage('favicon')}
                    className="ml-2 text-xs text-gray-600 hover:text-gray-700"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-500">Used for browser tab</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          {/* Preview Section */}
          <div>
            <PageHeader title="Preview" subtitle="How branding appears across the app" />
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <div
                  className="h-20 w-full rounded-md bg-bg/50 border border-primary/20 flex items-center justify-center"
                  style={{
                    backgroundImage: branding.logoUrl ? `url('${branding.logoUrl}')` : 'none',
                  }}
                >
                  {branding.logoUrl ? (
                    <Image className="text-primary" size={40} />
                  ) : (
                    <span className="text-primary">NF</span>
                  )}
                </div>
                <div className="text-xs text-muted">Primary Logo</div>
              </div>
              <div>
                <div
                  className="h-20 w-full rounded-md bg-bg/50 border border-primary/20 flex items-center justify-center"
                  style={{
                    backgroundImage: branding.lightLogo ? `url('${branding.lightLogo}')` : 'none',
                  }}
                >
                  {branding.lightLogo ? (
                    <Image className="text-primary" size={40} />
                  ) : (
                    <span className="text-primary">LF</span>
                  )}
                </div>
                <div className="text-xs text-muted">Light Logo</div>
              </div>
              <div>
                <div
                  className="h-16 w-16 rounded-md bg-bg/50 flex items-center justify-center"
                  style={{
                    backgroundImage: branding.favicon ? `url('${branding.favicon}')` : 'none',
                  }}
                >
                  {branding.favicon ? (
                    <Image className="text-primary" size={24} />
                  ) : (
                    <span className="text-primary">NF</span>
                  )}
                </div>
                <div className="text-xs text-muted">Favicon</div>
              </div>
            </div>

            <div className="mt-4 p-4 rounded-border border-border/30 bg-bg/50">
              <p className="text-sm text-muted">
                Branding preview shows on: Login page, Sidebar, Topbar, Browser tab, and persists
                after re-login.
              </p>
            </div>
          </div>

          {/* Save Button */}
          <div>
            <button
              onClick={saveBranding}
              className="w-full px-6 py-3 rounded-button bg-gradient-primary text-white font-medium hover:bg-primary/90 transition-colors"
            >
              Save Branding
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

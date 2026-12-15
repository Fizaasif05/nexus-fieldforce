import { useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { cn } from '../lib/utils';
import branding from '../lib/branding';

const agentItems = [
  { to: '/agent/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/agent/attendance', label: 'Attendance', icon: CalendarDays },
  { to: '/agent/leaves', label: 'Leaves', icon: ClipboardList },
  { to: '/agent/profile', label: 'Profile', icon: UserRound },
];

export function AgentConsoleLayout() {
  const { status, user, logout } = useAuth();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  if (status === 'loading') {
    return (
      <div className="min-h-full bg-bg text-text flex items-center justify-center">
        <div className="text-sm text-muted">Loading session...</div>
      </div>
    );
  }

  if (status === 'anonymous' || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.role !== 'agent') {
    return <Navigate to="/" replace />;
  }

  const navItems = (
    <>
      {agentItems.map(({ to, label, icon: Icon }) => (
        <NavItem key={to} to={to} label={label} icon={Icon} />
      ))}
    </>
  );

  return (
    <div className="min-h-full bg-bg text-text flex">
      <aside className="w-64 shrink-0 border-r border-white/10 bg-surface/60 backdrop-blur-md hidden md:flex md:flex-col">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center shadow-glow">
            <UserRound size={18} className="text-accent" />
          </div>
          <div>
            <p className="font-heading font-bold text-sm leading-tight">{branding.companyName}</p>
            <p className="text-[11px] text-muted">Agent Console</p>
          </div>
        </div>
        <nav className="p-3 space-y-1 flex-1">{navItems}</nav>
        <div className="mt-auto p-3 border-t border-white/10 space-y-1">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted hover:text-text hover:bg-white/5 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun size={17} className="text-amber-400" />
            ) : (
              <Moon size={17} className="text-indigo-500" />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button
            onClick={() => void logout()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted hover:text-text hover:bg-white/5 transition-colors"
          >
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="border-b border-white/10 bg-surface/40 backdrop-blur-md sticky top-0 z-20">
          <div className="px-4 md:px-6 h-14 flex items-center justify-between gap-4">
            <button
              className="md:hidden text-muted hover:text-text"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Menu"
            >
              <LayoutDashboard size={20} />
            </button>
            <div className="md:hidden font-heading font-semibold text-sm">
              {branding.companyName} Agent
            </div>
            <div className="hidden md:block text-sm text-muted">My field workspace</div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-text leading-tight">{user.name}</p>
                <p className="text-[11px] text-muted capitalize">{user.role}</p>
              </div>
              <button
                onClick={() => void logout()}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-button border border-white/10 text-muted hover:text-text hover:bg-white/5 text-xs"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
          {menuOpen && (
            <nav className="md:hidden border-t border-white/10 px-3 py-2 flex gap-1 overflow-x-auto">
              {navItems}
            </nav>
          )}
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
          isActive
            ? 'bg-primary/10 text-primary border border-primary/20'
            : 'text-muted hover:text-text hover:bg-white/5 border border-transparent',
        )
      }
    >
      <Icon size={17} />
      <span className="whitespace-nowrap">{label}</span>
    </NavLink>
  );
}

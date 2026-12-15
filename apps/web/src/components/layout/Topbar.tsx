import { LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/utils';
import branding from '../../lib/branding';

const managerMobileItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/live-agents', label: 'Live agents' },
  { to: '/orders', label: 'Orders' },
  { to: '/agents', label: 'Agents' },
  { to: '/manager/leaves', label: 'Leaves' },
  { to: '/routes', label: 'Routes' },
  { to: '/shops', label: 'Shops' },
  { to: '/settings', label: 'Settings' },
];

const distributorMobileItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/orders', label: 'Orders' },
  { to: '/routes', label: 'Routes' },
];

export function Topbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const mobileItems = user?.role === 'distributor' ? distributorMobileItems : managerMobileItems;

  return (
    <header className="border-b border-white/10 bg-surface/40 backdrop-blur-md sticky top-0 z-20">
      <div className="px-4 md:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            className="md:hidden text-muted hover:text-text"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            <Menu size={20} />
          </button>
          <div className="md:hidden font-heading font-semibold text-sm">{branding.companyName}</div>
          <div className="hidden md:block text-sm text-muted">Field operations overview</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-text leading-tight">{user?.name}</p>
            <p className="text-[11px] text-muted capitalize">{user?.role}</p>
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
      {open && (
        <nav className="md:hidden border-t border-white/10 px-3 py-2 flex gap-1 overflow-x-auto">
          {mobileItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'px-3 py-2 rounded-lg text-xs whitespace-nowrap',
                  isActive ? 'bg-primary text-primary' : 'text-muted hover:text-text',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}

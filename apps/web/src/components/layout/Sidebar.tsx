import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Moon,
  Route,
  Settings,
  ShoppingBag,
  Store,
  Sun,
  Users,
  Radio,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTheme } from '../../lib/theme';
import { useAuth } from '../../lib/auth';
import branding from '../../lib/branding';
import { SessionUser } from '../../lib/api/endpoints';

const items = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live-agents', label: 'Live agents', icon: Radio },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/agents', label: 'Agents', icon: Users },
  { to: '/routes', label: 'Routes', icon: Route },
  { to: '/shops', label: 'Shops', icon: Store },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const distributorItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/routes', label: 'Routes', icon: Route },
];

const managerItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live-agents', label: 'Live agents', icon: Radio },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/agents', label: 'Agents', icon: Users },
  { to: '/manager/leaves', label: 'Leaves', icon: CalendarDays },
  { to: '/routes', label: 'Routes', icon: Route },
  { to: '/shops', label: 'Shops', icon: Store },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const role = user?.role ?? 'manager';
  const isDistributor = role === 'distributor';

  return (
    <aside className="w-64 shrink-0 border-r border-white/10 bg-surface/60 backdrop-blur-md hidden md:flex md:flex-col">
      <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center shadow-glow">
          <MapPinned size={18} className="text-accent" />
        </div>
        <div>
          <p className="font-heading font-bold text-sm leading-tight">{branding.companyName}</p>
          <p className="text-[11px] text-muted">
            {isDistributor ? 'Distributor Console' : 'Manager Console'}
          </p>
        </div>
      </div>
      <nav className="p-3 space-y-1 flex-1">
        {isDistributor
          ? distributorItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
                      isActive
                        ? 'bg-primary/10 text-primary border border-primary/20 shadow-[0_0_0_1px_rgba(124,92,255,0.08)] group-hover:bg-primary/20'
                        : 'text-muted hover:text-text hover:bg-white/5 border border-transparent hover:translate-x-0.5',
                    )
                  }
                >
                  <Icon
                    size={17}
                    className="transition-transform duration-200 group-hover:scale-110"
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })
          : managerItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200',
                      isActive
                        ? 'bg-primary/10 text-primary border border-primary/20 shadow-[0_0_0_1px_rgba(124,92,255,0.08)] group-hover:bg-primary/20'
                        : 'text-muted hover:text-text hover:bg-white/5 border border-transparent hover:translate-x-0.5',
                    )
                  }
                >
                  <Icon
                    size={17}
                    className="transition-transform duration-200 group-hover:scale-110"
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
      </nav>
      <div className="mt-auto p-3 border-t border-white/10 space-y-1">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted hover:text-text hover:bg-white/5 border border-transparent transition-colors"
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
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted hover:text-text hover:bg-white/5 border border-transparent transition-colors"
        >
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
        <div className="flex items-center gap-2 px-3 pt-2 text-[11px] text-muted">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
          </span>
          Live operations console
        </div>
      </div>
    </aside>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { CalendarDays, LayoutDashboard, Route, ShoppingBag, Store } from 'lucide-react';
import { useAuth } from '../lib/auth';

const managerItems = [
  { label: 'Live agents', to: '/live-agents', icon: LayoutDashboard },
  { label: 'Orders', to: '/orders', icon: ShoppingBag },
  { label: 'Agents', to: '/agents', icon: LayoutDashboard },
  { label: 'Leaves', to: '/manager/leaves', icon: CalendarDays },
  { label: 'Routes', to: '/routes', icon: Route },
  { label: 'Shops', to: '/shops', icon: Store },
];

const distributorItems = [
  { label: 'Orders', to: '/orders', icon: ShoppingBag },
  { label: 'Routes', to: '/routes', icon: Route },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const items = user?.role === 'distributor' ? distributorItems : managerItems;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4 flex items-start justify-center"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg mt-[12vh] glass rounded-card shadow-card overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command palette" className="bg-transparent">
          <div className="border-b border-white/10 px-3">
            <Command.Input
              autoFocus
              placeholder="Go to page..."
              className="w-full bg-transparent py-3 text-sm text-text outline-none placeholder:text-muted"
            />
          </div>
          <Command.List className="max-h-72 overflow-auto p-2">
            <Command.Empty className="px-3 py-6 text-sm text-muted text-center">
              No results.
            </Command.Empty>
            <Command.Group heading="Navigation" className="text-[11px] text-muted px-2 py-1">
              {items.map((item) => (
                <Command.Item
                  key={item.to}
                  value={item.label}
                  onSelect={() => go(item.to)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-text cursor-pointer aria-selected:bg-accent/12 aria-selected:text-accent"
                >
                  <item.icon size={16} className="text-muted" />
                  <span>{item.label}</span>
                  <span className="ml-auto text-[11px] text-muted">{item.to}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
          <div className="border-t border-white/10 px-3 py-2 text-[11px] text-muted flex justify-between">
            <span>Navigate dashboard</span>
            <span>Esc to close</span>
          </div>
        </Command>
      </div>
    </div>
  );
}

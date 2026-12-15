import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { X } from 'lucide-react';

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
};
export const fadeUp = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex items-start justify-between gap-4 mb-6"
    >
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </motion.div>
  );
}

function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (latest) => Math.round(latest).toLocaleString());
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.8, ease: 'easeOut' });
    return () => controls.stop();
  }, [mv, value]);
  return <motion.span>{rounded}</motion.span>;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      className="glass rounded-card p-4 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-muted mb-1">{label}</p>
        {icon ? <div className="text-accent shrink-0">{icon}</div> : null}
      </div>
      <p className="font-heading text-2xl font-bold text-text">
        {typeof value === 'number' ? <CountUp value={value} /> : value}
      </p>
      {hint && <p className="text-[11px] text-muted mt-1">{hint}</p>}
    </motion.div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="rounded-card border border-dashed border-white/15 p-8 text-center">
      <p className="text-sm font-medium text-text">{title}</p>
      {detail && <p className="text-xs text-muted mt-1">{detail}</p>}
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.button
            aria-label="Close drawer"
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className={`relative h-full w-full ${wide ? 'max-w-2xl' : 'max-w-xl'} glass border-l border-white/10 shadow-card overflow-y-auto`}
          >
            <div className="sticky top-0 z-10 px-6 py-4 border-b border-white/10 bg-surface/70 backdrop-blur-md flex items-start justify-between gap-4">
              <div>
                <h2 className="font-heading text-lg font-semibold text-text">{title}</h2>
                {subtitle && <p className="text-xs text-muted mt-1">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-button text-muted hover:text-text hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const v = value.toLowerCase();
  const cls =
    v === 'visited' || v === 'completed' || v === 'active' || v === 'placed' || v === 'confirmed'
      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20'
      : v === 'cancelled' || v === 'inactive' || v === 'skipped'
        ? 'bg-red-500/10 text-red-300 border-red-400/20'
        : 'bg-amber-500/10 text-amber-300 border-amber-400/20';
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] border capitalize ${cls}`}>
      {value}
    </span>
  );
}

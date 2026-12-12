import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../lib/auth";
import { Sidebar } from "../components/layout/Sidebar";
import { Topbar } from "../components/layout/Topbar";
import { CommandPalette } from "../components/CommandPalette";

export function ProtectedLayout() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="min-h-full bg-bg text-text flex items-center justify-center">
        <div className="text-sm text-muted">Loading session...</div>
      </div>
    );
  }

  if (status === "anonymous" || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.role === "agent") {
    return (
      <div className="min-h-full bg-bg text-text flex items-center justify-center p-6">
        <div className="glass rounded-card p-6 max-w-md text-center">
          <h1 className="font-heading text-lg font-semibold mb-2">Manager console only</h1>
          <p className="text-sm text-muted">This account is an agent. Use the mobile app for field operations.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-bg text-text flex">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar />
        <main className="flex-1 p-6 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: "easeOut" }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <CommandPalette />
    </div>
  );
}

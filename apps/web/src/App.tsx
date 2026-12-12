import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./lib/auth";
import { AuthProvider } from "./lib/auth-provider";
import { ThemeProvider } from "./lib/theme";
import { ProtectedLayout } from "./pages/ProtectedLayout";
import { LoginPage } from "./pages/LoginPage";
import { LiveAgentsPage } from "./pages/LiveAgentsPage";
import { OrdersPage } from "./pages/OrdersPage";
import { RoutesPage } from "./pages/RoutesPage";
import { ShopsPage } from "./pages/ShopsPage";
import { AgentsPage } from "./pages/AgentsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DistributorPage } from "./pages/DistributorPage";

function RoleRedirect() {
  const navigate = useNavigate();
  const { status, user } = useAuth();

  useEffect(() => {
    if (status === "authenticated") {
      const target = user?.role === "distributor" ? "/distributor" : "/dashboard";
      navigate(target, { replace: true });
    }
  }, [status, user?.role, navigate]);

  return null;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/live-agents" element={<LiveAgentsPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/shops" element={<ShopsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/distributor" element={<DistributorPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}
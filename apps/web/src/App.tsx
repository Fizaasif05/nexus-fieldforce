import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { AuthProvider } from './lib/auth-provider';
import { ThemeProvider } from './lib/theme';
import { ProtectedLayout } from './pages/ProtectedLayout';
import { ConsoleLayout } from './pages/ConsoleLayout';
import { AgentConsoleLayout } from './pages/AgentConsoleLayout';
import { LoginPage } from './pages/LoginPage';
import { LiveAgentsPage } from './pages/LiveAgentsPage';
import { OrdersPage } from './pages/OrdersPage';
import { RoutesPage } from './pages/RoutesPage';
import { ShopsPage } from './pages/ShopsPage';
import { AgentsPage } from './pages/AgentsPage';
import { SettingsPage } from './pages/SettingsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DistributorPage } from './pages/DistributorPage';
import { AgentDashboardPage } from './pages/agent/AgentDashboardPage';
import { AgentAttendancePage } from './pages/agent/AgentAttendancePage';
import { AgentLeavesPage } from './pages/agent/AgentLeavesPage';
import { AgentProfilePage } from './pages/agent/AgentProfilePage';
import { ManagerLeavesPage } from './pages/ManagerLeavesPage';

function RoleHome() {
  const { user } = useAuth();
  if (user?.role === 'agent') return <Navigate to="/agent/dashboard" replace />;
  if (user?.role === 'distributor') return <Navigate to="/distributor" replace />;
  return <Navigate to="/dashboard" replace />;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<RoleHome />} />

            <Route element={<ConsoleLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/live-agents" element={<LiveAgentsPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/agents" element={<AgentsPage />} />
              <Route path="/routes" element={<RoutesPage />} />
              <Route path="/shops" element={<ShopsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/distributor" element={<DistributorPage />} />
              <Route path="/manager/leaves" element={<ManagerLeavesPage />} />
            </Route>

            <Route path="/agent" element={<AgentConsoleLayout />}>
              <Route index element={<Navigate to="/agent/dashboard" replace />} />
              <Route path="dashboard" element={<AgentDashboardPage />} />
              <Route path="attendance" element={<AgentAttendancePage />} />
              <Route path="leaves" element={<AgentLeavesPage />} />
              <Route path="profile" element={<AgentProfilePage />} />
            </Route>

            <Route path="*" element={<RoleHome />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}

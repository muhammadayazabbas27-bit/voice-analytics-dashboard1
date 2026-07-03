import { Navigate, Routes, Route, useLocation } from 'react-router-dom'
import { useRole } from './context/RoleContext.jsx'
import LoginPage from './pages/LoginPage.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import ClientLayout from './layouts/ClientLayout.jsx'
import CreateClientPage from './pages/CreateClientPage.jsx'
import ManageClientsPage from './pages/ManageClientsPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import CallsPage from './pages/CallsPage.jsx'
import VapiLogsPage from './pages/VapiLogsPage.jsx'
import RetellLogsPage from './pages/RetellLogsPage.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import CrmPage from './pages/CrmPage.jsx'

function RequireAuth({ role, children }) {
  const { role: currentRole, isLoggedIn } = useRole()
  const location = useLocation()

  if (!isLoggedIn) return <Navigate to="/" state={{ from: location }} replace />
  if (role && currentRole !== role) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route path="/admin" element={<RequireAuth role="admin"><AdminLayout /></RequireAuth>}>
        <Route index element={<Navigate to="create-client" replace />} />
        <Route path="create-client" element={<CreateClientPage />} />
        <Route path="manage-clients" element={<ManageClientsPage />} />
      </Route>

      <Route path="/dashboard/:clientName" element={<RequireAuth role="client"><ClientLayout /></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="calls" element={<CallsPage />} />
        <Route path="vapi-logs" element={<VapiLogsPage />} />
        <Route path="retell-logs" element={<RetellLogsPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="crm" element={<CrmPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

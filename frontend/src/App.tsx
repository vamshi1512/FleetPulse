import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/app-shell'
import { AdminPage } from '@/pages/admin-page'
import { AlertsPage } from '@/pages/alerts-page'
import { DashboardPage } from '@/pages/dashboard-page'
import { DeviceDetailPage } from '@/pages/device-detail-page'
import { FleetPage } from '@/pages/fleet-page'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/fleet" element={<FleetPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/devices/:deviceId" element={<DeviceDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

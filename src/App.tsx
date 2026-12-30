import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardLayout } from './layouts/DashboardLayout'
import { MarketingLayout } from './layouts/MarketingLayout'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { ApiKeysPage, ProjectsPage, SettingsPage } from './pages/ConfigPages'
import { DeadLettersPage } from './pages/DeadLettersPage'
import { DeliveriesPage, DeliveryDetailPage } from './pages/DeliveriesPages'
import { DocsPage } from './pages/DocsPage'
import { EndpointDetailPage, EndpointsPage } from './pages/EndpointsPages'
import { EventDetailPage, EventsPage } from './pages/EventsPages'
import { LandingPage } from './pages/LandingPage'
import { OverviewPage } from './pages/OverviewPage'

export default function App() {
  return (
    <Routes>
      <Route element={<MarketingLayout />}>
        <Route path="/" element={<LandingPage />} />
      </Route>
      <Route path="/docs" element={<DocsPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/:id" element={<EventDetailPage />} />
        <Route path="deliveries" element={<DeliveriesPage />} />
        <Route path="deliveries/:id" element={<DeliveryDetailPage />} />
        <Route path="dead-letters" element={<DeadLettersPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="endpoints" element={<EndpointsPage />} />
        <Route path="endpoints/:id" element={<EndpointDetailPage />} />
        <Route path="api-keys" element={<ApiKeysPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

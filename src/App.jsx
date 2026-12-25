import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Alerts from './components/alerts/Alerts';
import Logs from './components/logs/Logs';
import Metrics from './components/metrics/Metrics';
import AppShell from './components/shell/AppShell';
import ToastProvider from './components/ui/ToastProvider';

function AppRoutes() {
  const location = useLocation();
  const toMetrics = <Navigate to={`/metrics${location.search}`} replace />;

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={toMetrics} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/metrics" element={<Metrics />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="*" element={toMetrics} />
      </Routes>
    </AppShell>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;

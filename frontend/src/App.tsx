import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Dashboard from './pages/Dashboard';
import CallSimulator from './pages/CallSimulator';
import CallLogs from './pages/CallLogs';
import Doctors from './pages/Doctors';
import Appointments from './pages/Appointments';
import KnowledgeBase from './pages/KnowledgeBase';
import Settings from './pages/Settings';
import SetupWizard from './components/setup/SetupWizard';
import { hospitalAPI } from './api/client';
import { useAppStore } from './store/appStore';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';

export default function App() {
  const { hospital, setupComplete, setHospital } = useAppStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // @ts-ignore
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';
    hospitalAPI.get()
      .then((r) => {
        setHospital(r.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [setHospital]);

  if (loading) {
    return (
      <div style={{
        height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg-primary)', color: 'var(--text-secondary)'
      }}>
        Initializing Sonar AI...
      </div>
    );
  }

  // If setup is not complete, force the wizard experience
  if (hospital && !setupComplete) {
    return (
      <ThemeProvider>
        <div style={{
          height: '100vh', display: 'flex', flexDirection: 'column',
          background: 'var(--bg-primary)', overflowY: 'auto', padding: '40px 20px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <h1 style={{ fontSize: '32px', marginBottom: '8px', color: 'var(--text-primary)' }}>Welcome to Sonar AI</h1>
            <p style={{ color: 'var(--text-muted)' }}>Let's get your medical center set up in just a few minutes.</p>
          </div>
          <SetupWizard onComplete={() => hospitalAPI.get().then(r => setHospital(r.data))} />
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <SocketProvider>
        <BrowserRouter>
          <div style={{
            display: 'flex',
            height: '100vh',
            overflow: 'hidden',
            background: 'var(--bg-primary)',
          }}>
            <Sidebar />
            <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/simulator" element={<CallSimulator />} />
                <Route path="/call-logs" element={<CallLogs />} />
                <Route path="/doctors" element={<Doctors />} />
                <Route path="/appointments" element={<Appointments />} />
                <Route path="/knowledge-base" element={<KnowledgeBase />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </SocketProvider>
    </ThemeProvider>
  );
}

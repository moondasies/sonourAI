import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, PhoneCall, Users, Calendar,
  BookOpen, Settings, Activity, ClipboardList, Sun, Moon
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../context/ThemeContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/simulator', icon: PhoneCall, label: 'Call Simulator' },
  { to: '/call-logs', icon: ClipboardList, label: 'Call Logs' },
  { to: '/doctors', icon: Users, label: 'Doctors' },
  { to: '/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/knowledge-base', icon: BookOpen, label: 'Knowledge Base' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
  const hospital = useAppStore((s) => s.hospital);
  const { theme, toggleTheme } = useTheme();

  return (
    <aside style={{
      width: '260px',
      minWidth: '260px',
      height: '100%',
      background: 'var(--sidebar-bg)',
      display: 'flex',
      flexDirection: 'column',
      padding: '32px 20px',
      borderRight: '1px solid var(--border)',
      transition: 'all 0.3s ease',
    }}>
      {/* Catchy Logo */}
      <div style={{ marginBottom: '40px', padding: '0 8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '44px', height: '44px', borderRadius: '14px',
            background: 'linear-gradient(135deg, #2E7D32, #81C784)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 16px var(--primary-glow)',
          }}>
            <Activity size={24} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '20px', color: 'var(--text-primary)', letterSpacing: '-0.03em', lineHeight: 1 }}>Sonar AI</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>Medical Hub</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} />
            <span style={{ fontSize: '14px' }}>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer Controls & User Info */}
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="glass-card"
          style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            padding: '12px 16px', borderRadius: '12px',
            cursor: 'pointer', width: '100%', border: '1px solid var(--border)',
            background: 'var(--bg-card)', color: 'var(--text-primary)',
            fontSize: '13px', fontWeight: 600,
          }}
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>

        {hospital && (
          <div className="card" style={{
            padding: '12px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '12px',
              background: 'var(--primary)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', color: 'white',
              boxShadow: '0 4px 8px var(--primary-glow)'
            }}>
              <Users size={18} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Medical Admin
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {hospital.name}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

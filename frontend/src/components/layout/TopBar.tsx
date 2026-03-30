import { Bell, Wifi } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

interface TopBarProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function TopBar({ title, subtitle, actions }: TopBarProps) {
  const stats = useAppStore((s) => s.stats);

  return (
    <header className="glass" style={{
      height: '72px',
      display: 'flex',
      alignItems: 'center',
      padding: '0 32px',
      gap: '24px',
      zIndex: 10,
      borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
    }}>
      <div style={{ flex: 1 }}>
        <h1 style={{ fontSize: '18px', fontWeight: 800, color: '#F9FAFB', letterSpacing: '-0.02em' }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ fontSize: '13px', color: '#6B7280', marginTop: '2px', fontWeight: 500 }}>{subtitle}</p>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {actions}

        <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.05)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.1)', padding: '6px 12px', borderRadius: '100px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <div className="pulse" style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} />
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#10B981', letterSpacing: '0.05em' }}>LIVE</span>
          </div>

          {stats && (
            <div style={{ fontSize: '13px', color: '#9CA3AF', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color: '#F9FAFB', fontWeight: 700 }}>{stats.today_appointments}</span>
              appt today
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

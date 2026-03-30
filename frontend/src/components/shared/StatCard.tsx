interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color?: string;
  subtitle?: string;
}

export default function StatCard({ label, value, icon, color = '#3B82F6', subtitle }: StatCardProps) {
  return (
    <div className="stat-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </span>
        <div style={{
          width: '36px', height: '36px', borderRadius: '10px',
          background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color }}>{icon}</span>
        </div>
      </div>
      <div>
        <div style={{ fontSize: '28px', fontWeight: 700, color: '#F9FAFB', lineHeight: 1 }}>
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px' }}>{subtitle}</div>
        )}
      </div>
    </div>
  );
}

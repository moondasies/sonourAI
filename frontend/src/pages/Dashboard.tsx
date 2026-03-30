import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, Calendar, MessageSquare, TrendingUp, 
  Activity, ArrowRight, Clock, ShieldAlert, BarChart3, CalendarCheck
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { hospitalAPI, conversationsAPI } from '../api/client';
import { useAppStore } from '../store/appStore';
import TopBar from '../components/layout/TopBar';
import StatCard from '../components/shared/StatCard';

// Realistic Mock Data for UI/UX demonstration
const trendData = [
  { name: 'Mon', patients: 12 },
  { name: 'Tue', patients: 18 },
  { name: 'Wed', patients: 15 },
  { name: 'Thu', patients: 22 },
  { name: 'Fri', patients: 30 },
  { name: 'Sat', patients: 25 },
  { name: 'Sun', patients: 10 },
];

const hourlyData = [
  { hour: '08:00', load: 30 },
  { hour: '10:00', load: 85 },
  { hour: '12:00', load: 60 },
  { hour: '14:00', load: 95 },
  { hour: '16:00', load: 70 },
  { hour: '18:00', load: 40 },
  { hour: '20:00', load: 15 },
];

const urgencyData = [
  { name: 'High', value: 3, color: '#EF4444' },
  { name: 'Medium', value: 8, color: '#F59E0B' },
  { name: 'Low', value: 12, color: '#10B981' },
];

export default function Dashboard() {
  const { hospital, stats, setHospital, setStats } = useAppStore();
  const navigate = useNavigate();
  const [recentConvs, setRecentConvs] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = () => {
      hospitalAPI.get().then((r) => setHospital(r.data)).catch(() => {});
      hospitalAPI.stats().then((r) => setStats(r.data)).catch(() => {});
      conversationsAPI.list().then((r) => setRecentConvs(r.data.slice(0, 5))).catch(() => {});
    };

    fetchData();

    const handleUpdate = (e: any) => {
      const { type } = e.detail;
      if (['NEW_CONVERSATION', 'NEW_APPOINTMENT', 'UPDATE_APPOINTMENT'].includes(type)) {
        fetchData();
      }
    };

    window.addEventListener('sonar-ai-event', handleUpdate);
    return () => window.removeEventListener('sonar-ai-event', handleUpdate);
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  // Integration of Real-time stats
  const activeTrend = stats?.trend_stats || trendData;
  const activeUrgency = stats?.urgency_stats || urgencyData;
  const activeHourly = stats?.hourly_stats || hourlyData;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-primary)' }}>
      <TopBar
        title={hospital?.name || 'Sonar AI'}
        subtitle="Healthcare Intelligence Overhaul"
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h2 style={{ fontSize: '32px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
              {getGreeting()}, Admin
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginTop: '4px' }}>
              Real-time telemetry for {hospital?.name || 'Sonar AI Medical Center'}.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-hover)', padding: '6px 16px', borderRadius: '100px', alignItems: 'center', border: '1px solid var(--border)' }}>
              <div className="pulse" style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10B981' }} />
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#10B981' }}>LIVE TELEMETRY</span>
            </div>
          </div>
        </div>

        {/* Core Metrics Cards (Dynamic) */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '24px', marginBottom: '32px',
        }}>
          <StatCard
            label="On-Call Doctors"
            value={stats?.total_doctors ?? '—'}
            icon={<Users size={20} />}
            color="#2E7D32"
            subtitle="Currently in rotation"
          />
          <StatCard
            label="Daily Admissions"
            value={stats?.today_appointments ?? '—'}
            icon={<Calendar size={20} />}
            color="#10B981"
            subtitle="Scheduled for today"
          />
          <StatCard
            label="Inquiry Intelligence"
            value={stats?.total_conversations ?? '—'}
            icon={<MessageSquare size={20} />}
            color="#1565C0"
            subtitle="Conversations via AI Assistant"
          />
          <StatCard
            label="Conversion rate"
            value={stats?.total_conversations ? `${Math.round((stats.booked_conversations / stats.total_conversations) * 100)}%` : '0%'}
            icon={<TrendingUp size={20} />}
            color="#F59E0B"
            subtitle="Call-to-appointment"
          />
        </div>

        {/* Dynamic Analytics Visuals */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '32px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={18} color="var(--primary)" /> Patient Session Volume (7D)
              </h3>
            </div>
            <div style={{ height: '300px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activeTrend}>
                  <defs>
                    <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 12}} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-card)'}}
                    itemStyle={{color: 'var(--primary)', fontWeight: 700}}
                  />
                  <Area type="monotone" dataKey="patients" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorPatients)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="#EF4444" /> Live Triage Urgency
            </h3>
            <div style={{ height: '220px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeUrgency}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {activeUrgency.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px', marginTop: '16px' }}>
              {activeUrgency.map((item: any) => (
                <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '5px', background: item.color }} />
                    {item.name}
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '13px' }}>{item.value || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '24px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} color="var(--primary)" /> Facility Load Distribution (Today)
            </h3>
            <div style={{ height: '250px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeHourly}>
                  <Bar 
                    dataKey="load" 
                    fill="var(--primary)" 
                    radius={[6, 6, 0, 0]} 
                    barSize={20}
                  />
                  <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 11}} />
                  <YAxis hide />
                  <Tooltip cursor={{fill: 'var(--bg-hover)'}} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BarChart3 size={18} color="var(--primary)" /> Real-time Triage Activity
              </h3>
              <button onClick={() => navigate('/call-logs')} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '12px', fontWeight: 700 }}>
                Historical Logs
              </button>
            </div>
            <div style={{ padding: '0 24px' }}>
              {recentConvs.length === 0 ? (
                <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
                  Awaiting live triage sessions...
                </div>
              ) : (
                recentConvs.map((conv) => (
                  <div key={conv.id} style={{ 
                    padding: '20px 4px', borderBottom: '1px solid var(--border-light)', 
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center' 
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                       <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                          <Users size={20} />
                       </div>
                       <div>
                          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                            {conv.patient_name || 'Anonymous Patient'}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                            {conv.assigned_department || 'General Triage'} • <span style={{ color: conv.urgency === 'high' ? '#EF4444' : 'var(--text-muted)'}}>
                              {conv.urgency?.toLowerCase() === 'high' ? 'ACUTE PRIORITY' : conv.urgency?.toLowerCase() === 'medium' ? 'MODERATE' : 'STABLE'}
                            </span>
                          </div>
                       </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                       <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                         {conv.booking_status === 'booked' ? <><CalendarCheck size={14} /> Scheduled</> : 'Observation'}
                       </div>
                       <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                         {new Date(conv.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' })}
                       </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

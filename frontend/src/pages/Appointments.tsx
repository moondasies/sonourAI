import { useState, useEffect } from 'react';
import { Search, Calendar, ChevronDown, CheckCircle2, XCircle, Clock, Filter } from 'lucide-react';
import { appointmentsAPI } from '../api/client';
import type { Appointment } from '../types';
import TopBar from '../components/layout/TopBar';
import Modal from '../components/shared/Modal';

export default function Appointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchAppointments = () => {
      setLoading(true);
      appointmentsAPI.list(statusFilter !== 'all' ? statusFilter : undefined)
        .then((r) => setAppointments(r.data))
        .catch(() => {})
        .finally(() => setLoading(false));
    };

    fetchAppointments();

    const handleUpdate = (e: any) => {
      const { type } = e.detail;
      if (['NEW_APPOINTMENT', 'UPDATE_APPOINTMENT'].includes(type)) {
        console.log('Refreshing appointments due to real-time event:', type);
        fetchAppointments();
      }
    };

    window.addEventListener('sonar-ai-event', handleUpdate);
    return () => window.removeEventListener('sonar-ai-event', handleUpdate);
  }, [statusFilter]);

  const handleStatusChange = async (apptId: string, newStatus: string) => {
    setUpdatingId(apptId);
    try {
      const res = await appointmentsAPI.update(apptId, { status: newStatus });
      setAppointments(prev => prev.map(a => a.id === apptId ? { ...a, status: res.data.status } : a));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
    setUpdatingId(null);
  };

  const filtered = appointments.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.patient_name.toLowerCase().includes(q) ||
      a.doctor_name.toLowerCase().includes(q) ||
      a.department.toLowerCase().includes(q)
    );
  });

  const formatDate = (d: string) => {
    if (!d) return '—';
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-primary)' }}>
      <TopBar 
        title="Appointments" 
        subtitle={`${appointments.length} total patient records managed by AI Assistant`} 
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        {/* Advanced Filters */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="input"
              placeholder="Search by patient, doctor or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '44px' }}
            />
          </div>
          
          <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-hover)', padding: '6px', borderRadius: '14px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px', borderRight: '1px solid var(--border)', marginRight: '4px' }}>
              <Filter size={14} color="var(--primary)" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>Status</span>
            </div>
            {['All', 'scheduled', 'completed', 'cancelled'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s === 'All' ? '' : s)}
                style={{
                  padding: '8px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  cursor: 'pointer', transition: 'all 0.2s', textTransform: 'capitalize',
                  border: 'none',
                  background: (statusFilter === s || (s === 'All' && !statusFilter)) ? 'var(--primary)' : 'transparent',
                  color: (statusFilter === s || (s === 'All' && !statusFilter)) ? 'white' : 'var(--text-secondary)',
                  boxShadow: (statusFilter === s || (s === 'All' && !statusFilter)) ? '0 4px 12px var(--primary-glow)' : 'none'
                }}
              >
                {s === 'scheduled' ? 'Scheduled' : s === 'completed' ? 'Done' : s === 'cancelled' ? 'Cancelled' : 'All'}
              </button>
            ))}
          </div>
        </div>

        {/* Professional Table */}
        <div className="card" style={{ overflow: 'hidden', border: '1px solid var(--border)' }}>
          {loading ? (
            <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-muted)' }}>Fetching appointment ledger...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '80px', textAlign: 'center' }}>
              <Calendar size={48} style={{ margin: '0 auto 16px', color: 'var(--border)', display: 'block' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-secondary)' }}>No records found</h3>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px' }}>Try adjusting your search or filters.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient Identification</th>
                    <th>Medical Professional</th>
                    <th>Date & Time</th>
                    <th>Primary Symptoms</th>
                    <th>Current Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((appt) => (
                    <tr key={appt.id} style={{ opacity: updatingId === appt.id ? 0.5 : 1 }}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '15px' }}>{appt.patient_name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Ref: {appt.id.substring(0, 8)}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                            <span style={{ fontSize: '12px', fontWeight: 800 }}>Dr</span>
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '14px' }}>{appt.doctor_name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--primary)', fontWeight: 700 }}>{appt.department}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{formatDate(appt.date)}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} /> {appt.time_slot}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxWidth: '240px' }}>
                          {appt.symptoms.map((s, i) => (
                            <span key={i} style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)', fontSize: '11px', padding: '4px 10px', borderRadius: '6px', fontWeight: 600 }}>{s}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div style={{ position: 'relative', width: 'fit-content' }}>
                          <select
                            value={appt.status}
                            onChange={(e) => handleStatusChange(appt.id, e.target.value)}
                            disabled={updatingId === appt.id}
                            style={{
                              appearance: 'none',
                              padding: '8px 32px 8px 16px',
                              borderRadius: '100px',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: 'none',
                              outline: 'none',
                              color: 'white',
                              background: appt.status === 'scheduled' ? '#1565C0' : appt.status === 'completed' ? '#2E7D32' : '#EF4444',
                              boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
                              transition: 'all 0.2s'
                            }}
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                          <ChevronDown size={14} color="white" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

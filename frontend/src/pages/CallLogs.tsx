import React, { useEffect, useState } from 'react';
import TopBar from '../components/layout/TopBar';
import { ClipboardList, Trash2, User, Activity, CalendarCheck } from 'lucide-react';
import { conversationsAPI } from '../api/client';

export default function CallLogs() {
  const [logs, setLogs] = useState<any[]>([]);

  const fetchLogs = async () => {
    try {
      const res = await conversationsAPI.list();
      setLogs(res.data);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    }
  };

  useEffect(() => {
    fetchLogs();

    const handleUpdate = (e: any) => {
      const { type } = e.detail;
      if (type === 'NEW_CONVERSATION' || type === 'NEW_APPOINTMENT') {
        fetchLogs();
      }
    };

    window.addEventListener('sonar-ai-event', handleUpdate);
    return () => window.removeEventListener('sonar-ai-event', handleUpdate);
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this log?')) return;
    try {
      await conversationsAPI.delete(id);
      fetchLogs();
    } catch (err) {
      console.error('Failed to delete log:', err);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const getUrgencyLabel = (urgency: string) => {
    const map: Record<string, string> = {
      'low': 'STABLE',
      'medium': 'MODERATE',
      'high': 'ACUTE PRIORITY'
    };
    return map[urgency.toLowerCase()] || urgency.toUpperCase();
  };

  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'booked': return <span className="badge badge-primary">Booked</span>;
      case 'not booked': return <span className="badge badge-yellow">Not Booked</span>;
      case 'cancelled': return <span className="badge badge-red">Cancelled</span>;
      default: return <span className="badge badge-secondary">Pending</span>;
    }
  };

  return (
    <div className="animate-fade-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)', position: 'relative', overflow: 'hidden' }}>
      <TopBar 
        title="Call History" 
        subtitle="Historical clinical ledger of patient interactions"
      />
      
      <div style={{ padding: '32px', overflowY: 'auto', flex: 1 }}>
        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>Audit Ledger</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Review and manage AI triage session history</p>
            </div>
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Classification</th>
                <th>Clinical Pathway</th>
                <th>Language</th>
                <th style={{ textAlign: 'right' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr 
                  key={log.id} 
                  onClick={() => setSelectedLog(log)}
                  style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                  className="hover-row"
                >
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={14} color="var(--primary)" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{log.patient_name || 'Anonymous'}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>{formatDate(log.created_at)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${log.urgency === 'high' ? 'badge-red' : log.urgency === 'medium' ? 'badge-yellow' : 'badge-green'}`} style={{ fontWeight: 900, fontSize: '10px' }}>
                      <Activity size={10} style={{ marginRight: '6px' }} />
                      {getUrgencyLabel(log.urgency)}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      {log.assigned_department || 'General Medicine'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {log.language || 'en'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {getStatusBadge(log.booking_status)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Audit ledger is currently empty.
            </div>
          )}
        </div>
      </div>

      {/* Transcript Drawer */}
      {selectedLog && (
        <div 
          style={{ 
            position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, 
            background: 'rgba(0,0,0,0.3)', zIndex: 100, display: 'flex', justifyContent: 'flex-end' 
          }}
          onClick={() => setSelectedLog(null)}
        >
          <div 
            style={{ width: '500px', background: 'var(--bg-card)', height: '100%', boxShadow: '-10px 0 30px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h3 style={{ fontSize: '20px', fontWeight: 800 }}>Call Transcript</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Session ID: {selectedLog.id.slice(-8)}</p>
                </div>
                <button onClick={() => setSelectedLog(null)} className="btn-secondary" style={{ padding: '8px' }}>Close</button>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
                <div style={{ marginBottom: '32px' }}>
                    <h4 style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px' }}>AI Summary</h4>
                    <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--text-primary)', background: 'var(--bg-hover)', padding: '16px', borderRadius: '12px' }}>
                        {selectedLog.summary || "Summary generation in progress or not available."}
                    </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '32px' }}>
                    <div>
                        <h4 style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Patient Intent</h4>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>{selectedLog.intent || "Unknown"}</div>
                    </div>
                    <div>
                        <h4 style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Recommended</h4>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#10B981' }}>{selectedLog.recommended_action || "Standard Triage"}</div>
                    </div>
                </div>

                <h4 style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '20px' }}>Full Conversation</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {selectedLog.messages?.map((m: any, idx: number) => (
                        <div key={idx} style={{ padding: '12px', borderRadius: '8px', background: m.role === 'user' ? 'rgba(0,0,0,0.02)' : 'var(--bg-hover)', borderLeft: m.role === 'user' ? '3px solid var(--border)' : '3px solid var(--primary)' }}>
                            <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase' }}>{m.role}</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{m.content}</div>
                        </div>
                    ))}
                </div>
            </div>
            <div style={{ padding: '24px', borderTop: '1px solid var(--border)', background: 'var(--bg-hover)', display: 'flex', gap: '12px' }}>
                 <button onClick={() => handleDelete(selectedLog.id)} className="btn-secondary" style={{ color: '#EF4444', flex: 1, justifyContent: 'center' }}>Delete Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

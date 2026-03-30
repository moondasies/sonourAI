import { Edit2, Trash2, Clock, Calendar } from 'lucide-react';
import type { Doctor } from '../../types';

interface DoctorCardProps {
  doctor: Doctor;
  onEdit: (doctor: Doctor) => void;
  onDelete: (doctor: Doctor) => void;
}

const DEPT_COLORS: Record<string, string> = {
  'Cardiology': '#EF4444',
  'Neurology': '#8B5CF6',
  'Gastroenterology': '#F59E0B',
  'Orthopedic': '#10B981',
  'General Physician': '#3B82F6',
};

export default function DoctorCard({ doctor, onEdit, onDelete }: DoctorCardProps) {
  const color = DEPT_COLORS[doctor.department] || '#3B82F6';

  return (
    <div className="card card-hover" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Avatar */}
          <div style={{
            width: '44px', height: '44px', borderRadius: '12px',
            background: `${color}20`, border: `1px solid ${color}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '20px', flexShrink: 0,
          }}>
            👨‍⚕️
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px', color: '#F9FAFB' }}>
              Dr. {doctor.name}
            </div>
            <span
              className="badge"
              style={{
                marginTop: '4px',
                background: `${color}15`,
                color,
                border: `1px solid ${color}30`,
              }}
            >
              {doctor.department}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            className="btn-secondary"
            onClick={() => onEdit(doctor)}
            style={{ padding: '6px 10px' }}
            title="Edit doctor"
          >
            <Edit2 size={13} />
          </button>
          <button
            className="btn-danger"
            onClick={() => onDelete(doctor)}
            style={{ padding: '6px 10px' }}
            title="Delete doctor"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Details */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#6B7280' }}>
          <Clock size={12} />
          <span>{doctor.time_range.start} – {doctor.time_range.end}</span>
          <span style={{ opacity: 0.4 }}>·</span>
          <span>{doctor.slot_duration} min slots</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#6B7280' }}>
          <Calendar size={12} />
          <div style={{ display: 'flex', gap: '3px' }}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => {
              const fullDay = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i];
              const active = doctor.working_days.includes(fullDay);
              return (
                <span key={d} style={{
                  fontSize: '10px', fontWeight: 600,
                  color: active ? color : '#374151',
                  opacity: active ? 1 : 0.4,
                }}>
                  {d}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div style={{
          width: '6px', height: '6px', borderRadius: '50%',
          background: doctor.is_active ? '#10B981' : '#4B5563',
        }} />
        <span style={{ fontSize: '12px', color: doctor.is_active ? '#34D399' : '#6B7280' }}>
          {doctor.is_active ? 'Active' : 'Inactive'}
        </span>
      </div>
    </div>
  );
}

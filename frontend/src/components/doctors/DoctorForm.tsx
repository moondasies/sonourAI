import { useState } from 'react';
import { doctorsAPI } from '../../api/client';
import type { Doctor } from '../../types';

const DEPARTMENTS = ['General Physician', 'Cardiology', 'Gastroenterology', 'Neurology', 'Orthopedic'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface DoctorFormProps {
  doctor?: Doctor;
  onSuccess: (doctor: Doctor) => void;
  onCancel: () => void;
}

export default function DoctorForm({ doctor, onSuccess, onCancel }: DoctorFormProps) {
  const isEdit = !!doctor;
  const [form, setForm] = useState({
    name: doctor?.name || '',
    department: doctor?.department || 'General Physician',
    working_days: doctor?.working_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    time_range: { start: doctor?.time_range?.start || '09:00', end: doctor?.time_range?.end || '17:00' },
    slot_duration: doctor?.slot_duration || 30,
    is_active: doctor?.is_active ?? true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleDay = (day: string) => {
    setForm((f) => ({
      ...f,
      working_days: f.working_days.includes(day)
        ? f.working_days.filter((d) => d !== day)
        : [...f.working_days, day],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Doctor name is required'); return; }
    if (form.working_days.length === 0) { setError('Select at least one working day'); return; }
    setLoading(true);
    setError('');
    try {
      const res = isEdit
        ? await doctorsAPI.update(doctor!.id, form)
        : await doctorsAPI.create(form);
      onSuccess(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save doctor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Name */}
      <div>
        <label className="label">Doctor Name *</label>
        <input
          className="input"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Dr. John Smith"
          id="doctor-name-input"
        />
      </div>

      {/* Department */}
      <div>
        <label className="label">Department *</label>
        <select
          className="input"
          value={form.department}
          onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
          style={{ cursor: 'pointer' }}
          id="doctor-dept-select"
        >
          {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Working Days */}
      <div>
        <label className="label">Working Days</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
          {DAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              style={{
                padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 500,
                cursor: 'pointer', transition: 'all 0.15s',
                background: form.working_days.includes(day) ? 'rgba(59,130,246,0.2)' : 'var(--bg-primary)',
                border: `1px solid ${form.working_days.includes(day) ? 'rgba(59,130,246,0.5)' : 'var(--border-light)'}`,
                color: form.working_days.includes(day) ? '#60A5FA' : 'var(--text-secondary)',
              }}
            >
              {day.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Time Range */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div>
          <label className="label">Start Time</label>
          <input
            type="time"
            className="input"
            value={form.time_range.start}
            onChange={(e) => setForm((f) => ({ ...f, time_range: { ...f.time_range, start: e.target.value } }))}
          />
        </div>
        <div>
          <label className="label">End Time</label>
          <input
            type="time"
            className="input"
            value={form.time_range.end}
            onChange={(e) => setForm((f) => ({ ...f, time_range: { ...f.time_range, end: e.target.value } }))}
          />
        </div>
      </div>

      {/* Slot Duration */}
      <div>
        <label className="label">Slot Duration</label>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[15, 30, 60].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setForm((f) => ({ ...f, slot_duration: d }))}
              style={{
                padding: '8px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
                cursor: 'pointer', flex: 1, transition: 'all 0.15s',
                background: form.slot_duration === d ? 'var(--primary)' : 'var(--bg-primary)',
                border: `1px solid ${form.slot_duration === d ? 'var(--primary)' : 'var(--border-light)'}`,
                color: form.slot_duration === d ? 'white' : 'var(--text-secondary)',
              }}
            >
              {d} min
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div style={{ fontSize: '13px', color: '#F87171', padding: '10px', background: 'rgba(239,68,68,0.1)', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '4px' }}>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading} id="doctor-save-btn">
          {loading ? 'Saving...' : isEdit ? 'Update Doctor' : 'Add Doctor'}
        </button>
      </div>
    </form>
  );
}

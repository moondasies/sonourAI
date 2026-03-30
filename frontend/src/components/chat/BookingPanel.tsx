import { useState } from 'react';
import { CheckCircle, Calendar, User, Phone, Clock, Stethoscope } from 'lucide-react';
import { chatAPI } from '../../api/client';
import { useChatStore } from '../../store/chatStore';
import type { Slot, Message } from '../../types';

export default function BookingPanel() {
  const store = useChatStore();
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const handleSlotSelect = (slot: Slot, doctorId: string) => {
    store.setSelectedSlot(slot, doctorId);
    setBookingError('');
  };

  const handleBook = async () => {
    if (!store.selectedSlot || !store.conversationId) return;
    if (!store.patientName.trim()) {
      setBookingError('Please enter patient name');
      return;
    }
    setBooking(true);
    setBookingError('');
    try {
      const res = await chatAPI.book({
        conversation_id: store.conversationId,
        doctor_id: store.selectedSlot.doctor_id,
        date: store.selectedSlot.date,
        time_slot: store.selectedSlot.time_slot,
        patient_name: store.patientName,
        patient_phone: store.patientPhone,
        department: store.selectedSlot.department,
        symptoms: store.symptoms,
      });

      store.setBookingConfirmed(true);
      const confirmMsg: Message = {
        role: 'assistant',
        content: res.data.message,
        timestamp: new Date().toISOString(),
      };
      store.addMessage(confirmMsg);
    } catch (err: any) {
      setBookingError(err.response?.data?.detail || 'Booking failed. Please try another slot.');
    } finally {
      setBooking(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const hasPanel = store.bookingPanel && store.bookingPanel.doctors.length > 0;

  return (
    <div style={{
      width: '320px', minWidth: '320px',
      background: 'var(--bg-secondary)',
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 18px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-card)',
      }}>
        <div style={{ fontWeight: 700, fontSize: '13px', color: '#F9FAFB', marginBottom: '2px' }}>
          Booking Panel
        </div>
        <div style={{ fontSize: '11px', color: '#374151' }}>
          {store.bookingConfirmed ? 'Appointment Confirmed' : hasPanel ? 'Select a slot to book' : 'Awaiting triage...'}
        </div>
      </div>

      {/* Confirmed state */}
      {store.bookingConfirmed && store.selectedSlot && (
        <div className="animate-fade-in-up" style={{ padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '12px', padding: '20px', textAlign: 'center',
          }}>
            <CheckCircle size={40} color="#10B981" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontWeight: 700, color: '#34D399', marginBottom: '4px' }}>Confirmed!</div>
            <div style={{ fontSize: '13px', color: '#9CA3AF' }}>Appointment booked successfully</div>
          </div>
          <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <InfoRow icon={<User size={13} />} label="Patient" value={store.patientName} />
            <InfoRow icon={<Stethoscope size={13} />} label="Doctor" value={store.selectedSlot.doctor_name} />
            <InfoRow icon={<Calendar size={13} />} label="Date" value={formatDate(store.selectedSlot.date)} />
            <InfoRow icon={<Clock size={13} />} label="Time" value={store.selectedSlot.time_slot} />
          </div>
        </div>
      )}

      {/* Triage info */}
      {!store.bookingConfirmed && (
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Department */}
          {store.possibleDepartments.length > 0 && (
            <div className="card" style={{ padding: '12px' }}>
              <div className="label">Suggested Department</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                {store.possibleDepartments.map((d, i) => (
                  <span key={i} className={`badge ${i === 0 ? 'badge-blue' : 'badge-gray'}`}>{d}</span>
                ))}
              </div>
            </div>
          )}

          {/* Doctors + Slots */}
          {hasPanel && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {store.bookingPanel!.doctors.map((doctor) => (
                <div key={doctor.id} className="card" style={{ padding: '12px' }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Dr. {doctor.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#374151', marginBottom: '10px' }}>
                    {doctor.department}
                  </div>
                  {doctor.slots.length === 0 ? (
                    <div style={{ fontSize: '12px', color: '#4B5563' }}>No slots available this week</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {/* Group by date */}
                      {Object.entries(
                        doctor.slots.reduce((acc, slot) => {
                          (acc[slot.date] = acc[slot.date] || []).push(slot);
                          return acc;
                        }, {} as Record<string, typeof doctor.slots>)
                      ).slice(0, 3).map(([date, slots]) => (
                        <div key={date}>
                          <div style={{ fontSize: '11px', color: '#6B7280', marginBottom: '4px' }}>
                            {formatDate(date)}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {slots.map((slot, i) => (
                              <button
                                key={i}
                                className={`slot-btn ${store.selectedSlot?.date === slot.date && store.selectedSlot?.time_slot === slot.time_slot && store.selectedDoctorId === doctor.id ? 'selected' : ''}`}
                                onClick={() => handleSlotSelect(slot, doctor.id)}
                              >
                                {slot.time_slot}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Patient details + Confirm */}
          {store.selectedSlot && !store.bookingConfirmed && (
            <div className="animate-fade-in-up card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontWeight: 600, fontSize: '13px', color: '#F9FAFB' }}>Patient Details</div>

              <div>
                <label className="label">Name *</label>
                <input
                  className="input"
                  placeholder="Patient full name"
                  value={store.patientName}
                  onChange={(e) => store.setPatientName(e.target.value)}
                  id="patient-name-input"
                />
              </div>
              <div>
                <label className="label">Phone</label>
                <input
                  className="input"
                  placeholder="+91 98765 43210"
                  value={store.patientPhone}
                  onChange={(e) => store.setPatientPhone(e.target.value)}
                  id="patient-phone-input"
                />
              </div>

              {/* Selected slot preview */}
              <div style={{
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                borderRadius: '8px', padding: '10px',
                fontSize: '12px', color: '#60A5FA',
              }}>
                📅 {formatDate(store.selectedSlot.date)} at {store.selectedSlot.time_slot}
                <br />
                🩺 {store.selectedSlot.doctor_name}
              </div>

              {bookingError && (
                <div style={{ fontSize: '12px', color: '#F87171' }}>{bookingError}</div>
              )}

              <button
                className="btn-primary"
                onClick={handleBook}
                disabled={booking || !store.patientName.trim()}
                style={{ width: '100%', justifyContent: 'center' }}
                id="confirm-booking-btn"
              >
                {booking ? 'Booking...' : '✓ Confirm Appointment'}
              </button>
            </div>
          )}

          {!hasPanel && store.symptoms.length === 0 && (
            <div style={{
              textAlign: 'center', padding: '40px 20px',
              color: '#374151', fontSize: '13px',
            }}>
              <div style={{ fontSize: '36px', marginBottom: '12px' }}>💬</div>
              <div style={{ fontWeight: 500, color: '#4B5563', marginBottom: '4px' }}>
                Start a conversation
              </div>
              <div style={{ fontSize: '12px' }}>
                Describe your symptoms and I'll find the right doctor for you.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ color: '#4B5563' }}>{icon}</span>
      <span style={{ fontSize: '12px', color: '#6B7280', minWidth: '56px' }}>{label}</span>
      <span style={{ fontSize: '13px', color: '#F9FAFB', fontWeight: 500 }}>{value}</span>
    </div>
  );
}

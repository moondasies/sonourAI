import { useState } from 'react';
import { CheckCircle, ChevronRight, ChevronLeft } from 'lucide-react';
import { hospitalAPI, doctorsAPI } from '../../api/client';
import { useAppStore } from '../../store/appStore';
import DoctorForm from '../doctors/DoctorForm';
import type { Doctor } from '../../types';

const STEPS = [
  { title: 'Hospital Info', icon: '🏥' },
  { title: 'Departments', icon: '🏬' },
  { title: 'Add Doctors', icon: '👨‍⚕️' },
  { title: 'Slot Config', icon: '⏱️' },
  { title: 'Knowledge Base', icon: '📚' },
  { title: 'System Prompt', icon: '🤖' },
  { title: 'Test & Finish', icon: '🚀' },
];

const ALL_DEPARTMENTS = ['General Physician', 'Cardiology', 'Gastroenterology', 'Neurology', 'Orthopedic'];

export default function SetupWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const { setHospital } = useAppStore();
  const [saving, setSaving] = useState(false);

  // Step data
  const [hospitalInfo, setHospitalInfo] = useState({ name: '', type: 'Multi-specialty', address: '', phone: '' });
  const [departments, setDepartments] = useState<string[]>(ALL_DEPARTMENTS);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [slotDuration, setSlotDuration] = useState(30);
  const [kbText, setKbText] = useState('');
  const [kbTitle, setKbTitle] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [loadingPrompt, setLoadingPrompt] = useState(false);

  const toggleDept = (d: string) => {
    if (d === 'General Physician') return; // always enabled
    setDepartments((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]);
  };

  const loadDefaultPrompt = async () => {
    if (systemPrompt) return;
    setLoadingPrompt(true);
    const res = await hospitalAPI.defaultPrompt();
    setSystemPrompt(res.data.prompt);
    setLoadingPrompt(false);
  };

  const handleNext = async () => {
    if (step === 0) {
      if (!hospitalInfo.name.trim()) return;
      setSaving(true);
      await hospitalAPI.update({ ...hospitalInfo, setup_step: 1 });
      setSaving(false);
    }
    if (step === 1) {
      setSaving(true);
      await hospitalAPI.update({ departments, setup_step: 2 });
      setSaving(false);
    }
    if (step === 3) {
      setSaving(true);
      await hospitalAPI.update({ slot_duration: slotDuration, setup_step: 4 });
      setSaving(false);
    }
    if (step === 5) {
      setSaving(true);
      await hospitalAPI.update({ system_prompt: systemPrompt, setup_step: 6 });
      setSaving(false);
    }
    if (step === 6) {
      // Finish
      setSaving(true);
      const res = await hospitalAPI.update({ setup_complete: true });
      setHospital(res.data);
      setSaving(false);
      onComplete();
      return;
    }
    if (step === 5) { loadDefaultPrompt(); }
    setStep((s) => s + 1);
  };

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto' }}>
      {/* Progress */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '32px', gap: '4px' }}>
        {STEPS.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 0 }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: i < step ? '14px' : '13px',
              background: i < step ? '#10B981' : i === step ? 'var(--primary)' : 'var(--bg-card)',
              border: `2px solid ${i < step ? '#10B981' : i === step ? 'var(--primary)' : 'var(--border-light)'}`,
              color: i <= step ? 'white' : '#4B5563',
              fontWeight: 700,
              transition: 'all 0.3s',
            }}>
              {i < step ? <CheckCircle size={16} /> : String(i + 1)}
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: '2px', margin: '0 4px',
                background: i < step ? '#10B981' : 'var(--border)',
                transition: 'background 0.3s',
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Step title */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ fontSize: '22px', marginBottom: '4px' }}>
          {STEPS[step].icon} {STEPS[step].title}
        </div>
        <div style={{ fontSize: '13px', color: '#4B5563' }}>Step {step + 1} of {STEPS.length}</div>
      </div>

      {/* Step content */}
      <div className="card animate-fade-in" style={{ padding: '28px', marginBottom: '20px' }}>
        {/* Step 1: Hospital Info */}
        {step === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label className="label">Hospital Name *</label>
              <input className="input" value={hospitalInfo.name} onChange={(e) => setHospitalInfo((h) => ({ ...h, name: e.target.value }))} placeholder="City Medical Center" id="wizard-hospital-name" />
            </div>
            <div>
              <label className="label">Type</label>
              <select className="input" value={hospitalInfo.type} onChange={(e) => setHospitalInfo((h) => ({ ...h, type: e.target.value }))} style={{ cursor: 'pointer' }}>
                <option>Multi-specialty</option><option>Single-specialty</option><option>Clinic</option><option>Diagnostic Center</option>
              </select>
            </div>
            <div>
              <label className="label">Address</label>
              <input className="input" value={hospitalInfo.address} onChange={(e) => setHospitalInfo((h) => ({ ...h, address: e.target.value }))} placeholder="123 Medical Street, City" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={hospitalInfo.phone} onChange={(e) => setHospitalInfo((h) => ({ ...h, phone: e.target.value }))} placeholder="+91 98765 43210" />
            </div>
          </div>
        )}

        {/* Step 2: Departments */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>General Physician is always enabled as the fallback department.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {ALL_DEPARTMENTS.map((d) => (
                <div key={d} className="card" onClick={() => toggleDept(d)} style={{
                  padding: '14px 16px', cursor: d === 'General Physician' ? 'default' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  borderColor: departments.includes(d) ? 'rgba(59,130,246,0.4)' : 'var(--border)',
                  background: departments.includes(d) ? 'rgba(59,130,246,0.06)' : 'var(--bg-card)',
                  transition: 'all 0.15s',
                }}>
                  <span style={{ fontWeight: 500, fontSize: '14px' }}>{d}</span>
                  <div style={{
                    width: '18px', height: '18px', borderRadius: '4px',
                    background: departments.includes(d) ? 'var(--primary)' : 'var(--bg-primary)',
                    border: `2px solid ${departments.includes(d) ? 'var(--primary)' : 'var(--border-light)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {departments.includes(d) && <CheckCircle size={12} color="white" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Doctors */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {!showDoctorForm ? (
              <>
                {doctors.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: '#4B5563' }}>
                    <div style={{ fontSize: '36px', marginBottom: '8px' }}>👨‍⚕️</div>
                    <div>No doctors added yet. You can add doctors now or later from the Doctors page.</div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {doctors.map((d) => (
                      <div key={d.id} className="card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>Dr. {d.name}</div>
                          <div style={{ fontSize: '12px', color: '#4B5563' }}>{d.department}</div>
                        </div>
                        <span className="badge badge-green">Added</span>
                      </div>
                    ))}
                  </div>
                )}
                <button className="btn-primary" onClick={() => setShowDoctorForm(true)} style={{ alignSelf: 'flex-start' }}>
                  + Add Doctor
                </button>
              </>
            ) : (
              <DoctorForm
                onSuccess={(doc) => { setDoctors((prev) => [...prev, doc]); setShowDoctorForm(false); }}
                onCancel={() => setShowDoctorForm(false)}
              />
            )}
          </div>
        )}

        {/* Step 4: Slot Config */}
        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>
              Choose the default appointment slot duration. Doctors can have individual overrides.
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              {[15, 30, 60].map((d) => (
                <button key={d} type="button" onClick={() => setSlotDuration(d)} style={{
                  padding: '20px', borderRadius: '12px', flex: 1, cursor: 'pointer',
                  background: slotDuration === d ? 'rgba(59,130,246,0.15)' : 'var(--bg-primary)',
                  border: `2px solid ${slotDuration === d ? 'var(--primary)' : 'var(--border-light)'}`,
                  color: slotDuration === d ? '#60A5FA' : 'var(--text-secondary)',
                  transition: 'all 0.15s', textAlign: 'center',
                }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, marginBottom: '4px' }}>{d}</div>
                  <div style={{ fontSize: '12px' }}>minutes</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 5: KB */}
        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>
              Optionally add one FAQ or policy entry. You can add more later from the Knowledge Base page.
            </div>
            <div>
              <label className="label">Entry Title</label>
              <input className="input" value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} placeholder="e.g. Appointment Policy" />
            </div>
            <div>
              <label className="label">Content</label>
              <textarea className="input" value={kbText} onChange={(e) => setKbText(e.target.value)} rows={5} placeholder="Write your hospital information..." />
            </div>
            {kbTitle && kbText && (
              <button className="btn-primary" style={{ alignSelf: 'flex-start' }} onClick={async () => {
                const { kbAPI } = await import('../../api/client');
                await kbAPI.create({ title: kbTitle, content: kbText, type: 'text', active: true });
                setKbTitle(''); setKbText('');
              }}>
                + Add Entry
              </button>
            )}
          </div>
        )}

        {/* Step 6: Prompt */}
        {step === 5 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '13px', color: '#6B7280' }}>
              This controls how the AI assistant behaves. The default prompt is production-ready.
            </div>
            <textarea
              className="input"
              value={loadingPrompt ? 'Loading default prompt...' : systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={14}
              onFocus={loadDefaultPrompt}
              placeholder="Click to load the default system prompt..."
              style={{ fontFamily: 'monospace', fontSize: '12px', lineHeight: 1.6 }}
            />
          </div>
        )}

        {/* Step 7: Test */}
        {step === 6 && (
          <div style={{ textAlign: 'center', padding: '20px 0', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
            <div style={{ fontSize: '48px' }}>🚀</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '18px', color: '#F9FAFB', marginBottom: '8px' }}>You're all set!</div>
              <div style={{ fontSize: '13px', color: '#6B7280', maxWidth: '400px', lineHeight: 1.6 }}>
                Your hospital is configured. Click "Finish & Go Live" to complete the setup, then head to the <strong style={{ color: '#60A5FA' }}>Call Simulator</strong> to test the AI triage.
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', maxWidth: '300px', width: '100%' }}>
              {[
                { emoji: '👨‍⚕️', label: 'Doctors', value: doctors.length },
                { emoji: '🏬', label: 'Departments', value: departments.length },
              ].map((s) => (
                <div key={s.label} className="card" style={{ padding: '14px', textAlign: 'center' }}>
                  <div style={{ fontSize: '20px', marginBottom: '4px' }}>{s.emoji}</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#60A5FA' }}>{s.value}</div>
                  <div style={{ fontSize: '11px', color: '#4B5563' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button
          className="btn-secondary"
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
          style={{ visibility: step === 0 ? 'hidden' : 'visible' }}
        >
          <ChevronLeft size={15} /> Previous
        </button>
        <button
          className="btn-primary"
          onClick={handleNext}
          disabled={saving || (step === 0 && !hospitalInfo.name.trim())}
          id="wizard-next-btn"
        >
          {saving ? 'Saving...' : step === 6 ? '🚀 Finish & Go Live' : 'Next'} {step < 6 && <ChevronRight size={15} />}
        </button>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Save, Eye, EyeOff, RefreshCw, ShieldCheck } from 'lucide-react';
import { hospitalAPI } from '../api/client';
import type { HospitalConfig } from '../types';
import TopBar from '../components/layout/TopBar';
import { useAppStore } from '../store/appStore';
import SetupWizard from '../components/setup/SetupWizard';

export default function Settings() {
  const { setHospital } = useAppStore();
  const [config, setConfig] = useState<Partial<HospitalConfig>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [activeTab, setActiveTab] = useState<'hospital' | 'ai' | 'prompt' | 'voice'>('hospital');

  useEffect(() => {
    hospitalAPI.get().then((r) => {
      setConfig(r.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await hospitalAPI.update(config);
      setConfig(res.data);
      setHospital(res.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {}
    setSaving(false);
  };

  const loadDefaultPrompt = async () => {
    const res = await hospitalAPI.defaultPrompt();
    setConfig((c) => ({ ...c, system_prompt: res.data.prompt }));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <TopBar title="Settings" />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#374151' }}>
          Loading settings...
        </div>
      </div>
    );
  }

  if (showWizard) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <TopBar
          title="Setup Wizard"
          subtitle="Configure your hospital step by step"
          actions={
            <button className="btn-secondary" onClick={() => setShowWizard(false)}>
              ← Back to Settings
            </button>
          }
        />
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          <SetupWizard onComplete={() => setShowWizard(false)} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <TopBar
        title="Settings"
        subtitle="Hospital configuration and AI settings"
        actions={
          <button className="btn-primary" onClick={handleSave} disabled={saving} id="save-settings-btn">
            <Save size={14} />
            {saved ? '✓ Saved!' : saving ? 'Saving...' : 'Save Changes'}
          </button>
        }
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        {/* Sidebar tabs */}
        <div style={{
          width: '180px', flexShrink: 0,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: '12px', padding: '8px',
          display: 'flex', flexDirection: 'column', gap: '2px',
        }}>
          {[
            { key: 'hospital', label: '🏥 Hospital', id: 'settings-tab-hospital' },
            { key: 'ai', label: '🤖 AI Config', id: 'settings-tab-ai' },
            { key: 'voice', label: '🎙️ Voice & Lang', id: 'settings-tab-voice' },
            { key: 'prompt', label: '📝 Prompt', id: 'settings-tab-prompt' },
          ].map(({ key, label, id }) => (
            <button
              key={key}
              id={id}
              onClick={() => setActiveTab(key as any)}
              style={{
                padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
                cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
                background: activeTab === key ? 'rgba(59,130,246,0.15)' : 'transparent',
                border: `1px solid ${activeTab === key ? 'rgba(59,130,246,0.3)' : 'transparent'}`,
                color: activeTab === key ? '#60A5FA' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}

          <div style={{ height: '1px', background: 'var(--border)', margin: '8px 0' }} />

          <button
            onClick={() => setShowWizard(true)}
            style={{
              padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
              cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
              background: 'transparent', border: '1px solid transparent',
              color: 'var(--text-muted)',
            }}
            id="setup-wizard-btn"
          >
            🧙 Setup Wizard
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {activeTab === 'hospital' && (
            <>
              <SectionCard title="Hospital Information">
                <FormField label="Hospital Name" id="hospital-name">
                  <input className="input" value={config.name || ''} onChange={(e) => setConfig((c) => ({ ...c, name: e.target.value }))} placeholder="City Medical Center" />
                </FormField>
                <FormField label="Hospital Type" id="hospital-type">
                  <select className="input" value={config.type || ''} onChange={(e) => setConfig((c) => ({ ...c, type: e.target.value }))} style={{ cursor: 'pointer' }}>
                    <option>Multi-specialty</option><option>Single-specialty</option><option>Clinic</option><option>Diagnostic Center</option>
                  </select>
                </FormField>
                <FormField label="Address">
                  <input className="input" value={config.address || ''} onChange={(e) => setConfig((c) => ({ ...c, address: e.target.value }))} placeholder="123 Medical St, City" />
                </FormField>
                <FormField label="Consultation Hotline">
                  <input className="input" value={config.phone || ''} onChange={(e) => setConfig((c) => ({ ...c, phone: e.target.value }))} placeholder="+1-800-123-4567" />
                </FormField>
                <FormField label="Emergency Hotline">
                  <input className="input" value={config.emergency_number || ''} onChange={(e) => setConfig((c) => ({ ...c, emergency_number: e.target.value }))} placeholder="+1-800-999-9999" />
                </FormField>
              </SectionCard>

              <SectionCard title="Slot Configuration">
                <FormField label="Default Slot Duration">
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {[15, 30, 60].map((d) => (
                      <button key={d} type="button" onClick={() => setConfig((c) => ({ ...c, slot_duration: d }))}
                        style={{
                          padding: '8px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
                          cursor: 'pointer', flex: 1,
                          background: config.slot_duration === d ? 'var(--primary)' : 'var(--bg-primary)',
                          border: `1px solid ${config.slot_duration === d ? 'var(--primary)' : 'var(--border-light)'}`,
                          color: config.slot_duration === d ? 'white' : 'var(--text-secondary)',
                        }}>
                        {d} min
                      </button>
                    ))}
                  </div>
                </FormField>
              </SectionCard>
            </>
          )}

          {activeTab === 'ai' && (
            <SectionCard title="AI Configuration">
              <div style={{ 
                padding: '12px 16px', borderRadius: '10px', 
                background: 'rgba(59, 130, 246, 0.1)', 
                border: '1px solid rgba(59, 130, 246, 0.2)',
                marginBottom: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#60A5FA', fontWeight: 700, fontSize: '12px', marginBottom: '4px' }}>
                  <ShieldCheck size={14} /> INTELLIGENCE MODE
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  <strong>Standard Simulation</strong>: Active by default. Uses high-fidelity heuristics for test calls. <br/>
                  <strong>Advanced Clinical Reasoning</strong>: Active when a valid API key is provided. Uses LLMs for deep medical triage.
                </p>
              </div>

              <FormField label="AI Provider">
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['groq', 'openai'].map((p) => (
                    <button key={p} type="button" onClick={() => setConfig((c) => ({ ...c, ai_provider: p as 'groq' | 'openai', ai_model: p === 'groq' ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini' }))}
                      style={{
                        padding: '8px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 500,
                        cursor: 'pointer', flex: 1, textTransform: 'capitalize',
                        background: config.ai_provider === p ? 'var(--primary)' : 'var(--bg-primary)',
                        border: `1px solid ${config.ai_provider === p ? 'var(--primary)' : 'var(--border-light)'}`,
                        color: config.ai_provider === p ? 'white' : 'var(--text-secondary)',
                      }}>
                      {p === 'groq' ? '⚡ Groq' : '🤖 OpenAI'}
                    </button>
                  ))}
                </div>
              </FormField>

              <FormField label="Model">
                <input className="input" value={config.ai_model || ''} onChange={(e) => setConfig((c) => ({ ...c, ai_model: e.target.value }))} placeholder="llama-3.3-70b-versatile" />
              </FormField>

              <FormField label="API Key">
                <div style={{ position: 'relative' }}>
                  <input
                    className="input"
                    type={showApiKey ? 'text' : 'password'}
                    value={config.ai_api_key || ''}
                    onChange={(e) => setConfig((c) => ({ ...c, ai_api_key: e.target.value }))}
                    placeholder="Enter your API key"
                    style={{ paddingRight: '44px' }}
                    id="api-key-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((v) => !v)}
                    style={{
                      position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', color: '#4B5563', cursor: 'pointer',
                    }}
                  >
                    {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </FormField>

              <FormField label="Confidence Threshold">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input
                    type="range" min="0.3" max="0.9" step="0.05"
                    value={config.confidence_threshold || 0.7}
                    onChange={(e) => setConfig((c) => ({ ...c, confidence_threshold: Number(e.target.value) }))}
                    style={{ flex: 1, accentColor: 'var(--primary)' }}
                  />
                  <span style={{ fontSize: '14px', fontWeight: 600, color: '#60A5FA', minWidth: '36px', textAlign: 'right' }}>
                    {((config.confidence_threshold || 0.7) * 100).toFixed(0)}%
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: '#374151', marginTop: '4px' }}>
                  When AI confidence is below this, it will ask follow-up questions.
                </div>
              </FormField>
            </SectionCard>
          )}

          {activeTab === 'voice' && (
             <SectionCard title="ElevenLabs Voice Pipeline">
                <div style={{ marginBottom: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <div>
                            <h4 style={{ fontSize: '14px', fontWeight: 700 }}>Enable Voice Synthesis</h4>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Use ElevenLabs for high-fidelity clinical voice interactions.</p>
                        </div>
                        <label className="switch">
                            <input 
                                type="checkbox" 
                                checked={config.elevenlabs_active} 
                                onChange={(e) => setConfig(c => ({ ...c, elevenlabs_active: e.target.checked }))} 
                            />
                            <span className="slider round"></span>
                        </label>
                    </div>

                    <FormField label="ElevenLabs API Key">
                        <div style={{ position: 'relative' }}>
                            <input
                                className="input"
                                type={showApiKey ? 'text' : 'password'}
                                value={config.elevenlabs_api_key || ''}
                                onChange={(e) => setConfig((c) => ({ ...c, elevenlabs_api_key: e.target.value }))}
                                placeholder="Enter ElevenLabs API Key"
                                style={{ paddingRight: '44px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowApiKey((v) => !v)}
                                style={{
                                    position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                    background: 'none', border: 'none', color: '#4B5563', cursor: 'pointer',
                                }}
                            >
                                {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                        </div>
                    </FormField>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <FormField label="English Voice ID">
                        <input className="input" value={config.voice_settings?.en || ''} onChange={(e) => setConfig(c => ({ ...c, voice_settings: { ...c.voice_settings, en: e.target.value } }))} placeholder="iheWwe..."/>
                    </FormField>
                    <FormField label="Hindi Voice ID">
                        <input className="input" value={config.voice_settings?.hi || ''} onChange={(e) => setConfig(c => ({ ...c, voice_settings: { ...c.voice_settings, hi: e.target.value } }))} placeholder="iheWwe..."/>
                    </FormField>
                    <FormField label="Tamil Voice ID">
                        <input className="input" value={config.voice_settings?.ta || ''} onChange={(e) => setConfig(c => ({ ...c, voice_settings: { ...c.voice_settings, ta: e.target.value } }))} placeholder="iheWwe..."/>
                    </FormField>
                    <FormField label="Bengali Voice ID">
                        <input className="input" value={config.voice_settings?.bn || ''} onChange={(e) => setConfig(c => ({ ...c, voice_settings: { ...c.voice_settings, bn: e.target.value } }))} placeholder="iheWwe..."/>
                    </FormField>
                </div>
                <div style={{ marginTop: '16px', fontSize: '11px', color: 'var(--text-muted)', background: 'var(--bg-hover)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <strong>Tip:</strong> Ensure you are using ElevenLabs Multilingual v2 model for Hindi, Tamil, and Bengali to work correctly.
                </div>
             </SectionCard>
          )}

          {activeTab === 'prompt' && (
            <SectionCard title="System Prompt" actions={
              <button className="btn-secondary" onClick={loadDefaultPrompt} style={{ fontSize: '12px', padding: '6px 12px' }}>
                <RefreshCw size={12} /> Reset to Default
              </button>
            }>
              <div style={{ fontSize: '13px', color: '#6B7280', marginBottom: '12px', lineHeight: 1.5 }}>
                This prompt controls how the AI interacts with patients. Use <code style={{ background: '#1a2235', padding: '2px 6px', borderRadius: '4px' }}>{'{hospital_name}'}</code> and <code style={{ background: '#1a2235', padding: '2px 6px', borderRadius: '4px' }}>{'{departments}'}</code> as dynamic placeholders.
              </div>
              <textarea
                className="input"
                value={config.system_prompt || ''}
                onChange={(e) => setConfig((c) => ({ ...c, system_prompt: e.target.value }))}
                rows={20}
                style={{ fontFamily: 'monospace', fontSize: '12px', lineHeight: 1.6, resize: 'vertical' }}
                id="system-prompt-textarea"
              />
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '0' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ fontWeight: 700, fontSize: '14px', color: '#F9FAFB' }}>{title}</div>
        {actions}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>{children}</div>
    </div>
  );
}

function FormField({ label, children, id }: { label: string; children: React.ReactNode; id?: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

import React from 'react';

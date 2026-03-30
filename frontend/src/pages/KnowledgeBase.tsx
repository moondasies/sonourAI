import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, ShieldCheck, HeartPulse, FileText, Sparkles, PencilLine, Link as LinkIcon, FileUp, ExternalLink } from 'lucide-react';
import { kbAPI } from '../api/client';
import type { KnowledgeBaseEntry } from '../types';
import TopBar from '../components/layout/TopBar';
import Modal from '../components/shared/Modal';

export default function KnowledgeBase() {
  const [entries, setEntries] = useState<KnowledgeBaseEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'prompt' | 'resource'>('prompt');
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState<KnowledgeBaseEntry | null>(null);
  const [form, setForm] = useState({ title: '', content: '', type: 'prompt' as any, url: '', file_path: '', active: true });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeBaseEntry | null>(null);

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const res = await kbAPI.list();
      setEntries(res.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchEntries(); }, []);

  const filtered = entries.filter((e) => activeTab === 'prompt' ? e.type === 'prompt' : e.type !== 'prompt');

  const openAddForm = () => {
    setEditEntry(null);
    setForm({ title: '', content: '', type: activeTab === 'prompt' ? 'prompt' : 'text', url: '', file_path: '', active: true });
    setShowForm(true);
  };

  const openEditForm = (entry: KnowledgeBaseEntry) => {
    setEditEntry(entry);
    setForm({ 
      title: entry.title, 
      content: entry.content || '', 
      type: entry.type, 
      url: entry.url || '', 
      file_path: entry.file_path || '',
      active: entry.active 
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      if (editEntry) {
        const res = await kbAPI.update(editEntry.id, form);
        setEntries((prev) => prev.map((e) => e.id === editEntry.id ? res.data : e));
      } else {
        const res = await kbAPI.create(form);
        setEntries((prev) => [res.data, ...prev]);
      }
      setShowForm(false);
      setEditEntry(null);
    } catch {}
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await kbAPI.delete(deleteTarget.id);
      setEntries((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {}
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-primary)' }}>
      <TopBar
        title="Knowledge Hub"
        subtitle="Configure the AI Assistant's intelligence and organize hospital data"
        actions={
          <button className="btn-primary" onClick={openAddForm}>
            <Plus size={18} /> New Entry
          </button>
        }
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', background: 'var(--bg-hover)', padding: '6px', borderRadius: '16px', width: 'fit-content' }}>
          <button
            onClick={() => setActiveTab('prompt')}
            style={{
              padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 800,
              cursor: 'pointer', transition: 'all 0.2s', border: 'none',
              background: activeTab === 'prompt' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'prompt' ? 'var(--primary)' : 'var(--text-secondary)',
              boxShadow: activeTab === 'prompt' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}
          >
            <Sparkles size={14} /> AI Persona
          </button>
          <button
            onClick={() => setActiveTab('resource')}
            style={{
              padding: '10px 24px', borderRadius: '12px', fontSize: '13px', fontWeight: 800,
              cursor: 'pointer', transition: 'all 0.2s', border: 'none',
              background: activeTab === 'resource' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'resource' ? 'var(--primary)' : 'var(--text-secondary)',
              boxShadow: activeTab === 'resource' ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}
          >
            <FileText size={14} /> Hospital Resources
          </button>
        </div>

        {activeTab === 'prompt' ? (
          <div className="card" style={{ padding: '24px', marginBottom: '32px', border: '1px dashed var(--primary)', background: 'var(--primary-glow)' }}>
             <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <ShieldCheck size={24} color="var(--primary)" />
                <div>
                   <h4 style={{ fontSize: '15px', fontWeight: 700 }}>AI Persona Configuration</h4>
                   <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Define the AI Assistant's tone, triage rules, and emergency escalations. This is critical system intelligence.</p>
                </div>
             </div>
          </div>
        ) : (
          <div className="card" style={{ padding: '24px', marginBottom: '32px', border: '1px dashed var(--text-muted)', background: 'var(--bg-hover)' }}>
             <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <HeartPulse size={24} color="var(--text-muted)" />
                <div>
                   <h4 style={{ fontSize: '15px', fontWeight: 700 }}>Medical Resources & Docs</h4>
                   <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Add PDFs, Clinical URLs, or Documents that the Assistant can reference during patient triage.</p>
                </div>
             </div>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text-muted)' }}>Synchronizing Database...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))', gap: '20px' }}>
            {filtered.map((entry) => (
              <div key={entry.id} className="card card-hover" style={{ padding: '24px', border: entry.type === 'prompt' ? '1px solid var(--primary-light)' : '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {entry.type === 'prompt' && <Sparkles size={14} color="var(--primary)" />}
                    {entry.type === 'url' && <LinkIcon size={14} color="#3B82F6" />}
                    {entry.type === 'file' && <FileUp size={14} color="#10B981" />}
                    {entry.type === 'text' && <FileText size={14} color="gray" />}
                    <h3 style={{ fontSize: '15px', fontWeight: 800 }}>{entry.title}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button className="btn-secondary" onClick={() => openEditForm(entry)} style={{ padding: '6px' }}><PencilLine size={13} /></button>
                    <button className="btn-secondary" onClick={() => setDeleteTarget(entry)} style={{ padding: '6px', color: '#EF4444' }}><Trash2 size={13} /></button>
                  </div>
                </div>
                
                <div style={{ 
                  fontSize: '13px', color: 'var(--text-secondary)', padding: '16px', 
                  borderRadius: '12px', background: 'var(--bg-hover)', minHeight: '80px', maxHeight: '120px', overflowY: 'auto' 
                }}>
                  {entry.content}
                </div>

                {entry.url && (
                  <a href={entry.url} target="_blank" rel="noreferrer" style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
                    <ExternalLink size={12} /> External Reference
                  </a>
                )}

                <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '12px' }}>
                   <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)' }}>{new Date(entry.created_at).toLocaleDateString()}</span>
                   <span className="badge" style={{ fontSize: '10px' }}>{entry.type.toUpperCase()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal 
        isOpen={showForm} 
        onClose={() => setShowForm(false)} 
        title={editEntry ? 'Update Knowledge' : 'Create Knowledge'}
        width="600px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
           <div>
             <label className="label">Entry Title</label>
             <input className="input" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Clinical Guidelines" />
           </div>

           <div>
             <label className="label">Resource Type</label>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                {activeTab === 'prompt' ? (
                   <button onClick={() => setForm(f => ({ ...f, type: 'prompt' }))} className={`btn-${form.type === 'prompt' ? 'primary' : 'secondary'}`} style={{ fontSize: '12px' }}>System Persona</button>
                ) : (
                  <>
                    <button onClick={() => setForm(f => ({ ...f, type: 'text' }))} className={`btn-${form.type === 'text' ? 'primary' : 'secondary'}`} style={{ fontSize: '12px' }}>Document</button>
                    <button onClick={() => setForm(f => ({ ...f, type: 'url' }))} className={`btn-${form.type === 'url' ? 'primary' : 'secondary'}`} style={{ fontSize: '12px' }}>Manual URL</button>
                    <button onClick={() => setForm(f => ({ ...f, type: 'file' }))} className={`btn-${form.type === 'file' ? 'primary' : 'secondary'}`} style={{ fontSize: '12px' }}>PDF File</button>
                  </>
                )}
             </div>
           </div>

           {form.type === 'url' && (
             <div>
               <label className="label">Resource URL</label>
               <input className="input" value={form.url} onChange={(e) => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://..." />
             </div>
           )}

           <div>
             <label className="label">{form.type === 'prompt' ? 'Intelligence Instructions' : 'Content Summary'}</label>
             <textarea className="input" rows={6} value={form.content} onChange={(e) => setForm(f => ({ ...f, content: e.target.value }))} placeholder="..." />
           </div>

           <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
             <button onClick={() => setShowForm(false)} className="btn-secondary">Discard</button>
             <button onClick={handleSave} className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Sync to AI'}</button>
           </div>
        </div>
      </Modal>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Revoke Intelligence" width="400px">
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Confirm removal of <strong>{deleteTarget?.title}</strong> resource?</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button onClick={() => setDeleteTarget(null)} className="btn-secondary">Cancel</button>
            <button onClick={handleDelete} className="btn-primary" style={{ background: '#EF4444' }}>Remove</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

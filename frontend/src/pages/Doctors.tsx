import { useState, useEffect } from 'react';
import { Plus, Search } from 'lucide-react';
import { doctorsAPI } from '../api/client';
import type { Doctor } from '../types';
import TopBar from '../components/layout/TopBar';
import DoctorCard from '../components/doctors/DoctorCard';
import DoctorForm from '../components/doctors/DoctorForm';
import Modal from '../components/shared/Modal';

export default function Doctors() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editDoctor, setEditDoctor] = useState<Doctor | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const DEPARTMENTS = ['All', 'General Physician', 'Cardiology', 'Gastroenterology', 'Neurology', 'Orthopedic'];

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await doctorsAPI.list();
      setDoctors(res.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchDoctors(); }, []);

  const filtered = doctors.filter((d) => {
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.department.toLowerCase().includes(search.toLowerCase());
    const matchDept = !deptFilter || deptFilter === 'All' || d.department === deptFilter;
    return matchSearch && matchDept;
  });

  const handleFormSuccess = (doc: Doctor) => {
    if (editDoctor) {
      setDoctors((prev) => prev.map((d) => d.id === doc.id ? doc : d));
    } else {
      setDoctors((prev) => [doc, ...prev]);
    }
    setShowForm(false);
    setEditDoctor(null);
  };

  const handleEdit = (doc: Doctor) => {
    setEditDoctor(doc);
    setShowForm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await doctorsAPI.delete(deleteConfirm.id);
      setDoctors((prev) => prev.filter((d) => d.id !== deleteConfirm.id));
      setDeleteConfirm(null);
    } catch {}
    setDeleting(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <TopBar
        title="Doctors"
        subtitle={`${doctors.length} doctors registered`}
        actions={
          <button className="btn-primary" onClick={() => { setEditDoctor(null); setShowForm(true); }} id="add-doctor-btn">
            <Plus size={15} /> Add Doctor
          </button>
        }
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '200px' }}>
            <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#4B5563' }} />
            <input
              className="input"
              placeholder="Search doctors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '34px' }}
              id="doctor-search"
            />
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {DEPARTMENTS.map((d) => (
              <button
                key={d}
                onClick={() => setDeptFilter(d === 'All' ? '' : d)}
                style={{
                  padding: '8px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 500,
                  cursor: 'pointer', transition: 'all 0.15s',
                  background: (deptFilter === d || (d === 'All' && !deptFilter)) ? 'var(--primary)' : 'var(--bg-card)',
                  border: `1px solid ${(deptFilter === d || (d === 'All' && !deptFilter)) ? 'var(--primary)' : 'var(--border-light)'}`,
                  color: (deptFilter === d || (d === 'All' && !deptFilter)) ? 'white' : 'var(--text-secondary)',
                }}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#374151' }}>Loading doctors...</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>👨‍⚕️</div>
            <div style={{ fontWeight: 600, color: '#4B5563', marginBottom: '4px' }}>No doctors found</div>
            <div style={{ fontSize: '13px', color: '#374151', marginBottom: '16px' }}>
              {search || deptFilter ? 'Try adjusting your filters.' : 'Add your first doctor to get started.'}
            </div>
            {!search && !deptFilter && (
              <button className="btn-primary" onClick={() => setShowForm(true)}>
                <Plus size={14} /> Add First Doctor
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {filtered.map((doc) => (
              <DoctorCard
                key={doc.id}
                doctor={doc}
                onEdit={handleEdit}
                onDelete={setDeleteConfirm}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditDoctor(null); }}
        title={editDoctor ? `Edit Dr. ${editDoctor.name}` : 'Add New Doctor'}
      >
        <DoctorForm
          doctor={editDoctor || undefined}
          onSuccess={handleFormSuccess}
          onCancel={() => { setShowForm(false); setEditDoctor(null); }}
        />
      </Modal>

      {/* Delete confirm */}
      <Modal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title="Delete Doctor"
        width="420px"
      >
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>⚠️</div>
          <div style={{ fontWeight: 600, fontSize: '15px', color: '#F9FAFB', marginBottom: '8px' }}>
            Delete Dr. {deleteConfirm?.name}?
          </div>
          <div style={{ fontSize: '13px', color: '#6B7280', marginBottom: '24px' }}>
            This will permanently remove the doctor and their slot configuration.
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn-danger" onClick={handleDeleteConfirm} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

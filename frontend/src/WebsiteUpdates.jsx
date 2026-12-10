import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle, Edit, History, Info, Plus, Sparkles, Trash2, Wrench, X } from 'lucide-react';
import api from './api';

const defaultUpdates = [
  {
    version: '2.1',
    date: '2026-07-27',
    title: 'Update BPS System',
    category: 'Improvement',
    changes: ['Role aktif disederhanakan menjadi Admin, Customer, dan Supplier.', 'Registrasi Customer/Supplier kini menunggu approval Admin.', 'Manajemen Akun memiliki aksi approve, reject, block, unblock, dan reset password.', 'Halaman Bantuan baru dengan pencarian dan template Hubungi Admin.', 'Perbaikan white screen pada modul cetak Memo.']
  }
];

const categoryIcon = {
  Feature: Sparkles,
  Improvement: CheckCircle,
  Maintenance: Wrench,
  'Bug Fix': Wrench
};

const updateStyles = `
  .updates-page { display: flex; flex-direction: column; gap: 18px; }
  .updates-header { padding: 24px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border-card); box-shadow: var(--shadow-sm); }
  .updates-header h3 { display: flex; align-items: center; gap: 10px; margin: 0 0 8px; color: var(--text-strong); font-size: 1.5rem; }
  .updates-header p { margin: 0; color: var(--text-muted); line-height: 1.6; }
  .timeline { position: relative; display: flex; flex-direction: column; gap: 14px; }
  .timeline-item { display: grid; grid-template-columns: 120px 1fr; gap: 16px; }
  .timeline-date { color: var(--text-muted); font-weight: 700; font-size: 0.9rem; padding-top: 18px; }
  .update-card { padding: 18px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border-card); box-shadow: var(--shadow-sm); }
  .update-title-row { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; margin-bottom: 12px; }
  .update-title-row h4 { margin: 0; color: var(--text-strong); font-size: 1.1rem; }
  .update-meta { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
  .update-list { margin: 0; padding-left: 20px; color: var(--text-main); line-height: 1.7; }
  .update-popup-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.45); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 1000; }
  .update-popup { width: min(100%, 520px); padding: 24px; border-radius: 18px; background: var(--bg-card); border: 1px solid var(--border-card); box-shadow: 0 28px 90px rgba(15,23,42,0.28); }
  .update-popup-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 14px; }
  .update-popup h3 { margin: 0 0 6px; color: var(--text-strong); }
  .update-popup p { margin: 0; color: var(--text-muted); }
  .update-close { width: 36px; height: 36px; border: none; border-radius: 10px; background: var(--bg-secondary); color: var(--text-main); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .updates-admin-panel { padding: 18px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border-card); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 14px; }
  .updates-admin-head { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
  .updates-admin-head h4 { margin: 0; color: var(--text-strong); font-size: 1rem; }
  .updates-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .updates-form .full { grid-column: 1 / -1; }
  .update-actions { display: flex; gap: 8px; align-items: center; }
  @media (max-width: 640px) { .timeline-item { grid-template-columns: 1fr; gap: 6px; } .timeline-date { padding-top: 0; } }
`;

function WebsiteUpdates({ showPopup = true, popupOnly = false, role = '' }) {
  const [updates, setUpdates] = useState(defaultUpdates);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ version: '', releaseDate: '', title: '', category: 'Improvement', changesText: '' });
  const [message, setMessage] = useState('');
  const isAdmin = role.toLowerCase() === 'admin';
  const latest = updates[0] || defaultUpdates[0];
  const storageKey = `bps-update-seen-${latest.version}`;
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(storageKey) === 'true');

  const shouldShowPopup = showPopup && !dismissed;

  const closePopup = () => {
    localStorage.setItem(storageKey, 'true');
    setDismissed(true);
  };

  useEffect(() => {
    const loadUpdates = async () => {
      try {
        const response = await api.get('/website-updates');
        if (Array.isArray(response.data) && response.data.length > 0) {
          setUpdates(response.data.map(update => ({
            id: update.id,
            version: update.version,
            date: update.releaseDate || update.date,
            title: update.title,
            category: update.category,
            changes: Array.isArray(update.changes) ? update.changes : []
          })));
        }
      } catch {
        setUpdates(defaultUpdates);
      }
    };

    loadUpdates();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFormData({ version: '', releaseDate: '', title: '', category: 'Improvement', changesText: '' });
    setFormOpen(false);
  };

  const handleEdit = (update) => {
    setEditingId(update.id);
    setFormData({
      version: update.version,
      releaseDate: update.date,
      title: update.title,
      category: update.category,
      changesText: update.changes.join('\n')
    });
    setFormOpen(true);
  };

  const saveUpdate = async (event) => {
    event.preventDefault();
    const payload = {
      version: formData.version,
      releaseDate: formData.releaseDate,
      title: formData.title,
      category: formData.category,
      changes: formData.changesText.split('\n').map(item => item.trim()).filter(Boolean)
    };

    try {
      if (editingId) {
        await api.put(`/website-updates/${editingId}`, payload);
      } else {
        await api.post('/website-updates', payload);
      }
      const response = await api.get('/website-updates');
      setUpdates(response.data.map(update => ({ id: update.id, version: update.version, date: update.releaseDate, title: update.title, category: update.category, changes: update.changes || [] })));
      setMessage('Update website berhasil disimpan.');
      resetForm();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Gagal menyimpan update website.');
    }
  };

  const deleteUpdate = async (id) => {
    try {
      await api.delete(`/website-updates/${id}`);
      setUpdates(prev => prev.filter(update => update.id !== id));
      setMessage('Update website berhasil dihapus.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Gagal menghapus update website.');
    }
  };

  const groupedUpdates = useMemo(() => updates, [updates]);

  const popup = shouldShowPopup ? (
    <div className="update-popup-backdrop" role="dialog" aria-modal="true">
      <div className="update-popup">
        <div className="update-popup-head">
          <div>
            <h3>Update BPS System</h3>
            <p>Versi {latest.version} - {latest.category}</p>
          </div>
          <button className="update-close" onClick={closePopup} aria-label="Tutup popup update"><X size={18} /></button>
        </div>
        <ul className="update-list">
          {latest.changes.map(change => <li key={change}>{change}</li>)}
        </ul>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button className="btn btn-primary" onClick={closePopup}>Tutup</button>
        </div>
      </div>
    </div>
  ) : null;

  if (popupOnly) {
    return popup ? <><style>{updateStyles}</style>{popup}</> : null;
  }

  return (
    <div className="updates-page">
      <style>{updateStyles}</style>

      <div className="updates-header">
        <h3><History size={24} style={{ color: 'var(--primary)' }} /> Riwayat Update</h3>
        <p>Lihat versi aplikasi, tanggal rilis, dan perubahan penting yang sudah diterapkan pada BPS System.</p>
      </div>

      {isAdmin && (
        <section className="updates-admin-panel">
          <div className="updates-admin-head">
            <h4>Kelola Update Website</h4>
            <button className="btn btn-primary" onClick={() => setFormOpen(prev => !prev)}>
              <Plus size={18} /> {formOpen ? 'Tutup Form' : 'Tambah Update'}
            </button>
          </div>
          {message && <p style={{ margin: 0, color: 'var(--text-muted)', fontWeight: 700 }}>{message}</p>}
          {formOpen && (
            <form className="updates-form" onSubmit={saveUpdate}>
              <div className="form-group">
                <label className="form-label">Versi</label>
                <input className="form-control" value={formData.version} onChange={(event) => setFormData(prev => ({ ...prev, version: event.target.value }))} placeholder="2.2" required />
              </div>
              <div className="form-group">
                <label className="form-label">Tanggal Rilis</label>
                <input type="date" className="form-control" value={formData.releaseDate} onChange={(event) => setFormData(prev => ({ ...prev, releaseDate: event.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Judul</label>
                <input className="form-control" value={formData.title} onChange={(event) => setFormData(prev => ({ ...prev, title: event.target.value }))} placeholder="Update BPS System" required />
              </div>
              <div className="form-group">
                <label className="form-label">Kategori</label>
                <select className="form-control" value={formData.category} onChange={(event) => setFormData(prev => ({ ...prev, category: event.target.value }))}>
                  <option value="Feature">Feature</option>
                  <option value="Improvement">Improvement</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Bug Fix">Bug Fix</option>
                </select>
              </div>
              <div className="form-group full">
                <label className="form-label">Daftar Perubahan</label>
                <textarea className="form-control" value={formData.changesText} onChange={(event) => setFormData(prev => ({ ...prev, changesText: event.target.value }))} placeholder="Tulis satu perubahan per baris" required />
              </div>
              <div className="full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={resetForm}>Batal</button>
                <button type="submit" className="btn btn-primary">Simpan Update</button>
              </div>
            </form>
          )}
        </section>
      )}

      <div className="timeline">
        {groupedUpdates.map(update => {
          const Icon = categoryIcon[update.category] || Info;
          return (
            <div className="timeline-item" key={update.version}>
              <div className="timeline-date"><CalendarDays size={16} /> {new Date(update.date).toLocaleDateString('id-ID')}</div>
              <article className="update-card">
                <div className="update-title-row">
                  <div>
                    <h4>{update.title}</h4>
                    <div className="update-meta">
                      <span className="badge">Versi {update.version}</span>
                      <span className="badge"><Icon size={14} /> {update.category}</span>
                    </div>
                  </div>
                  {isAdmin && update.id && (
                    <div className="update-actions">
                      <button className="btn btn-icon btn-edit" onClick={() => handleEdit(update)} title="Edit update"><Edit size={16} /></button>
                      <button className="btn btn-icon btn-delete" onClick={() => deleteUpdate(update.id)} title="Hapus update"><Trash2 size={16} /></button>
                    </div>
                  )}
                </div>
                <ul className="update-list">
                  {update.changes.map(change => <li key={change}>{change}</li>)}
                </ul>
              </article>
            </div>
          );
        })}
      </div>

      {popup}
    </div>
  );
}

export default WebsiteUpdates;

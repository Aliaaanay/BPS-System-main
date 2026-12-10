import { useEffect, useMemo, useState } from 'react';
import api from './api';
import { AlertTriangle, CheckCircle, Lock, Loader2, RefreshCw, Search, Shield, ShieldOff, UserCheck, UserX, X } from 'lucide-react';

const tabs = [
  { id: 'pending', label: 'Pending Approval' },
  { id: 'customer', label: 'Customer' },
  { id: 'supplier', label: 'Supplier' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'all', label: 'Semua Akun' }
];

const statusTone = {
  active: { bg: 'rgba(34, 197, 94, 0.12)', color: '#16a34a', label: 'ACTIVE' },
  pending: { bg: 'rgba(245, 158, 11, 0.14)', color: '#d97706', label: 'PENDING' },
  blocked: { bg: 'rgba(239, 68, 68, 0.12)', color: '#dc2626', label: 'BLOCKED' }
};

const actionCopy = {
  approve: { verb: 'menyetujui', title: 'Approve Akun', label: 'Approve', tone: 'success' },
  reject: { verb: 'menolak', title: 'Reject Akun', label: 'Reject', tone: 'danger' },
  block: { verb: 'memblokir', title: 'Block Akun', label: 'Block', tone: 'danger' },
  unblock: { verb: 'membuka blokir', title: 'Unblock Akun', label: 'Unblock', tone: 'success' }
};

function UsersManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [query, setQuery] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [resetDialog, setResetDialog] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetError, setResetError] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/users');
      setUsers(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Gagal memuat akun:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const search = query.trim().toLowerCase();
    return users.filter(user => {
      const matchesTab = activeTab === 'all'
        || (activeTab === 'pending' && user.status === 'pending')
        || (activeTab === 'blocked' && user.status === 'blocked')
        || user.role === activeTab;

      const haystack = `${user.name || ''} ${user.email || ''} ${user.phone || ''} ${user.role || ''} ${user.status || ''}`.toLowerCase();
      return matchesTab && (!search || haystack.includes(search));
    });
  }, [activeTab, query, users]);

  const runAction = async (user, action) => {
    setConfirmAction({ user, action });
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const { user, action } = confirmAction;

    setBusyId(user.id);
    try {
      await api.put(`/users/${user.id}/${action}`);
      await fetchUsers();
      setConfirmAction(null);
    } catch (error) {
      alert(error.response?.data?.message || 'Aksi akun gagal diproses.');
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = async (user) => {
    setResetDialog(user);
    setResetPasswordValue('');
    setResetError('');
  };

  const executeResetPassword = async () => {
    if (!resetDialog) return;
    const password = resetPasswordValue.trim();

    if (password.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password)) {
      setResetError('Password minimal 8 karakter dan wajib mengandung huruf serta angka.');
      return;
    }

    setBusyId(resetDialog.id);
    try {
      await api.put(`/users/${resetDialog.id}/reset-password`, { password });
      setResetDialog(null);
      setResetPasswordValue('');
      setResetError('');
    } catch (error) {
      setResetError(error.response?.data?.message || 'Gagal reset password.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmMeta = confirmAction ? actionCopy[confirmAction.action] : null;
  const confirmUser = confirmAction?.user;

  return (
    <div className="card" style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={24} style={{ color: 'var(--primary)' }} />
          Manajemen Akun
        </h3>
        <button className="btn btn-secondary" onClick={fetchUsers} disabled={loading}>
          {loading ? <Loader2 size={16} className="loading-spin" /> : <RefreshCw size={16} />} Refresh
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="table-toolbar" style={{ marginBottom: 18 }}>
        <div className="search-box">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama, email, role, status..." />
        </div>
      </div>

      {loading ? (
        <div className="loading-container"><Loader2 size={32} className="loading-spin" /> Memuat akun...</div>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>AKUN</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>BERGABUNG</th>
                <th style={{ textAlign: 'right' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(user => {
                const tone = statusTone[user.status] || statusTone.pending;
                const isBusy = busyId === user.id;
                return (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name || user.email || user.phone || `User #${user.id}`}</strong>
                      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{user.email || '-'} {user.phone ? `- ${user.phone}` : ''}</div>
                    </td>
                    <td><span className="badge">{String(user.role || '-').toUpperCase()}</span></td>
                    <td><span className="badge" style={{ background: tone.bg, color: tone.color }}>{tone.label}</span></td>
                    <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString('id-ID') : '-'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                        {user.status === 'pending' && <button className="btn btn-icon btn-edit" disabled={isBusy} title="Approve" onClick={() => runAction(user, 'approve')}><UserCheck size={16} /></button>}
                        {user.status === 'pending' && <button className="btn btn-icon btn-delete" disabled={isBusy} title="Reject" onClick={() => runAction(user, 'reject')}><UserX size={16} /></button>}
                        {user.status !== 'blocked' && <button className="btn btn-icon btn-delete" disabled={isBusy} title="Block" onClick={() => runAction(user, 'block')}><ShieldOff size={16} /></button>}
                        {user.status === 'blocked' && <button className="btn btn-icon btn-edit" disabled={isBusy} title="Unblock" onClick={() => runAction(user, 'unblock')}><CheckCircle size={16} /></button>}
                        <button className="btn btn-icon" disabled={isBusy} title="Reset Password" onClick={() => resetPassword(user)}><Lock size={16} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <Shield size={42} className="empty-state-icon" />
                      <h3>Tidak ada akun</h3>
                      <p>Data akun untuk filter ini belum tersedia.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {confirmAction && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 460 }}>
            <div className="modal-header" style={{ padding: '28px 32px 20px' }}>
              <h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 14, background: confirmMeta.tone === 'danger' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(34, 197, 94, 0.12)', color: confirmMeta.tone === 'danger' ? '#ef4444' : '#16a34a' }}>
                  <AlertTriangle size={24} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Konfirmasi Akun</span>
                  <span style={{ fontSize: '1.2rem' }}>{confirmMeta.title}</span>
                </div>
              </h3>
              <button className="modal-close" onClick={() => !busyId && setConfirmAction(null)} title="Tutup" disabled={Boolean(busyId)}>
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'block', padding: '24px 32px' }}>
              <p style={{ margin: 0, color: 'var(--text-main)', lineHeight: 1.7 }}>
                Anda akan {confirmMeta.verb} akun <strong>{confirmUser.email || confirmUser.phone || `#${confirmUser.id}`}</strong> dengan role <strong>{String(confirmUser.role || '-').toUpperCase()}</strong>.
              </p>
            </div>
            <div className="modal-footer" style={{ padding: '20px 32px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmAction(null)} disabled={Boolean(busyId)}>Batal</button>
              <button type="button" className="btn" onClick={executeConfirmedAction} disabled={Boolean(busyId)} style={{ background: confirmMeta.tone === 'danger' ? '#ef4444' : '#22c55e', color: '#fff', boxShadow: confirmMeta.tone === 'danger' ? '0 14px 30px rgba(239,68,68,0.24)' : '0 14px 30px rgba(34,197,94,0.22)' }}>
                {busyId ? <><Loader2 size={18} className="loading-spin" /> Memproses...</> : <>{confirmMeta.label}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {resetDialog && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 460 }}>
            <div className="modal-header" style={{ padding: '28px 32px 20px' }}>
              <h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 14, background: 'rgba(37, 99, 235, 0.12)', color: '#2563eb' }}>
                  <Lock size={24} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Keamanan Akun</span>
                  <span style={{ fontSize: '1.2rem' }}>Reset Password</span>
                </div>
              </h3>
              <button className="modal-close" onClick={() => !busyId && setResetDialog(null)} title="Tutup" disabled={Boolean(busyId)}>
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'block', padding: '24px 32px' }}>
              <p style={{ margin: '0 0 16px', color: 'var(--text-main)', lineHeight: 1.7 }}>
                Masukkan password baru untuk akun <strong>{resetDialog.email || resetDialog.phone || `#${resetDialog.id}`}</strong>.
              </p>
              <div className="form-group">
                <label className="form-label">Password Baru</label>
                <input
                  type="password"
                  className={`form-control ${resetError ? 'error' : ''}`}
                  value={resetPasswordValue}
                  onChange={(event) => {
                    setResetPasswordValue(event.target.value);
                    setResetError('');
                  }}
                  placeholder="Minimal 8 karakter, huruf dan angka"
                  autoFocus
                />
                {resetError && <div className="field-error">{resetError}</div>}
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '20px 32px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setResetDialog(null)} disabled={Boolean(busyId)}>Batal</button>
              <button type="button" className="btn btn-primary" onClick={executeResetPassword} disabled={Boolean(busyId)}>
                {busyId ? <><Loader2 size={18} className="loading-spin" /> Memproses...</> : <><Lock size={18} /> Reset Password</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersManagement;

import React, { useState, useEffect, useCallback } from 'react';
import api from './api';
import { io } from 'socket.io-client';
import { ShoppingCart, Send, Loader2, Search, Package, MapPin, Truck, CheckCircle, Info, Calendar, Bike } from 'lucide-react';

function PortalCustomer({ userEmail }) {
  const [activeTab, setActiveTab] = useState('track'); // 'track' or 'order'
  
  // Tracking State
  const [trackInput, setTrackInput] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [trackError, setTrackError] = useState('');

  // Order State
  const [orderForm, setOrderForm] = useState({
    nama_barang: '',
    qty: '',
    keterangan: '',
    alamat_kirim: '',
    nama_pembawa: '',
    no_mobil: '',
    jenis_mobil: ''
  });
  const [isOrdering, setIsOrdering] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderError, setOrderError] = useState('');

  const fetchTrackingData = useCallback(async (identifier) => {
    if (!identifier) return;
    
    setIsTracking(true);
    setTrackError('');

    try {
      const response = await api.get(`/pengiriman/track/${encodeURIComponent(identifier)}`);
      if (response.data && response.data.length > 0) {
        setTrackResult(response.data);
      } else {
        setTrackResult(null);
        setTrackError('Pengiriman tidak ditemukan. Pastikan No PO atau No Surat Jalan sudah benar.');
      }
    } catch (error) {
      setTrackError('Terjadi kesalahan saat melacak data. Silakan coba lagi.');
    }
    setIsTracking(false);
  }, []);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    fetchTrackingData(trackInput.trim());
  };

  // Real-time update listener
  useEffect(() => {
    const backendUrl = api.defaults.baseURL ? api.defaults.baseURL.replace('/api', '') : window.location.origin;
    const socket = io(backendUrl);

    socket.on('data_update', (notification) => {
      // Jika ada update pada modul pengiriman dan user sedang melacak sesuatu
      if (notification.module === 'Pengiriman' && trackInput.trim()) {
        fetchTrackingData(trackInput.trim());
      }
    });

    return () => socket.disconnect();
  }, [trackInput, fetchTrackingData]);

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    setIsOrdering(true);
    setOrderError('');
    setOrderSuccess(false);

    try {
      const today = new Date().toISOString().split('T')[0];
      const rincian = `Pesanan: ${orderForm.nama_barang}\nQty: ${orderForm.qty}\nAlamat Kirim: ${orderForm.alamat_kirim}\nCatatan: ${orderForm.keterangan}`;
      
      // Submit as a Memo specifically formatted as an Order Request
      await api.post('/memo', {
        nomor_memo: `REQ-PO-${Date.now().toString().slice(-6)}`,
        tanggal_memo: today,
        kepada: 'Admin Penjualan',
        cc_kepada: 'Gudang',
        isi_memo: `Permintaan Pesanan Baru dari Customer (${userEmail})`,
        rincian_barang: rincian,
        pengirim: userEmail || 'Customer Portal',
        nama_pembawa: orderForm.nama_pembawa,
        no_mobil: orderForm.no_mobil,
        jenis_mobil: orderForm.jenis_mobil
      });
      
      setOrderSuccess(true);
      setOrderForm({
        nama_barang: '',
        qty: '',
        keterangan: '',
        alamat_kirim: '',
        nama_pembawa: '',
        no_mobil: '',
        jenis_mobil: ''
      });
      
      setTimeout(() => setOrderSuccess(false), 5000);
    } catch (error) {
      setOrderError(error.response?.data?.message || 'Gagal mengirim pesanan. Coba beberapa saat lagi.');
    }
    setIsOrdering(false);
  };

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'terkirim': return '#10b981'; // Green
      case 'dalam perjalanan':
      case 'sedang terkirim': return '#3b82f6'; // Blue
      case 'gagal terkirim': return '#ef4444'; // Red
      default: return '#f59e0b'; // Yellow (Diproses)
    }
  };

  const getStatusIcon = (status) => {
    switch(status?.toLowerCase()) {
      case 'terkirim': return <CheckCircle size={24} color="#10b981" />;
      case 'sedang terkirim': return <Truck size={24} color="#3b82f6" />;
      case 'dalam perjalanan': return <Bike size={24} color="#3b82f6" />;
      case 'gagal terkirim': return <Info size={24} color="#ef4444" />;
      default: return <Package size={24} color="#f59e0b" />;
    }
  };

  return (
    <div className="portal-customer" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <style>{`
        .customer-hero {
          background: linear-gradient(135deg, var(--primary), var(--primary-hover));
          border-radius: 24px;
          padding: 32px 40px;
          color: white;
          margin-bottom: 32px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: var(--shadow-lg);
          position: relative;
          overflow: hidden;
        }
        .customer-hero::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -10%;
          width: 400px;
          height: 400px;
          background: radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%);
          border-radius: 50%;
          pointer-events: none;
        }
        
        .portal-tabs {
          display: flex;
          gap: 16px;
          margin-bottom: 24px;
        }
        .portal-tab-btn {
          flex: 1;
          padding: 16px 24px;
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          border-radius: 16px;
          color: var(--text-main);
          font-weight: 700;
          font-size: 1rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          transition: all 0.3s ease;
          box-shadow: var(--shadow-sm);
        }
        .portal-tab-btn:hover {
          background: var(--bg-secondary-hover);
          transform: translateY(-2px);
        }
        .portal-tab-btn.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
          box-shadow: 0 8px 16px rgba(37, 99, 235, 0.3);
        }

        .portal-content {
          background: var(--bg-card);
          border-radius: 28px;
          padding: 40px;
          box-shadow: var(--shadow-md);
          border: 1px solid var(--border-card);
          backdrop-filter: blur(24px);
        }

        .tracking-search-box {
          display: flex;
          gap: 12px;
          margin-bottom: 40px;
        }
        .tracking-search-box input {
          flex: 1;
          padding: 16px 24px;
          border-radius: 16px;
          border: 2px solid var(--border-input);
          background: var(--bg-input);
          color: var(--text-input);
          font-size: 1.1rem;
          outline: none;
          transition: all 0.3s;
        }
        .tracking-search-box input:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.15);
        }
        .tracking-search-box button {
          padding: 0 32px;
          border-radius: 16px;
          border: none;
          background: var(--primary);
          color: white;
          font-weight: 700;
          font-size: 1.1rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 12px;
          transition: all 0.3s;
        }
        .tracking-search-box button:hover {
          background: var(--primary-hover);
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
        }

        .tracking-card {
          background: var(--bg-input);
          border: 1px solid var(--border-td);
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 16px;
          display: flex;
          flex-direction: column;
          gap: 20px;
          animation: slideUp 0.3s ease;
        }
        .tracking-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px dashed var(--border-card);
          padding-bottom: 16px;
        }
        .tracking-body {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .detail-label {
          font-size: 0.8rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 600;
        }
        .detail-value {
          font-size: 1rem;
          color: var(--text-strong);
          font-weight: 600;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 99px;
          font-weight: 700;
          font-size: 0.9rem;
          border: 1px solid currentColor;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px;
        }
        @media (max-width: 768px) {
          .form-grid { grid-template-columns: 1fr; }
          .portal-tabs { flex-direction: column; }
          .tracking-search-box { flex-direction: column; }
          .tracking-search-box button { padding: 16px; justify-content: center; }
        }
      `}</style>

      <div className="customer-hero">
        <div>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem', fontWeight: 800 }}>Portal Pelanggan</h1>
          <p style={{ margin: 0, opacity: 0.9, fontSize: '1.1rem', maxWidth: '600px' }}>
            Lacak status pengiriman pesanan Anda secara real-time atau ajukan permintaan pesanan baru langsung ke sistem kami.
          </p>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.2)', padding: '24px', borderRadius: '50%', backdropFilter: 'blur(10px)' }}>
          <ShoppingCart size={48} />
        </div>
      </div>

      <div className="portal-tabs">
        <button 
          className={`portal-tab-btn ${activeTab === 'track' ? 'active' : ''}`}
          onClick={() => setActiveTab('track')}
        >
          <Search size={20} /> Lacak Pengiriman
        </button>
        <button 
          className={`portal-tab-btn ${activeTab === 'order' ? 'active' : ''}`}
          onClick={() => setActiveTab('order')}
        >
          <ShoppingCart size={20} /> Ajukan Pesanan
        </button>
      </div>

      <div className="portal-content">
        {activeTab === 'track' && (
          <div>
            <h3 style={{ marginTop: 0, marginBottom: '24px', fontSize: '1.5rem', color: 'var(--text-strong)' }}>Lacak Status Pengiriman Anda</h3>
            
            <form onSubmit={handleTrackSubmit} className="tracking-search-box">
              <input 
                type="text" 
                placeholder="Masukkan Nomor PO atau Nomor Surat Jalan..." 
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                required
              />
              <button type="submit" disabled={isTracking}>
                {isTracking ? <Loader2 size={24} className="loading-spin" /> : <><Search size={24} /> Lacak</>}
              </button>
            </form>

            {trackError && (
              <div style={{ padding: '16px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 600 }}>
                <Info size={20} /> {trackError}
              </div>
            )}

            {trackResult && trackResult.map((item, idx) => (
              <div key={idx} className="tracking-card">
                <div className="tracking-header">
                  <div>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: 'var(--text-strong)' }}>
                      SJ: {item.no_surat_jalan || '-'}
                    </h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      PO: {item.no_po || '-'}
                    </span>
                  </div>
                  <div className="status-badge" style={{ background: `${getStatusColor(item.status)}20`, color: getStatusColor(item.status) }}>
                    {getStatusIcon(item.status)}
                    {item.status || 'Diproses'}
                  </div>
                </div>
                
                <div className="tracking-body">
                  <div className="detail-item">
                    <span className="detail-label">Tanggal Pengiriman</span>
                    <span className="detail-value">{item.tanggal || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Nama Barang</span>
                    <span className="detail-value">{item.nama_barang || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Jumlah (Qty)</span>
                    <span className="detail-value">{item.qty || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Penerima</span>
                    <span className="detail-value">{item.kepada || '-'}</span>
                  </div>
                  <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                    <span className="detail-label">Alamat Tujuan</span>
                    <span className="detail-value">{item.alamat || '-'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Sopir / Kurir</span>
                    <span className="detail-value">{item.sopir || '-'} ({item.no_kendaraan || '-'})</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'order' && (
          <div>
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '16px 24px', borderRadius: '16px', marginBottom: '24px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <Info size={24} style={{ flexShrink: 0 }} />
              <div>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>Pengajuan Pesanan (Purchase Order)</h4>
                <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.9 }}>Isi formulir berikut untuk meminta pesanan baru. Tim admin kami akan segera meninjau dan merespon pengajuan Anda.</p>
              </div>
            </div>

            {orderSuccess && (
              <div style={{ padding: '16px 24px', background: 'rgba(34, 197, 94, 0.1)', color: '#16a34a', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 600, marginBottom: '24px' }}>
                <CheckCircle size={24} /> Pesanan berhasil diajukan! Kami akan segera menghubungi Anda.
              </div>
            )}

            {orderError && (
              <div style={{ padding: '16px 24px', background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 600, marginBottom: '24px' }}>
                <Info size={24} /> {orderError}
              </div>
            )}

            <form onSubmit={handleOrderSubmit}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">Nama Barang / Spesifikasi *</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Contoh: Plastik HD Putih Roll" 
                    value={orderForm.nama_barang}
                    onChange={(e) => setOrderForm({...orderForm, nama_barang: e.target.value})}
                    required 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Jumlah / Qty *</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Contoh: 500 Kg / 10 Roll" 
                    value={orderForm.qty}
                    onChange={(e) => setOrderForm({...orderForm, qty: e.target.value})}
                    required 
                  />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Alamat Pengiriman Lengkap *</label>
                  <textarea 
                    className="form-control" 
                    placeholder="Masukkan alamat pengiriman..." 
                    value={orderForm.alamat_kirim}
                    onChange={(e) => setOrderForm({...orderForm, alamat_kirim: e.target.value})}
                    style={{ minHeight: '80px' }}
                    required 
                  />
                </div>

                <div className="form-group full-width" style={{ marginTop: '8px', borderTop: '1px solid var(--border-card)', paddingTop: '24px' }}>
                  <h4 style={{ margin: '0 0 16px 0', fontSize: '1rem', color: 'var(--text-strong)' }}>Informasi Kendaraan Pengangkut (Opsional)</h4>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Nama Pembawa / Kurir</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Contoh: Budi" 
                        value={orderForm.nama_pembawa}
                        onChange={(e) => setOrderForm({...orderForm, nama_pembawa: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Jenis Mobil</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Contoh: Truk Engkel" 
                        value={orderForm.jenis_mobil}
                        onChange={(e) => setOrderForm({...orderForm, jenis_mobil: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">No. Plat Mobil</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Contoh: B 1234 XYZ" 
                        value={orderForm.no_mobil}
                        onChange={(e) => setOrderForm({...orderForm, no_mobil: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Catatan Tambahan</label>
                  <textarea 
                    className="form-control" 
                    placeholder="Tambahkan instruksi khusus jika ada..." 
                    value={orderForm.keterangan}
                    onChange={(e) => setOrderForm({...orderForm, keterangan: e.target.value})}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={isOrdering}
                style={{ 
                  width: '100%', padding: '16px', fontSize: '1.1rem', fontWeight: 700, borderRadius: '16px', 
                  display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '32px',
                  background: 'var(--primary)', color: 'white', border: 'none', cursor: isOrdering ? 'not-allowed' : 'pointer',
                  opacity: isOrdering ? 0.7 : 1, transition: 'all 0.3s'
                }}
              >
                {isOrdering ? <><Loader2 size={24} className="loading-spin"/> Memproses...</> : <><Send size={24} /> Ajukan Pesanan</>}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default PortalCustomer;
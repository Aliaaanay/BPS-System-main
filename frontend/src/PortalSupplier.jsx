import React, { useState } from 'react';
import api from './api';
import { Package, Send, Loader2, CheckCircle, Info, Calendar } from 'lucide-react';

import { formatRupiah, parseCurrencyInput } from './utils/format';

const formatRupiahInput = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) return '';
  return formatRupiah(numericValue);
};

function PortalSupplier({ userEmail }) {
  const generatePONumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `PO-SUP-${year}${month}${day}-${random}`;
  };

  const [formData, setFormData] = useState({
    sumber_data: 'Portal Supplier',
    bulan: '',
    tanggal_kirim: '',
    item: '',
    warna: '',
    no_po: generatePONumber(),
    qty_kg: '',
    harga: '',
    total_harga: '',
    tanggal_bayar: '',
    jumlah_bayar: '0',
    keterangan_status: 'Menunggu Konfirmasi'
  });
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-calculate total harga
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const cleanValue = name === 'harga' ? parseCurrencyInput(value) : value;
    
    setFormData(prev => {
      const updated = { ...prev, [name]: cleanValue };
      
      // Hitung total harga otomatis
      if (name === 'qty_kg' || name === 'harga') {
        const qty = parseFloat(name === 'qty_kg' ? cleanValue : prev.qty_kg) || 0;
        const harga = parseFloat(name === 'harga' ? cleanValue : prev.harga) || 0;
        updated.total_harga = (qty * harga).toString();
      }
      
      // Otomatis set bulan dari tanggal kirim
      if (name === 'tanggal_kirim' && cleanValue) {
        const date = new Date(cleanValue);
        const months = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
        updated.bulan = months[date.getMonth()];
      }
      
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccess(false);

    try {
      // Kita kirim ke tabel Pembelian Bahan dengan keterangan_status 'Menunggu Konfirmasi'
      await api.post('/pembelian-bahan', {
        ...formData,
        sumber_data: formData.sumber_data + ` (${userEmail})`
      });
      
      setSuccess(true);
      setFormData({
        sumber_data: 'Portal Supplier',
        bulan: '',
        tanggal_kirim: '',
        item: '',
        warna: '',
        no_po: generatePONumber(),
        qty_kg: '',
        harga: '',
        total_harga: '',
        tanggal_bayar: '',
        jumlah_bayar: '0',
        keterangan_status: 'Menunggu Konfirmasi'
      });
      
      setTimeout(() => setSuccess(false), 5000); // hilangkan pesan sukses setelah 5 detik
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Gagal mengirim data. Pastikan koneksi internet stabil.');
    }
    setLoading(false);
  };

  return (
    <div className="portal-supplier" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <style>{`
        .supplier-hero {
          background: linear-gradient(135deg, var(--primary), var(--primary-hover));
          border-radius: 24px;
          padding: 40px;
          color: white;
          margin-bottom: 32px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          box-shadow: var(--shadow-lg);
          position: relative;
          overflow: hidden;
        }
        .supplier-hero::before {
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
        .supplier-form-container {
          background: var(--bg-card);
          border-radius: 24px;
          padding: 32px 40px;
          box-shadow: var(--shadow-md);
          border: 1px solid var(--border-card);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
        }
        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px;
        }
        @media (max-width: 768px) {
          .form-grid {
            grid-template-columns: 1fr;
          }
        }
        .info-box {
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.2);
          border-radius: 16px;
          padding: 16px 24px;
          display: flex;
          align-items: flex-start;
          gap: 16px;
          color: #3b82f6;
          margin-bottom: 32px;
        }
        .dark .info-box {
          background: rgba(59, 130, 246, 0.15);
          color: #60a5fa;
        }
        .submit-btn {
          width: 100%;
          padding: 16px;
          font-size: 1.1rem;
          font-weight: 700;
          border-radius: 16px;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          margin-top: 32px;
          background: linear-gradient(135deg, var(--primary), var(--primary-hover));
          color: white;
          border: none;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
        }
        .submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(79, 70, 229, 0.4);
        }
        .submit-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
        .success-box {
          background: rgba(34, 197, 94, 0.1);
          border: 1px solid rgba(34, 197, 94, 0.2);
          color: #16a34a;
          padding: 16px 24px;
          border-radius: 16px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 600;
          animation: slideUp 0.3s ease;
        }
        .error-box {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: #dc2626;
          padding: 16px 24px;
          border-radius: 16px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 600;
          animation: slideUp 0.3s ease;
        }
      `}</style>

      <div className="supplier-hero">
        <div>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem', fontWeight: 800 }}>Portal Mitra Supplier</h1>
          <p style={{ margin: 0, opacity: 0.9, fontSize: '1.1rem', maxWidth: '600px' }}>
            Kirimkan rincian pengiriman bahan baku atau penawaran Anda dengan mudah. 
            Data akan diverifikasi langsung oleh tim admin kami.
          </p>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.2)', padding: '24px', borderRadius: '50%', backdropFilter: 'blur(10px)' }}>
          <Package size={48} />
        </div>
      </div>

      <div className="supplier-form-container">
        <div className="info-box">
          <Info size={24} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>Informasi Pengajuan</h4>
            <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.9 }}>
              Silakan isi formulir di bawah ini dengan lengkap. Field yang ditandai bintang wajib diisi. 
              Setelah dikirim, statusnya adalah "Menunggu Konfirmasi".
            </p>
          </div>
        </div>

        {success && (
          <div className="success-box">
            <CheckCircle size={20} />
            Data pengiriman berhasil disubmit dan menunggu verifikasi Admin!
          </div>
        )}

        {errorMsg && (
          <div className="error-box">
            <Info size={20} />
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Nomor PO (Otomatis)</label>
              <input 
                type="text" 
                name="no_po"
                className="form-control" 
                value={formData.no_po}
                onChange={handleInputChange}
                readOnly
                style={{ background: 'var(--bg-secondary)', cursor: 'not-allowed', color: 'var(--text-muted)' }}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tanggal Kirim *</label>
              <input 
                type="date" 
                name="tanggal_kirim"
                className="form-control" 
                value={formData.tanggal_kirim}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Nama Bahan / Item *</label>
              <input 
                type="text" 
                name="item"
                className="form-control" 
                placeholder="Contoh: Biji Plastik HDPE"
                value={formData.item}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Warna / Spesifikasi</label>
              <input 
                type="text" 
                name="warna"
                className="form-control" 
                placeholder="Contoh: Putih Bening"
                value={formData.warna}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Jumlah / Berat (KG) *</label>
              <input 
                type="number" 
                name="qty_kg"
                className="form-control" 
                placeholder="0"
                min="0"
                step="0.01"
                value={formData.qty_kg}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Harga Satuan (Rp) *</label>
              <input 
                type="text" 
                inputMode="numeric"
                name="harga"
                className="form-control" 
                placeholder="Rp 0"
                value={formatRupiahInput(formData.harga)}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group full-width" style={{ background: 'var(--bg-secondary)', padding: '20px', borderRadius: '16px', border: '1px solid var(--border-card)' }}>
              <label className="form-label" style={{ color: 'var(--text-muted)' }}>Estimasi Total Harga</label>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-strong)', marginTop: '8px' }}>
                {formatRupiah(Number(formData.total_harga || 0))}
              </div>
            </div>
            
            <div className="form-group full-width">
              <label className="form-label">Catatan / Keterangan Tambahan</label>
              <textarea 
                name="keterangan_status"
                className="form-control" 
                placeholder="Tambahkan catatan jika diperlukan..."
                value={formData.keterangan_status === 'Menunggu Konfirmasi' ? '' : formData.keterangan_status}
                onChange={(e) => setFormData(prev => ({...prev, keterangan_status: e.target.value ? e.target.value + ' (Menunggu Konfirmasi)' : 'Menunggu Konfirmasi'}))}
                style={{ minHeight: '100px' }}
              />
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? <><Loader2 size={24} className="loading-spin" /> Memproses Data...</> : <><Send size={24} /> Kirim Data Pengiriman</>}
          </button>
        </form>
      </div>
    </div>
  );
}

export default PortalSupplier;

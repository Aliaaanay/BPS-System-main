import { useMemo, useState } from 'react';
import { BookOpen, FileDown, FileText, KeyRound, LifeBuoy, LogIn, MessageCircle, Package, Search, Truck, UserPlus } from 'lucide-react';
import { buildAdminWhatsappUrl } from './utils/contactAdmin';

const guides = [
  { title: 'Cara Login', icon: LogIn, steps: ['Buka halaman login BPS System.', 'Masukkan email atau nomor telepon terdaftar.', 'Isi password, lalu klik Masuk Sekarang.', 'Jika akun pending atau diblokir, gunakan tombol Hubungi Admin.'] },
  { title: 'Cara Register', icon: UserPlus, steps: ['Buka halaman register.', 'Pilih role Customer atau Supplier.', 'Isi email atau nomor telepon dan password.', 'Akun akan masuk status Pending Approval sampai disetujui Admin.'] },
  { title: 'Cara Membuat Faktur', icon: FileText, steps: ['Masuk sebagai Admin.', 'Buka menu Faktur.', 'Klik Tambah Data.', 'Lengkapi data faktur dan simpan.'] },
  { title: 'Cara Membuat Pembelian', icon: Package, steps: ['Buka menu Pembelian.', 'Klik Tambah Data.', 'Isi nomor PO, item, kuantitas, harga, dan status pembayaran.', 'Simpan data untuk masuk ke rekapan operasional.'] },
  { title: 'Cara Membuat Produksi', icon: Package, steps: ['Buka menu Produksi.', 'Klik Tambah Data.', 'Isi kode produksi, target, hasil, operator, dan status.', 'Detail bahan produksi dibuka dari aksi Lihat Detail bila tersedia.'] },
  { title: 'Cara Membuat Surat Jalan', icon: Truck, steps: ['Buka menu Surat Jalan.', 'Klik Tambah Data.', 'Isi tujuan, kendaraan, sopir, dan barang.', 'Gunakan tombol cetak untuk mengunduh PDF.'] },
  { title: 'Cara Import Excel', icon: FileDown, steps: ['Masuk sebagai Admin.', 'Buka Pengaturan atau Upload Excel.', 'Pilih tujuan tabel database.', 'Pilih file .xlsx atau .xls, cek pratinjau, lalu upload.'] },
  { title: 'Cara Export', icon: FileDown, steps: ['Buka modul data yang ingin diekspor.', 'Gunakan tombol Export jika tersedia.', 'Pastikan filter sudah sesuai sebelum mengunduh data.'] },
  { title: 'Cara Melihat Rekapan', icon: BookOpen, steps: ['Masuk sebagai Admin.', 'Buka menu Rekapan.', 'Gunakan search, filter bulan, dan cetak laporan untuk periode tertentu.'] },
  { title: 'Cara Menghubungi Admin', icon: MessageCircle, steps: ['Klik tombol Hubungi Admin di halaman login, dashboard, bantuan, atau profil.', 'WhatsApp akan terbuka dengan template otomatis.', 'Lengkapi nama, perusahaan, dan penjelasan kendala.'] },
  { title: 'Cara Mengganti Password', icon: KeyRound, steps: ['Buka Pengaturan.', 'Masuk ke tab Keamanan.', 'Isi password saat ini dan password baru.', 'Simpan perubahan.'] },
  { title: 'FAQ', icon: LifeBuoy, steps: ['Akun pending berarti menunggu persetujuan Admin.', 'Akun blocked berarti dinonaktifkan Admin.', 'Data yang terhapus dapat dicek Admin melalui Trash.', 'Jika data tidak muncul, refresh halaman atau hubungi Admin.'] }
];

function HelpCenter({ userEmail, role }) {
  const [query, setQuery] = useState('');

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guides;
    return guides.filter(item => `${item.title} ${item.steps.join(' ')}`.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="help-page">
      <style>{`
        .help-page { display: flex; flex-direction: column; gap: 20px; }
        .help-hero { display: grid; grid-template-columns: 1fr auto; gap: 18px; align-items: center; padding: 24px; border-radius: 16px; background: linear-gradient(135deg, rgba(37,99,235,0.12), rgba(34,197,94,0.08)); border: 1px solid var(--border-card); }
        .help-hero h3 { margin: 0 0 8px; font-size: 1.5rem; color: var(--text-strong); }
        .help-hero p { margin: 0; color: var(--text-muted); line-height: 1.6; }
        .help-search { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 14px; border: 1px solid var(--border-card); border-radius: 14px; background: var(--bg-card); }
        .help-search input { flex: 1; border: none; outline: none; background: transparent; color: var(--text-main); font: inherit; }
        .help-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
        .help-card { padding: 18px; border-radius: 16px; background: var(--bg-card); border: 1px solid var(--border-card); box-shadow: var(--shadow-sm); }
        .help-card-title { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; font-weight: 800; color: var(--text-strong); }
        .help-icon { width: 38px; height: 38px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; background: rgba(37,99,235,0.1); color: #2563eb; flex-shrink: 0; }
        .help-steps { margin: 0; padding-left: 20px; color: var(--text-main); line-height: 1.65; }
        .help-steps li { margin-bottom: 6px; }
        @media (max-width: 680px) { .help-hero { grid-template-columns: 1fr; } }
      `}</style>

      <div className="help-hero card">
        <div>
          <h3>Bantuan BPS System</h3>
          <p>Panduan ringkas untuk login, registrasi, transaksi, import Excel, export, rekapan, dan kontak Admin.</p>
        </div>
        <a className="btn btn-primary" href={buildAdminWhatsappUrl({ email: userEmail, role })} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={18} /> Hubungi Admin
        </a>
      </div>

      <div className="help-search">
        <Search size={18} color="var(--text-muted)" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari panduan..." />
      </div>

      <div className="help-grid">
        {filteredGuides.map(({ title, icon: Icon, steps }) => (
          <article className="help-card" key={title}>
            <div className="help-card-title">
              <span className="help-icon"><Icon size={20} /></span>
              {title}
            </div>
            <ol className="help-steps">
              {steps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </article>
        ))}
      </div>
    </div>
  );
}

export default HelpCenter;

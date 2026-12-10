import { useCallback, useState, useEffect, useMemo, useRef } from 'react';
import api from './api'; // Menggunakan instance axios yang sudah dikonfigurasi
import { io } from 'socket.io-client'; // Import socket.io-client
import * as XLSX from 'xlsx'; // Import xlsx untuk membaca file Excel di frontend
import { 
  Users, Truck, FileText, ShoppingCart, 
  ClipboardList, Send, Package, BarChart3, Loader2, LayoutDashboard,
  Edit, Trash2, Plus, X, Search, Sun, Moon, Printer,
  Bell, Info, CheckCircle, XCircle, Menu, Settings, LogOut, RotateCcw, FileOutput, Factory, Shield, HelpCircle, History, MessageCircle, ChevronDown, AlertTriangle, Kanban
} from 'lucide-react';
import CetakSuratJalan from './CetakSuratJalan';
import CetakPengiriman from './CetakPengiriman';
import CetakOperasional from './CetakOperasional';
import CetakFaktur from './CetakFaktur';
import CetakPembelian from './CetakPembelian';
import CetakMemo from './CetakMemo';
import CetakRekapan from './CetakRekapan';
import CetakLaporan from './CetakLaporan';
import Dashboard from './Dashboard';
import SettingsView from './Settings';
import UsersManagement from './UsersManagement';
import HelpCenter from './HelpCenter';
import WebsiteUpdates from './WebsiteUpdates';
import AgileScrum from './AgileScrum';
import PortalSupplier from './PortalSupplier';
import PortalCustomer from './PortalCustomer';
import { formatRupiah, parseCurrencyInput } from './utils/format';
import { buildAdminWhatsappUrl } from './utils/contactAdmin';
import bpsLogo from './assets/bps-logo-new.png';
import { useNavigate } from 'react-router-dom';

// BPS Logo Small Component (for sidebar)
const BPSLogoSmall = () => (
  <img src={bpsLogo} alt="BPS Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
);

// Fungsi pembantu untuk memformat waktu relatif dalam Bahasa Indonesia
const formatRelativeTime = (date) => {
  if (!date) return '';
  const now = new Date();
  const diffInSeconds = Math.floor((now - new Date(date)) / 1000);

  if (diffInSeconds < 10) return 'Baru saja';
  if (diffInSeconds < 60) return `${diffInSeconds} detik yang lalu`;

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} menit yang lalu`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} jam yang lalu`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} hari yang lalu`;

  return new Date(date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const normalizeNotification = (notification) => ({
  id: notification.id || notification.createdAt || notification.time || notification.message,
  module: notification.module || notification.title?.replace('Pembaruan Data: ', '') || 'Sistem',
  action: notification.action || (notification.type === 'error' ? 'delete' : notification.type === 'success' ? 'create' : 'update'),
  message: notification.message,
  read: notification.read ?? notification.isRead ?? false,
  time: notification.time || notification.createdAt || new Date(),
  fromBackend: Boolean(notification.createdAt || notification.isRead !== undefined)
});

const tourSteps = [
  {
    target: 'sidebar',
    title: 'Navigasi Utama',
    description: 'Gunakan sidebar untuk membuka modul data, transaksi, laporan, bantuan, dan pengaturan sesuai role akun.'
  },
  {
    target: 'topbar',
    title: 'Aksi Cepat',
    description: 'Area atas berisi kontak admin, notifikasi, pengaturan, mode tema, profil, dan logout.'
  },
  {
    target: 'page-header',
    title: 'Konteks Halaman',
    description: 'Judul halaman, ringkasan data, dan tombol laporan atau tambah data tampil di sini saat modul aktif mendukungnya.'
  },
  {
    target: 'content',
    title: 'Area Kerja',
    description: 'Di sinilah tabel, dashboard, portal, bantuan, dan form kerja utama ditampilkan.'
  }
];

const masterDataModules = [
  { key: 'customer', label: 'Customer', menu: 'Customer', endpoint: 'customers', icon: Users, accent: '#4f46e5' },
  { key: 'supplier', label: 'Supplier', menu: 'Supplier', endpoint: 'suppliers', icon: Package, accent: '#0f766e' },
  { key: 'barang', label: 'Barang', menu: 'Bahan Baku', endpoint: 'bahan-baku', icon: Package, accent: '#b45309' }
];

const priorityFieldsByMenu = {
  Customer: ['nama_customer', 'no_telp', 'email', 'alamat'],
  Supplier: ['nama_supplier', 'kontak_person', 'no_telp', 'alamat'],
  Faktur: ['tanggal_terbit', 'customer', 'no_faktur', 'item', 'qty', 'total', 'sisa_tagihan'],
  Penerbitan: ['tanggal_terbit', 'customer', 'no_faktur', 'item', 'qty', 'total'],
  Produksi: ['kode_produksi', 'tanggal', 'qty_target', 'qty_hasil', 'status'],
  'Bahan Baku': ['kode_bahan', 'nama_bahan', 'satuan', 'stok', 'status'],
  Memo: ['nomor_memo', 'tanggal_memo', 'kepada', 'nama_pembawa', 'isi_memo'],
  Operasional: ['tanggal', 'item', 'masuk', 'keluar', 'sisa'],
  Pembelian: ['tanggal_kirim', 'item', 'no_po', 'qty_kg', 'total_harga', 'keterangan_status'],
  Pengiriman: ['tanggal', 'no_surat_jalan', 'nama_barang', 'kepada', 'qty', 'status'],
  'Surat Jalan': ['no_surat_jalan', 'tanggal', 'kepada', 'nama_barang_1', 'qty_1'],
  Rekapan: ['nama_item', 'jumlah', 'bulan']
};

const currencyFieldNames = new Set([
  'harga',
  'total',
  'jumlah_bayar',
  'sisa_tagihan',
  'masuk',
  'keluar',
  'sisa',
  'total_harga',
  'jumlah'
]);

const isCurrencyField = (field) => currencyFieldNames.has(field.name);

const formatRupiahInput = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const numericValue = Number(value);
  if (!Number.isNaN(numericValue)) {
    return formatRupiah(numericValue).replace(/^Rp\s?/, 'Rp ');
  }
  const digits = parseCurrencyInput(value);
  return digits ? formatRupiah(Number(digits)) : '';
};

const filterAndSortDisplayData = (
  baseRoleData,
  formFields,
  searchQuery,
  statusFilter,
  statusFieldName,
  monthFilter,
  sortField,
  sortDirection
) => {
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filtered = baseRoleData.filter((item) => {
    const matchesSearch = !normalizedSearch || formFields.some((field) => {
      const value = item[field.name];
      return value !== null && value !== undefined && String(value).toLowerCase().includes(normalizedSearch);
    });

    const matchesStatus = !statusFilter || !statusFieldName || item[statusFieldName] === statusFilter;
    const matchesMonth = !monthFilter || item.bulan === monthFilter;

    return matchesSearch && matchesStatus && matchesMonth;
  });

  if (!sortField) return filtered;

  return [...filtered].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];

    if (aValue === bValue) return 0;
    if (aValue === null || aValue === undefined || aValue === '') return 1;
    if (bValue === null || bValue === undefined || bValue === '') return -1;

    const aNumber = Number(aValue);
    const bNumber = Number(bValue);
    const comparison = !Number.isNaN(aNumber) && !Number.isNaN(bNumber)
      ? aNumber - bNumber
      : String(aValue).localeCompare(String(bValue), 'id-ID', { numeric: true, sensitivity: 'base' });

    return sortDirection === 'asc' ? comparison : -comparison;
  });
};

const CUSTOM_COMPONENT_MENUS = new Set([
  'Dashboard',
  'Agile Scrum',
  'Bantuan',
  'Update Website',
  'Pengaturan',
  'Pengguna',
  'Master Data',
  'Portal Pelanggan',
  'Portal Mitra'
]);

const readInitialSession = () => {
  const token = localStorage.getItem('token');
  if (!token) return { role: 'customer', userEmail: '', profilePhoto: null };

  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    const decoded = JSON.parse(jsonPayload);
    const session = {
      role: decoded.role || 'customer',
      userEmail: decoded.email || 'User',
      profilePhoto: decoded.profilePhoto || null
    };
    localStorage.setItem('userEmail', session.userEmail);
    localStorage.setItem('profilePhoto', session.profilePhoto || '');
    return session;
  } catch {
    console.error('Invalid token format');
    return { role: 'customer', userEmail: '', profilePhoto: null };
  }
};

const getEndpoint = (menu) => {
  switch (menu) {
    case 'Customer': return 'customers';
    case 'Supplier': return 'suppliers';
    case 'Faktur': return 'faktur';
    case 'Produksi': return 'produksi';
    case 'Bahan Baku': return 'bahan-baku';
    case 'Detail Produksi': return 'detail-produksi';
    case 'Penerbitan': return 'penerbitan-faktur';
    case 'Pembelian': return 'pembelian-bahan';
    case 'Operasional': return 'operasional';
    case 'Pengiriman': return 'pengiriman';
    case 'Surat Jalan': return 'surat-jalan';
    case 'Memo': return 'memo';
    case 'Rekapan': return 'rekapan';
    case 'Trash': return 'trash';
    default: return 'rekapan';
  }
};

const getFormFields = (menu) => {
  switch (menu) {
    case 'Customer':
      return [
        { name: 'nama_customer', label: 'Nama Customer', type: 'text' },
        { name: 'alamat', label: 'Alamat', type: 'textarea' },
        { name: 'no_telp', label: 'No. Telp', type: 'text' },
        { name: 'email', label: 'Email', type: 'email' }
      ];
    case 'Supplier':
      return [
        { name: 'nama_supplier', label: 'Nama Supplier', type: 'text' },
        { name: 'alamat', label: 'Alamat', type: 'textarea' },
        { name: 'no_telp', label: 'No. Telp', type: 'text' },
        { name: 'kontak_person', label: 'Kontak Person', type: 'text' }
      ];
    case 'Faktur':
      return [
        { name: 'tanggal_terbit', label: 'Tanggal Terbit', type: 'date' },
        { name: 'customer', label: 'Customer', type: 'text' },
        { name: 'no_faktur', label: 'No Faktur (Otomatis)', type: 'text', readOnly: true },
        { name: 'item', label: 'Item', type: 'text' },
        { name: 'no_po', label: 'No PO', type: 'text' },
        { name: 'qty', label: 'Qty', type: 'number' },
        { name: 'harga', label: 'Harga', type: 'number' },
        { name: 'total', label: 'Total', type: 'number' },
        { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date' },
        { name: 'jumlah_bayar', label: 'Jumlah Bayar', type: 'number' },
        { name: 'sisa_tagihan', label: 'Sisa Tagihan', type: 'number', readOnly: true }
      ];
    case 'Penerbitan':
      return [
        { name: 'tanggal_terbit', label: 'Tanggal Terbit', type: 'date' },
        { name: 'customer', label: 'Customer', type: 'text' },
        { name: 'no_faktur', label: 'No Faktur (Otomatis)', type: 'text', readOnly: true },
        { name: 'item', label: 'Item', type: 'text' },
        { name: 'no_po', label: 'No PO', type: 'text' },
        { name: 'qty', label: 'Qty', type: 'number' },
        { name: 'harga', label: 'Harga', type: 'number' },
        { name: 'total', label: 'Total', type: 'number', readOnly: true },
        { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date' },
        { name: 'jumlah_bayar', label: 'Jumlah Bayar', type: 'number' }
      ];
    case 'Produksi':
      return [
        { name: 'kode_produksi', label: 'Kode Produksi', type: 'text' },
        { name: 'tanggal', label: 'Tanggal Produksi', type: 'date' },
        { name: 'id_produk', label: 'ID Produk', type: 'number' },
        { name: 'qty_target', label: 'Qty Target', type: 'number' },
        { name: 'qty_hasil', label: 'Qty Hasil', type: 'number' },
        { name: 'qty_reject', label: 'Qty Reject', type: 'number' },
        { name: 'operator', label: 'Operator', type: 'text' },
        { name: 'status', label: 'Status', type: 'select', options: ['', 'Pending', 'Diproses', 'Selesai', 'Reject'] },
        { name: 'keterangan', label: 'Catatan / Keterangan', type: 'textarea' }
      ];
    case 'Bahan Baku':
      return [
        { name: 'kode_bahan', label: 'Kode Bahan', type: 'text' },
        { name: 'nama_bahan', label: 'Nama Bahan', type: 'text' },
        { name: 'jenis_bahan', label: 'Jenis Bahan', type: 'text' },
        { name: 'warna', label: 'Warna', type: 'text' },
        { name: 'satuan', label: 'Satuan', type: 'text' },
        { name: 'stok', label: 'Stok', type: 'number' },
        { name: 'stok_minimum', label: 'Stok Minimum', type: 'number' },
        { name: 'harga', label: 'Harga', type: 'number' },
        { name: 'supplier', label: 'Supplier', type: 'text' },
        { name: 'status', label: 'Status', type: 'select', options: ['', 'Aktif', 'Habis', 'Tidak Aktif'] },
        { name: 'keterangan', label: 'Keterangan', type: 'textarea' }
      ];
    case 'Detail Produksi':
      return [
        { name: 'id_produksi', label: 'ID Produksi', type: 'number' },
        { name: 'kode_produksi', label: 'Kode Produksi', type: 'text' },
        { name: 'id_bahan_baku', label: 'ID Bahan Baku', type: 'number' },
        { name: 'nama_bahan', label: 'Nama Bahan', type: 'text' },
        { name: 'qty_pakai', label: 'Qty Pakai', type: 'number' },
        { name: 'satuan', label: 'Satuan', type: 'text' },
        { name: 'tanggal_pakai', label: 'Tanggal Pakai', type: 'date' },
        { name: 'operator', label: 'Operator', type: 'text' },
        { name: 'status', label: 'Status', type: 'select', options: ['', 'Diproses', 'Selesai', 'Batal'] },
        { name: 'keterangan', label: 'Keterangan', type: 'textarea' }
      ];
    case 'Memo':
      return [
        { name: 'nomor_memo', label: 'Nomor Memo', type: 'text' },
        { name: 'tanggal_memo', label: 'Tanggal Memo', type: 'date' },
        { name: 'kepada', label: 'Kepada', type: 'text' },
        { name: 'cc_kepada', label: 'CC Kepada', type: 'text' },
        { name: 'nama_pembawa', label: 'Nama Pembawa', type: 'text' },
        { name: 'no_mobil', label: 'No Mobil', type: 'text' },
        { name: 'jenis_mobil', label: 'Jenis Mobil', type: 'text' },
        { name: 'isi_memo', label: 'Isi Memo', type: 'textarea' },
        { name: 'rincian_barang', label: 'Rincian Barang', type: 'textarea' },
        { name: 'pengirim', label: 'Pengirim', type: 'text' }
      ];
    case 'Operasional':
      return [
        { name: 'tanggal', label: 'Tanggal', type: 'date' },
        { name: 'item', label: 'Item/Keterangan', type: 'text' },
        { name: 'masuk', label: 'Uang Masuk', type: 'number' },
        { name: 'keluar', label: 'Uang Keluar', type: 'number' },
        { name: 'sisa', label: 'Sisa Saldo', type: 'number', readOnly: true },
        { name: 'bulan', label: 'Bulan', type: 'select', options: ['', 'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'] }
      ];
    case 'Pembelian':
      return [
        { name: 'sumber_data', label: 'Sumber Data', type: 'text' },
        { name: 'bulan', label: 'Bulan', type: 'select', options: ['', 'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'] },
        { name: 'tanggal_kirim', label: 'Tanggal Kirim', type: 'date' },
        { name: 'item', label: 'Item/Bahan', type: 'text' },
        { name: 'warna', label: 'Warna', type: 'text' },
        { name: 'no_po', label: 'No PO', type: 'text' },
        { name: 'qty_kg', label: 'Berat (KG)', type: 'number' },
        { name: 'harga', label: 'Harga Satuan', type: 'number' },
        { name: 'total_harga', label: 'Total Harga (Otomatis)', type: 'number', readOnly: true },
        { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date' },
        { name: 'jumlah_bayar', label: 'Jumlah Bayar', type: 'number' },
        { name: 'keterangan_status', label: 'Keterangan Status', type: 'select', options: ['', 'Menunggu Konfirmasi', 'Diproses', 'Diterima', 'Ditolak', 'Selesai', 'Dibayar'] }
      ];
    case 'Pengiriman':
      return [
        { name: 'no_transaksi', label: 'No Transaksi', type: 'text' },
        { name: 'tanggal', label: 'Tanggal', type: 'date' },
        { name: 'no_surat_jalan', label: 'No Surat Jalan', type: 'text' },
        { name: 'nama_barang', label: 'Nama Barang', type: 'text' },
        { name: 'no_po', label: 'No PO', type: 'text' },
        { name: 'qty', label: 'Quantity', type: 'number' },
        { name: 'keterangan', label: 'Keterangan', type: 'textarea' },
        { name: 'kepada', label: 'Penerima', type: 'text' },
        { name: 'alamat', label: 'Alamat', type: 'textarea' },
        { name: 'no_kendaraan', label: 'No Kendaraan', type: 'text' },
        { name: 'sopir', label: 'Sopir', type: 'text' },
        { name: 'status', label: 'Status', type: 'select', options: ['', 'Diproses', 'Dalam Perjalanan', 'Sedang Terkirim', 'Terkirim', 'Gagal Terkirim'] }
      ];
    case 'Surat Jalan':
      return [
        { name: 'no_surat_jalan', label: 'No Surat Jalan', type: 'text' },
        { name: 'tanggal', label: 'Tanggal', type: 'date' },
        { name: 'kepada', label: 'Kepada', type: 'text' },
        { name: 'alamat_tujuan', label: 'Alamat Tujuan', type: 'textarea' },
        { name: 'no_kendaraan', label: 'No Kendaraan', type: 'text' },
        { name: 'nama_sopir', label: 'Nama Sopir', type: 'text' },
        { name: 'nama_barang_1', label: 'Nama Barang 1', type: 'text' },
        { name: 'qty_1', label: 'Quantity 1', type: 'number' },
        { name: 'satuan_1', label: 'Satuan 1', type: 'text' },
        { name: 'keterangan_1', label: 'Keterangan 1', type: 'textarea' }
      ];
    case 'Rekapan':
      return [
        { name: 'nama_item', label: 'Nama Item', type: 'text' },
        { name: 'jumlah', label: 'Jumlah Nominal', type: 'text' },
        { name: 'bulan', label: 'Bulan', type: 'select', options: ['', 'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'] }
      ];
    default: return [];
  }
};

const getRequiredFields = (menu) => {
  const fieldsByMenu = {
    Customer: ['nama_customer', 'no_telp'],
    Supplier: ['nama_supplier', 'no_telp'],
    Faktur: ['tanggal_terbit', 'customer', 'item', 'qty', 'harga'],
    Penerbitan: ['tanggal_terbit', 'customer', 'item', 'qty', 'harga'],
    Produksi: ['kode_produksi', 'tanggal', 'qty_target', 'operator', 'status'],
    'Bahan Baku': ['kode_bahan', 'nama_bahan', 'satuan', 'stok', 'status'],
    'Detail Produksi': ['kode_produksi', 'nama_bahan', 'qty_pakai', 'tanggal_pakai', 'operator', 'status'],
    Memo: ['nomor_memo', 'tanggal_memo', 'kepada', 'isi_memo'],
    Operasional: ['tanggal', 'item'],
    Pembelian: ['sumber_data', 'bulan', 'tanggal_kirim', 'item', 'no_po', 'qty_kg', 'harga', 'keterangan_status'],
    Pengiriman: ['tanggal', 'nama_barang', 'qty', 'kepada', 'status'],
    'Surat Jalan': ['no_surat_jalan', 'tanggal', 'kepada', 'nama_barang_1', 'qty_1'],
    Rekapan: ['nama_item', 'jumlah', 'bulan']
  };

  return fieldsByMenu[menu] || [];
};

const applyAutoCalculations = (menu, draft) => {
  const next = { ...draft };

  if (menu === 'Operasional') {
    next.sisa = (Number(next.masuk) || 0) - (Number(next.keluar) || 0);
  } else if (menu === 'Faktur') {
    next.sisa_tagihan = (Number(next.total) || 0) - (Number(next.jumlah_bayar) || 0);
  } else if (menu === 'Penerbitan') {
    next.total = (Number(next.qty) || 0) * (Number(next.harga) || 0);
  } else if (menu === 'Pembelian') {
    next.total_harga = (Number(next.qty_kg) || 0) * (Number(next.harga) || 0);
    if (next.tanggal_kirim) {
      const months = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
      const parsedDate = new Date(next.tanggal_kirim);
      if (!Number.isNaN(parsedDate.getTime())) {
        next.bulan = months[parsedDate.getMonth()];
      }
    }
  }

  return next;
};

function App() {
  const navigate = useNavigate();
  const [{ role, userEmail, profilePhoto }] = useState(() => readInitialSession());
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [openMenuGroups, setOpenMenuGroups] = useState({
    master: true,
    transaksi: true,
    pengiriman: false,
    laporan: false,
    dukungan: true,
    pengaturan: false
  });
  const [data, setData] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportMonth, setReportMonth] = useState('Semua');
  const [reportYear, setReportYear] = useState(new Date().getFullYear().toString());
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [editId, setEditId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [sortConfig, setSortConfig] = useState({ field: '', direction: 'asc' });
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('notifications');
    return saved ? JSON.parse(saved).map(normalizeNotification) : [];
  });
  const [toastNotifications, setToastNotifications] = useState([]);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);
  const [showTour, setShowTour] = useState(false);
  const [activeTourStep, setActiveTourStep] = useState(0);

  // States for Upload Excel
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadType, setUploadType] = useState('pembelian_bahan');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [previewHeaders, setPreviewHeaders] = useState([]);
  const [masterSummary, setMasterSummary] = useState({ customer: 0, supplier: 0, barang: 0 });
  const [masterSummaryLoading, setMasterSummaryLoading] = useState(false);
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);

  const printComponentRef = useRef();
  const pengirimanComponentRef = useRef();
  const operasionalComponentRef = useRef();
  const fakturComponentRef = useRef();
  const pembelianComponentRef = useRef();
  const memoComponentRef = useRef();
  const rekapanComponentRef = useRef();
  const reportComponentRef = useRef();
  const activeMenuRef = useRef(activeMenu);

  useEffect(() => {
    activeMenuRef.current = activeMenu;
  }, [activeMenu]);

  const addToast = useCallback(({ module, action = 'update', message }) => {
    const toast = { id: Date.now() + Math.random(), module: module || activeMenuRef.current, action, message, time: new Date(), read: true };
    setToastNotifications(prev => [toast, ...prev]);
    setTimeout(() => {
      setToastNotifications(prev => prev.filter(n => n.id !== toast.id));
    }, 5000);
  }, []);

  const resetMenuViewState = useCallback(() => {
    setSelectedItems([]);
    setIsSelectionMode(false);
    setSearchQuery('');
    setStatusFilter('');
    setMonthFilter('');
    setSortConfig({ field: '', direction: 'asc' });
    setFormErrors({});
    setShowAllColumns(false);
    setShowAdvancedFields(false);
  }, []);

  useEffect(() => {
    const syncViewport = () => {
      const isMobile = window.innerWidth <= 900;
      setIsMobileViewport(isMobile);
      if (isMobile) setIsSidebarOpen(false);
      if (!isMobile) setIsSidebarOpen(true);
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  const handleMenuSelect = (menu) => {
    if (menu !== activeMenu) {
      resetMenuViewState();
      if (CUSTOM_COMPONENT_MENUS.has(menu)) {
        setData([]);
        setLoading(false);
      } else {
        setLoading(true);
      }
    }
    setActiveMenu(menu);
    if (isMobileViewport) setIsSidebarOpen(false);
  };

  const startTour = () => {
    setActiveTourStep(0);
    setShowTour(true);
    if (isMobileViewport) setIsSidebarOpen(true);
  };

  const closeTour = () => {
    setShowTour(false);
    if (isMobileViewport) setIsSidebarOpen(false);
  };

  const nextTourStep = () => {
    if (activeTourStep >= tourSteps.length - 1) {
      closeTour();
      return;
    }
    setActiveTourStep(prev => prev + 1);
  };

  const previousTourStep = () => {
    setActiveTourStep(prev => Math.max(prev - 1, 0));
  };

  const handlePrint = (item) => {
    if (printComponentRef.current) {
      printComponentRef.current.downloadPDF(item);
    }
  };

  const handlePrintPengiriman = (item) => {
    if (pengirimanComponentRef.current) {
      pengirimanComponentRef.current.downloadPDF(item);
    }
  };

  const handlePrintOperasional = (item) => {
    if (operasionalComponentRef.current) {
      operasionalComponentRef.current.downloadPDF(item);
    }
  };

  const handlePrintFaktur = (item) => {
    if (fakturComponentRef.current) {
      fakturComponentRef.current.downloadPDF(item);
    }
  };

  const handlePrintPembelian = (item) => {
    if (pembelianComponentRef.current) {
      pembelianComponentRef.current.downloadPDF(item);
    }
  };

  const handlePrintMemo = (item) => {
    if (memoComponentRef.current) {
      memoComponentRef.current.downloadPDF(item);
    }
  };

  const handlePrintRekapan = (item) => {
    if (rekapanComponentRef.current) {
      rekapanComponentRef.current.downloadPDF(item);
    }
  };

  const handleGenerateReport = () => {
    let filteredData = [...data];
    const monthNames = ['', 'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
    
    if (reportMonth !== 'Semua') {
      const monthIndex = monthNames.indexOf(reportMonth);
      filteredData = filteredData.filter(item => {
        // Jika ada field 'bulan' spesifik
        if (item.bulan) {
          return item.bulan.toUpperCase() === reportMonth.toUpperCase();
        }
        // Cek field tanggal
        const dateStr = item.tanggal || item.tanggal_terbit || item.tanggal_memo || item.tanggal_kirim || item.tanggal_bayar;
        if (dateStr) {
          const itemDate = new Date(dateStr);
          return itemDate.getMonth() + 1 === monthIndex;
        }
        return true; // Jika tidak ada tanggal, abaikan filter bulan
      });
    }

    if (reportYear && reportYear.trim() !== '') {
      filteredData = filteredData.filter(item => {
        const dateStr = item.tanggal || item.tanggal_terbit || item.tanggal_memo || item.tanggal_kirim || item.tanggal_bayar;
        if (dateStr) {
           const itemDate = new Date(dateStr);
           return itemDate.getFullYear().toString() === reportYear.trim();
        }
        return true;
      });
    }

    if (filteredData.length === 0) {
      addToast({ module: 'Laporan', action: 'delete', message: 'Tidak ada data untuk periode tersebut.' });
      return;
    }

    const periodStr = reportMonth === 'Semua' ? `Tahun ${reportYear}` : `Bulan ${reportMonth} ${reportYear}`;
    
    if (reportComponentRef.current) {
      reportComponentRef.current.downloadPDF({
        data: filteredData,
        menu: activeMenu,
        fields: getFormFields(activeMenu),
        period: periodStr
      });
    }
    setShowReportModal(false);
  };

  // Theme state: default to light, or read from localStorage
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const toggleMenuGroup = (groupId) => {
    setOpenMenuGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const fetchData = useCallback(async () => {
    // Menu dengan komponen/API khusus tidak perlu mengambil data tabel generik
    if (CUSTOM_COMPONENT_MENUS.has(activeMenu)) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const endpoint = getEndpoint(activeMenu);
      const response = await api.get(`/${endpoint}`);
      setData(Array.isArray(response.data) ? response.data : response.data?.data || []);
    } catch (error) {
      console.error("Gagal ambil data:", error);
      setData([]);
    }
    setLoading(false);
  }, [activeMenu]);

  const formatDeletedAt = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID');
  };

  const formatTrashPreview = (value) => {
    if (value === null || value === undefined || value === '') return '-';

    const preview = typeof value === 'string' ? value : JSON.stringify(value);
    if (!preview) return '-';

    return preview.length > 50 ? `${preview.substring(0, 50)}...` : preview;
  };

  useEffect(() => {
    if (activeMenu !== 'Master Data' || role !== 'admin') return;

    const fetchMasterSummary = async () => {
      setMasterSummaryLoading(true);
      try {
        const responses = await Promise.all(masterDataModules.map(module => api.get(`/${module.endpoint}`)));
        const nextSummary = responses.reduce((summary, response, index) => {
          const payload = Array.isArray(response.data) ? response.data : response.data?.data || [];
          summary[masterDataModules[index].key] = payload.length;
          return summary;
        }, {});
        setMasterSummary(prev => ({ ...prev, ...nextSummary }));
      } catch {
        addToast({ module: 'Master Data', action: 'delete', message: 'Gagal memuat ringkasan master data.' });
      } finally {
        setMasterSummaryLoading(false);
      }
    };

    fetchMasterSummary();
  }, [activeMenu, role, addToast]);

  // Simpan notifikasi ke localStorage setiap kali ada perubahan
  useEffect(() => {
    // Kita batasi hanya menyimpan 50 notifikasi terbaru agar localStorage tidak penuh
    localStorage.setItem('notifications', JSON.stringify(notifications.slice(0, 50)));
  }, [notifications]);

  useEffect(() => {
    const loadNotifications = async () => {
      if (role !== 'admin') return;

      try {
        const response = await api.get('/notifications');
        if (Array.isArray(response.data)) {
          setNotifications(response.data.map(normalizeNotification));
        }
      } catch {
        console.warn('Gagal memuat notifikasi dari server, memakai cache lokal.');
      }
    };

    loadNotifications();
  }, [role]);

  // Efek untuk koneksi real-time dengan Socket.IO
  useEffect(() => {
    // Gunakan baseURL dari konfigurasi API agar tidak terpaku pada localhost
    const backendUrl = api.defaults.baseURL ? api.defaults.baseURL.replace('/api', '') : window.location.origin;
    const socket = io(backendUrl);

    socket.on('connect', () => {
      console.log('Terhubung ke server notifikasi real-time');
    });

    socket.on('data_update', (notification) => {
      console.log('Notifikasi baru diterima:', notification);

      // --- FILTER NOTIFIKASI BERDASARKAN ROLE ---
      const sRole = notification.senderRole || 'system';
      
      // Jika notifikasi dari system (seperti cron job), hanya admin yang melihatnya
      if (sRole === 'system') {
        if (role !== 'admin') return;
      } else {
        // Aturan: "Admin hanya admin, customer hanya customer, supplier hanya supplier"
        const isAdminGroup = role === 'admin';
        const isSenderAdminGroup = sRole === 'admin';
        
        if (isAdminGroup && !isSenderAdminGroup) return;
        if (role === 'customer' && sRole !== 'customer') return;
        if (role === 'supplier' && sRole !== 'supplier') return;
      }

      // Tambahkan notifikasi ke daftar dengan ID unik
      const newNotification = normalizeNotification({ ...notification, read: false, time: notification.createdAt || new Date() });
      setNotifications(prev => [newNotification, ...prev]);

      // Tambahkan ke daftar toast
      setToastNotifications(prev => [newNotification, ...prev]);

      // Play notification sound for Admin when new data is created
      if (role === 'admin' && notification.action === 'create') {
        const isMuted = localStorage.getItem('notifMuted') === 'true';
        const volume = parseInt(localStorage.getItem('notifVolume') || '100');
        const soundType = localStorage.getItem('notifSoundType') || 'default';

        if (!isMuted) {
          const soundUrls = {
            'default': 'https://assets.mixkit.co/active_storage/sfx/2357/2357-preview.mp3',
            'alert': 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3',
            'chime': 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3'
          };

          const sound = new Audio(soundUrls[soundType] || soundUrls['default']);
          sound.volume = volume / 100;
          sound.play().catch(() => console.log("Audio play deferred until user interaction."));
        }
      }

      // Hapus toast secara otomatis setelah 5 detik
      setTimeout(() => {
        setToastNotifications(prev => prev.filter(n => n.id !== newNotification.id));
      }, 5000);

      // Otomatis refresh data jika modul yang aktif sedang diupdate
      if (notification.module === activeMenu) {
        fetchData();
      }
    });

    // Cleanup saat komponen di-unmount
    return () => socket.disconnect();
  }, [activeMenu, role, fetchData]);

  useEffect(() => {
    if (CUSTOM_COMPONENT_MENUS.has(activeMenu)) return;

    let cancelled = false;
    const endpoint = getEndpoint(activeMenu);
    api.get(`/${endpoint}`)
      .then((response) => {
        if (!cancelled) {
          setData(Array.isArray(response.data) ? response.data : response.data?.data || []);
        }
      })
      .catch((error) => {
        console.error("Gagal ambil data:", error);
        if (!cancelled) setData([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeMenu]);

  const validateForm = () => {
    const errors = {};
    const fields = getFormFields(activeMenu);
    const requiredFields = getRequiredFields(activeMenu);

    requiredFields.forEach((fieldName) => {
      const field = fields.find(item => item.name === fieldName);
      const value = formData[fieldName];
      if (value === undefined || value === null || String(value).trim() === '') {
        errors[fieldName] = `${field?.label || fieldName} wajib diisi.`;
      }
    });

    fields.forEach((field) => {
      const value = formData[field.name];
      if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors[field.name] = 'Format email belum valid.';
      }

      if (field.type === 'number' && value !== undefined && value !== null && value !== '') {
        const numericValue = Number(value);
        if (Number.isNaN(numericValue)) {
          errors[field.name] = `${field.label} harus berupa angka.`;
        } else if (numericValue < 0) {
          errors[field.name] = `${field.label} tidak boleh kurang dari 0.`;
        }
      }
    });

    const startDate = formData.tanggal || formData.tanggal_terbit || formData.tanggal_kirim;
    if (startDate && formData.tanggal_bayar && new Date(formData.tanggal_bayar) < new Date(startDate)) {
      errors.tanggal_bayar = 'Tanggal bayar tidak boleh sebelum tanggal utama.';
    }

    if (activeMenu === 'Pembelian' && formData.keterangan_status === 'Dibayar' && (Number(formData.jumlah_bayar) || 0) <= 0) {
      errors.jumlah_bayar = 'Isi jumlah bayar sebelum memilih status Dibayar.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return;
    const totalSelected = selectedItems.length;
    setConfirmDialog({
      title: 'Hapus Data Terpilih',
      message: `Anda akan menghapus ${totalSelected} data dari modul ${activeMenu}. Data akan dipindahkan ke Trash jika modul mendukungnya.`,
      confirmLabel: 'Hapus Data',
      tone: 'danger',
      onConfirm: async () => {
        setLoading(true);
        try {
          const endpoint = getEndpoint(activeMenu);
          await Promise.all(selectedItems.map(id => api.delete(`/${endpoint}/${id}`)));
          addToast({ action: 'delete', message: `${totalSelected} data berhasil dihapus.` });
          setSelectedItems([]);
          fetchData();
        } catch {
          addToast({ action: 'delete', message: 'Beberapa data mungkin gagal dihapus. Cek koneksi backend.' });
          fetchData();
        } finally {
          setLoading(false);
        }
      }
    });
  };


  const handlePrintSelected = () => {
    const selectedDataObjects = data.filter(item => selectedItems.includes(item.id));
    if (selectedDataObjects.length === 0) return;
    
    if (reportComponentRef.current) {
      reportComponentRef.current.downloadPDF({
        data: selectedDataObjects,
        menu: activeMenu,
        fields: getFormFields(activeMenu),
        period: "Data Terpilih Custom"
      });
    }
    setIsSelectionMode(false);
    setSelectedItems([]);
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setFormData(applyAutoCalculations(activeMenu, item));
    setFormErrors({});
    setShowAdvancedFields(false);
    setShowModal(true);
  };

  const handleQuickCreate = (menu) => {
    if (menu !== activeMenu) {
      resetMenuViewState();
      if (CUSTOM_COMPONENT_MENUS.has(menu)) {
        setData([]);
        setLoading(false);
      } else {
        setLoading(true);
      }
    }
    setActiveMenu(menu);
    setEditId(null);
    setFormData({});
    setFormErrors({});
    setShowAdvancedFields(false);
    setShowModal(true);
  };

  const handleLogoutRequest = () => {
    setConfirmDialog({
      title: 'Keluar dari BPS System',
      message: 'Sesi Anda akan diakhiri dan Anda perlu login kembali untuk membuka dashboard.',
      confirmLabel: 'Logout',
      tone: 'danger',
      icon: 'logout',
      onConfirm: async () => {
        localStorage.removeItem('token');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('profilePhoto');
        navigate('/login');
      }
    });
  };

  const handleDelete = async (id) => {
    setConfirmDialog({
      title: `Hapus Data ${activeMenu}`,
      message: 'Data ini akan dihapus dari tabel aktif dan dipindahkan ke Trash jika modul mendukungnya.',
      confirmLabel: 'Hapus',
      tone: 'danger',
      onConfirm: async () => {
        try {
          const endpoint = getEndpoint(activeMenu);
          await api.delete(`/${endpoint}/${id}`);
          addToast({ action: 'delete', message: 'Data berhasil dihapus.' });
          fetchData();
        } catch (error) {
          addToast({ action: 'delete', message: error.response?.data?.message || 'Gagal menghapus data.' });
        }
      }
    });
  };

  const handleRestoreTrash = (item) => {
    setConfirmDialog({
      title: 'Restore Data Trash',
      message: `Data ${item.module_name || 'terpilih'} dengan original ID ${item.original_id || '-'} akan dikembalikan ke modul asal.`,
      confirmLabel: 'Restore',
      tone: 'success',
      icon: 'restore',
      onConfirm: async () => {
        try {
          await api.post(`/trash/${item.id}/restore`);
          addToast({ module: 'Trash', action: 'create', message: 'Data berhasil direstore.' });
          fetchData();
        } catch (error) {
          addToast({ module: 'Trash', action: 'delete', message: error.response?.data?.message || 'Gagal restore data.' });
        }
      }
    });
  };

  const handlePermanentDeleteTrash = (item) => {
    setConfirmDialog({
      title: 'Hapus Permanen',
      message: `Data ${item.module_name || 'terpilih'} dengan original ID ${item.original_id || '-'} akan dihapus permanen dan tidak bisa dikembalikan.`,
      confirmLabel: 'Hapus Permanen',
      tone: 'danger',
      onConfirm: async () => {
        try {
          await api.delete(`/trash/${item.id}`);
          addToast({ module: 'Trash', action: 'delete', message: 'Data berhasil dihapus permanen.' });
          fetchData();
        } catch (error) {
          addToast({ module: 'Trash', action: 'delete', message: error.response?.data?.message || 'Gagal hapus permanen.' });
        }
      }
    });
  };

  const handleConfirmDeliveryReceived = (item) => {
    setConfirmDialog({
      title: 'Konfirmasi Terima Barang',
      message: `Pastikan barang untuk ${item.no_po || item.no_surat_jalan || `pengiriman #${item.id}`} sudah Anda terima. Status pengiriman akan diubah menjadi Terkirim.`,
      confirmLabel: 'Sudah Diterima',
      tone: 'success',
      icon: 'confirm',
      onConfirm: async () => {
        try {
          await api.put(`/pengiriman/${item.id}`, { status: 'Terkirim' });
          addToast({ module: 'Pengiriman', action: 'update', message: 'Pengiriman berhasil dikonfirmasi diterima.' });
          fetchData();
        } catch (error) {
          addToast({ module: 'Pengiriman', action: 'delete', message: error.response?.data?.message || 'Gagal melakukan konfirmasi.' });
        }
      }
    });
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog?.onConfirm) return;
    setConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const updateLocalNotification = (id, updater) => {
    setNotifications(prev => prev.map(notif => (notif.id === id ? updater(notif) : notif)));
  };

  const handleDeleteNotification = async (id) => {
    const target = notifications.find(notif => notif.id === id);
    if (target?.fromBackend) {
      try {
        await api.delete(`/notifications/${id}`);
      } catch {
        console.warn('Gagal hapus notifikasi di server, lanjut hapus lokal.');
      }
    }
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  };

  const handleToggleNotificationRead = async (id) => {
    const target = notifications.find(notif => notif.id === id);
    if (!target) return;

    const nextRead = !target.read;

    if (target.fromBackend) {
      try {
        await api.put(`/notifications/${id}/${nextRead ? 'read' : 'unread'}`);
      } catch {
        console.warn('Gagal sinkron status notifikasi ke server, lanjut lokal.');
      }
    }

    updateLocalNotification(id, (notif) => ({ ...notif, read: nextRead }));
  };

  const handleClearNotifications = async () => {
    try {
      await api.delete('/notifications');
    } catch {
      console.warn('Gagal kosongkan notifikasi di server, lanjut hapus lokal.');
    }
    setNotifications([]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      addToast({ action: 'delete', message: 'Periksa kembali field yang ditandai sebelum menyimpan.' });
      return;
    }

    try {
      const endpoint = getEndpoint(activeMenu);
      // Bersihkan data dari field metadata agar tidak error di database
      const cleanData = { ...formData };
      delete cleanData.id;
      delete cleanData.createdAt;
      delete cleanData.updatedAt;

      if (editId) {
        await api.put(`/${endpoint}/${editId}`, cleanData);
      } else {
        await api.post(`/${endpoint}`, cleanData);
      }
      setShowModal(false);
      setFormData({});
      setFormErrors({});
      setEditId(null);
      addToast({ action: editId ? 'update' : 'create', message: editId ? 'Data berhasil diperbarui.' : 'Data baru berhasil disimpan.' });
      fetchData(); 
    } catch (error) {
      console.error("Save Error:", error);
      const serverMsg = error.response?.data?.message || 'Gagal simpan data. Cek koneksi backend.';
      const validationErrors = error.response?.data?.errors;
      if (validationErrors && Array.isArray(validationErrors) && validationErrors.length > 0) {
        const joined = validationErrors.join('; ');
        setFormErrors(prev => ({ ...prev, _server: joined }));
        addToast({ action: 'delete', message: `${serverMsg}: ${joined}` });
      } else {
        addToast({ action: 'delete', message: serverMsg });
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      addToast({ module: 'Upload Excel', action: 'delete', message: 'Silakan pilih file Excel terlebih dahulu.' });
      return;
    }

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('type', uploadType);
    
    setUploading(true);
    setUploadResult(null);
    
    try {
      // BIARKAN KOSONG: Axios dan browser akan otomatis mengatur Content-Type beserta 'boundary'.
      // Jika diatur manual, file gagal dibaca oleh backend dan memicu Network Error.
      const response = await api.post('/upload-excel', formData);
      setUploadResult({ type: 'success', data: response.data });
      addToast({ module: 'Upload Excel', action: 'create', message: response.data.message || 'Data Excel berhasil diproses.' });
      setUploadFile(null);
      setPreviewData(null);
      setPreviewHeaders([]);
      // Reset input file (uncontrolled) 
      const fileInput = document.getElementById('excel-file-input');
      if (fileInput) fileInput.value = '';
    } catch (error) {
      console.error(error);
      setUploadResult({ type: 'error', message: error.response?.data?.message || error.message });
      addToast({ module: 'Upload Excel', action: 'delete', message: error.response?.data?.message || 'Gagal memproses file Excel.' });
    }
    setUploading(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setUploadFile(file);
    setPreviewData(null);
    setPreviewHeaders([]);
    setUploadResult(null);

    if (file) {
      const allowedExtensions = ['.xlsx', '.xls'];
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      if (!allowedExtensions.includes(fileExtension)) {
        addToast({ module: 'Upload Excel', action: 'delete', message: 'Format file tidak valid. Gunakan .xlsx atau .xls.' });
        setUploadFile(null);
        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const arrayBuffer = evt.target.result;
          const wb = XLSX.read(arrayBuffer, { type: 'array' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          // Gunakan range 3 (baris ke-4) agar format data mirip dengan setelan backend
          const data = XLSX.utils.sheet_to_json(ws, { header: 1, range: 3 }); 
          
          if (data.length > 0) {
              setPreviewHeaders(data[0] || []);
              setPreviewData(data.slice(1, 6)); // Ambil maksimal 5 baris pertama untuk preview
          }
        } catch (error) {
          console.error("Error parsing Excel:", error);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // Logika Filter Data khusus untuk Role Customer & Supplier
  const baseRoleData = useMemo(() => {
    const searchStr = userEmail?.split('@')[0].toLowerCase();
    const fullEmail = userEmail?.toLowerCase();

    // Filter untuk Customer
    if (role === 'customer') {
      if (activeMenu === 'Pengiriman') {
        return data.filter(item =>
          item.kepada?.toLowerCase().includes(searchStr) ||
          item.alamat?.toLowerCase().includes(searchStr) ||
          item.kepada?.toLowerCase().includes(fullEmail)
        );
      }
      if (activeMenu === 'Faktur' || activeMenu === 'Penerbitan') {
        return data.filter(item =>
          item.customer?.toLowerCase().includes(searchStr) ||
          item.customer?.toLowerCase().includes(fullEmail)
        );
      }
      if (activeMenu === 'Surat Jalan') {
        return data.filter(item =>
          item.kepada?.toLowerCase().includes(searchStr) ||
          item.kepada?.toLowerCase().includes(fullEmail) ||
          item.alamat_tujuan?.toLowerCase().includes(searchStr)
        );
      }
    }

    // Filter untuk Supplier
    if (role === 'supplier') {
      if (activeMenu === 'Pembelian') {
        return data.filter(item =>
          item.sumber_data?.toLowerCase().includes(fullEmail) ||
          item.sumber_data?.toLowerCase().includes(searchStr)
        );
      }
    }

    return data;
  }, [activeMenu, data, role, userEmail]);

  const formFields = useMemo(() => getFormFields(activeMenu), [activeMenu]);
  const priorityFieldNames = priorityFieldsByMenu[activeMenu] || formFields.slice(0, 5).map(field => field.name);
  const priorityFieldSet = new Set(priorityFieldNames);
  const visibleTableFields = showAllColumns
    ? formFields
    : formFields.filter(field => priorityFieldSet.has(field.name));
  const primaryFormFields = formFields.filter(field => priorityFieldSet.has(field.name) || getRequiredFields(activeMenu).includes(field.name));
  const advancedFormFields = formFields.filter(field => !primaryFormFields.some(primaryField => primaryField.name === field.name));
  const statusField = useMemo(() => formFields.find(field => field.name.includes('status')), [formFields]);
  const statusFieldName = statusField ? statusField.name : '';
  const sortField = sortConfig.field;
  const sortDirection = sortConfig.direction;
  const hasMonthField = formFields.some(field => field.name === 'bulan');
  const statusOptions = statusField
    ? [...new Set([...(statusField.options || []), ...baseRoleData.map(item => item[statusField.name])].filter(Boolean))]
    : [];

  const displayData = useMemo(
    () => filterAndSortDisplayData(
      baseRoleData,
      formFields,
      searchQuery,
      statusFilter,
      statusFieldName,
      monthFilter,
      sortField,
      sortDirection
    ),
    [baseRoleData, formFields, monthFilter, searchQuery, sortDirection, sortField, statusFieldName, statusFilter]
  );

  const handleSort = (fieldName) => {
    setSortConfig(prev => ({
      field: fieldName,
      direction: prev.field === fieldName && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedItems(displayData.map(item => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelect = (e, id) => {
    if (e.target.checked) {
      setSelectedItems(prev => [...prev, id]);
    } else {
      setSelectedItems(prev => prev.filter(itemId => itemId !== id));
    }
  };

  const renderFormField = (field) => (
    <div key={field.name} className={`form-group ${field.type === 'textarea' ? 'full-width' : ''}`}>
      <label className="form-label">
        {field.label}
        {getRequiredFields(activeMenu).includes(field.name) && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      {field.type === 'textarea' ? (
        <textarea
          className={`form-control ${formErrors[field.name] ? 'error' : ''}`}
          placeholder={`Tuliskan ${field.label.toLowerCase()} di sini...`}
          value={formData[field.name] || ''}
          onChange={(e) => {
            setFormData(prev => applyAutoCalculations(activeMenu, { ...prev, [field.name]: e.target.value }));
            setFormErrors(prev => ({ ...prev, [field.name]: '' }));
          }}
        />
      ) : field.type === 'select' ? (
        <select
          className={`form-control ${formErrors[field.name] ? 'error' : ''}`}
          value={formData[field.name] || ''}
          onChange={(e) => {
            setFormData(prev => applyAutoCalculations(activeMenu, { ...prev, [field.name]: e.target.value }));
            setFormErrors(prev => ({ ...prev, [field.name]: '' }));
          }}
        >
          {(() => {
            const options = field.options || [];
            const currentValue = formData[field.name] || '';
            const visibleOptions = currentValue && !options.includes(currentValue)
              ? [currentValue, ...options]
              : options;

            return visibleOptions.map((opt, idx) => (
              <option key={idx} value={opt}>{opt || `-- Pilih ${field.label} --`}</option>
            ));
          })()}
        </select>
      ) : isCurrencyField(field) ? (
        <input
          type="text"
          inputMode="numeric"
          className={`form-control ${formErrors[field.name] ? 'error' : ''}`}
          placeholder="Rp 0"
          value={formatRupiahInput(formData[field.name])}
          onChange={(e) => {
            setFormData(prev => applyAutoCalculations(activeMenu, { ...prev, [field.name]: parseCurrencyInput(e.target.value) }));
            setFormErrors(prev => ({ ...prev, [field.name]: '' }));
          }}
          readOnly={field.readOnly}
          style={field.readOnly ? { background: 'var(--bg-secondary)', cursor: 'not-allowed' } : {}}
        />
      ) : (
        <input
          type={field.type}
          className={`form-control ${formErrors[field.name] ? 'error' : ''}`}
          placeholder={`Masukkan ${field.label.toLowerCase()}...`}
          value={formData[field.name] || ''}
          onChange={(e) => {
            setFormData(prev => applyAutoCalculations(activeMenu, { ...prev, [field.name]: e.target.value }));
            setFormErrors(prev => ({ ...prev, [field.name]: '' }));
          }}
          readOnly={field.readOnly}
          style={field.readOnly ? { background: 'var(--bg-secondary)', cursor: 'not-allowed' } : {}}
        />
      )}
      {formErrors[field.name] && <div className="field-error">{formErrors[field.name]}</div>}
    </div>
  );

  const currentTourStep = tourSteps[activeTourStep];

  return (
    <div className={`app-container ${theme}`}>
      {/* GLOBAL CSS */}
      <style>{`
        :root {
          /* Light Mode - Premium & Clean */
          --bg-body: #f1f5f9;
          --text-main: #334155;
          --text-muted: #64748b;
          --text-strong: #0f172a;
          
          --bg-card: rgba(255, 255, 255, 0.7);
          --border-card: rgba(255, 255, 255, 0.5);
          --bg-topbar: rgba(255, 255, 255, 0.6);
          
          --bg-th: rgba(241, 245, 249, 0.8);
          --text-th: #475569;
          --border-td: rgba(226, 232, 240, 0.6);
          --bg-hover-tr: rgba(248, 250, 252, 0.8);
          
          --bg-badge: rgba(99, 102, 241, 0.1);
          --text-badge: #4f46e5;
          
          --bg-modal: rgba(255, 255, 255, 0.9);
          --bg-input: rgba(255, 255, 255, 0.8);
          --border-input: #cbd5e1;
          --text-input: #0f172a;
          
          --primary: #4f46e5;
          --primary-hover: #4338ca;
          
          --bg-secondary: rgba(241, 245, 249, 0.8);
          --text-secondary: #475569;
          --bg-secondary-hover: rgba(226, 232, 240, 0.9);
          
          /* Sidebar Light Mode */
          --sidebar-bg: rgba(255, 255, 255, 0.6);
          --sidebar-text: #475569;
          --sidebar-active: rgba(238, 242, 255, 0.8);
          --sidebar-hover: rgba(248, 250, 252, 0.8);
          --sidebar-accent: #4f46e5;
          
          --shadow-sm: 0 2px 8px -2px rgba(0, 0, 0, 0.05);
          --shadow-md: 0 8px 24px -4px rgba(0, 0, 0, 0.05), 0 4px 12px -2px rgba(0, 0, 0, 0.03);
          --shadow-lg: 0 16px 32px -8px rgba(0, 0, 0, 0.08), 0 8px 16px -4px rgba(0, 0, 0, 0.04);
          
          --modal-overlay: rgba(15, 23, 42, 0.4);
          --border-modal: rgba(255, 255, 255, 0.6);
          --bg-modal-footer: rgba(248, 250, 252, 0.8);
          
          /* Chart Colors */
          --chart-grid: #e2e8f0;
          --chart-text: #64748b;
          --accent: #8b5cf6;
          --accent-soft: rgba(99, 102, 241, 0.14);
          --bg-surface: rgba(255, 255, 255, 0.72);
          --shadow-inner: inset 0 1px 0 rgba(255,255,255,0.65);
        }

        .dark {
          /* Dark Mode - Midnight Elegance */
          --bg-body: #020617;
          --text-main: #94a3b8;
          --accent: #818cf8;
          --accent-soft: rgba(99, 102, 241, 0.16);
          --bg-surface: rgba(15, 23, 42, 0.64);
          --shadow-inner: inset 0 1px 0 rgba(255,255,255,0.08);
          --text-muted: #64748b;
          --text-strong: #f8fafc;
          
          --bg-card: rgba(15, 23, 42, 0.5);
          --border-card: rgba(51, 65, 85, 0.4);
          --bg-topbar: rgba(2, 6, 23, 0.5);
          
          --bg-th: rgba(15, 23, 42, 0.8);
          --text-th: #94a3b8;
          --border-td: rgba(51, 65, 85, 0.3);
          --bg-hover-tr: rgba(30, 41, 59, 0.5);
          
          --bg-badge: rgba(99, 102, 241, 0.15);
          --text-badge: #818cf8;
          
          --bg-modal: rgba(15, 23, 42, 0.85);
          --bg-input: rgba(2, 6, 23, 0.5);
          --border-input: rgba(51, 65, 85, 0.8);
          --text-input: #f8fafc;
          
          --primary: #6366f1;
          --primary-hover: #818cf8;
          
          --bg-secondary: rgba(30, 41, 59, 0.6);
          --text-secondary: #94a3b8;
          --bg-secondary-hover: rgba(51, 65, 85, 0.8);
          
          /* Sidebar Dark Mode */
          --sidebar-bg: rgba(2, 6, 23, 0.6);
          --sidebar-text: #94a3b8;
          --sidebar-active: rgba(30, 41, 59, 0.8);
          --sidebar-hover: rgba(15, 23, 42, 0.8);
          --sidebar-accent: #6366f1;
          
          --shadow-sm: 0 4px 12px 0 rgba(0, 0, 0, 0.6);
          --shadow-md: 0 12px 28px -4px rgba(0, 0, 0, 0.7), 0 8px 16px -4px rgba(0, 0, 0, 0.5);
          --shadow-lg: 0 24px 48px -12px rgba(0, 0, 0, 0.8), 0 12px 24px -6px rgba(0, 0, 0, 0.6);
          
          --modal-overlay: rgba(0, 0, 0, 0.8);
          --border-modal: rgba(51, 65, 85, 0.5);
          --bg-modal-footer: rgba(2, 6, 23, 0.8);
          
          /* Chart Colors */
          --chart-grid: #1e293b;
          --chart-text: #64748b;
        }

        * { box-sizing: border-box; }
        
        /* Scrollbar Profesional */
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.5); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(148, 163, 184, 0.8); }
        .dark ::-webkit-scrollbar-thumb { background: rgba(71, 85, 105, 0.6); }
        .dark ::-webkit-scrollbar-thumb:hover { background: rgba(71, 85, 105, 0.9); }

        body { margin: 0; font-family: 'Inter', system-ui, -apple-system, sans-serif; background: var(--bg-body); background-image: radial-gradient(circle at top left, rgba(99, 102, 241, 0.16), transparent 520px), radial-gradient(circle at bottom right, rgba(168, 85, 247, 0.14), transparent 620px), linear-gradient(180deg, var(--bg-body) 0%, var(--bg-body) 100%); background-attachment: fixed; color: var(--text-main); transition: background 0.4s ease, color 0.4s ease; min-height: 100vh; }
        .dark body { background-image: radial-gradient(circle at top left, rgba(99, 102, 241, 0.12), transparent 520px), radial-gradient(circle at bottom right, rgba(168, 85, 247, 0.07), transparent 620px), linear-gradient(180deg, var(--bg-body) 0%, var(--bg-body) 100%); }
        
        .app-container { display: flex; min-height: 100vh; max-width: 100vw; overflow-x: hidden; background: transparent; transition: background 0.3s ease; }
        .tour-highlight { position: relative; z-index: 65; box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.22), 0 0 0 9999px rgba(15, 23, 42, 0.46) !important; }
        .tour-card { position: fixed; right: 28px; bottom: 28px; z-index: 80; width: min(360px, calc(100vw - 32px)); background: var(--bg-modal); border: 1px solid var(--border-card); border-radius: 18px; box-shadow: var(--shadow-lg); padding: 20px; backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); }
        .tour-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
        .tour-card h3 { margin: 0; color: var(--text-strong); font-size: 1.05rem; font-weight: 800; }
        .tour-card p { margin: 0; color: var(--text-main); line-height: 1.6; font-size: 0.9rem; }
        .tour-step-counter { color: var(--text-muted); font-size: 0.78rem; font-weight: 800; text-transform: uppercase; white-space: nowrap; }
        .tour-actions { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 18px; }
        .tour-actions-group { display: flex; gap: 8px; align-items: center; }
        .master-summary-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; margin-bottom: 18px; }
        .master-summary-card { padding: 22px; border-radius: 18px; background: var(--bg-card); border: 1px solid var(--border-card); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 16px; min-height: 180px; }
        .master-summary-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; }
        .master-summary-icon { width: 44px; height: 44px; border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0; }
        .master-summary-label { margin: 0; color: var(--text-muted); font-size: 0.82rem; font-weight: 800; text-transform: uppercase; }
        .master-summary-value { margin: 6px 0 0; color: var(--text-strong); font-size: 2rem; font-weight: 900; line-height: 1; }
        .master-summary-note { margin: 0; color: var(--text-main); line-height: 1.55; font-size: 0.9rem; flex: 1; }
        
        .sidebar-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.52); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: none; z-index: 35; opacity: 0; pointer-events: none; transition: opacity 0.25s ease; }
        .sidebar-backdrop.visible { opacity: 1; pointer-events: auto; }
        .sidebar { width: 280px; background: var(--sidebar-bg); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); color: var(--sidebar-text); position: fixed; height: 100vh; overflow-y: auto; transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1); z-index: 40; border-right: 1px solid var(--border-card); left: 0; }
        .sidebar.closed { transform: translateX(-100%); }
        .sidebar-logo { padding: 24px 22px; color: var(--text-strong); font-weight: 700; font-size: 1rem; letter-spacing: 0.3px; border-bottom: 1px solid rgba(255,255,255,0.18); margin-bottom: 18px; display: flex; align-items: center; gap: 14px; transition: transform 0.3s ease, background 0.3s ease; background: linear-gradient(180deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04)); border-radius: 0 0 24px 0; }
        .sidebar-logo:hover { transform: translateX(2px); background: linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0.08)); }
        .sidebar-logo-icon { width: 44px; height: 44px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 16px; background: rgba(255,255,255,0.14); box-shadow: inset 0 1px 2px rgba(255,255,255,0.18); }
        .sidebar-logo-icon img { width: 100%; height: 100%; object-fit: contain; }
        .sidebar-logo span { color: var(--sidebar-accent); font-weight: 700; }
        .menu-section { padding: 16px 24px 10px; font-size: 0.75rem; font-weight: 700; color: var(--text-muted); letter-spacing: 0.06em; text-transform: uppercase; }
        .menu-item { display: flex; align-items: center; padding: 14px 24px; cursor: pointer; transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1); font-size: 0.92rem; font-weight: 500; border-left: 3px solid transparent; gap: 16px; border-radius: 0 28px 28px 0; background: transparent; }
        .menu-item:hover { background: rgba(99, 102, 241, 0.08); color: var(--text-strong); padding-left: 28px; transform: translateX(4px); box-shadow: inset 0 0 0 1px rgba(99, 102, 241, 0.08); }
        .menu-item:active { transform: translateX(4px) scale(0.98); }
        .menu-item.active { background: linear-gradient(90deg, rgba(99, 102, 241, 0.14), transparent 98%); color: var(--sidebar-accent); border-left-color: var(--sidebar-accent); font-weight: 700; box-shadow: inset 4px 0 0 var(--sidebar-accent); }
        .menu-item.active svg { color: var(--sidebar-accent); }
        .menu-item span { transition: color 0.25s ease; }
        .menu-group { margin: 4px 12px 6px; }
        .menu-group-trigger { width: 100%; min-height: 46px; padding: 0 12px; border: none; border-radius: 16px; background: transparent; color: var(--sidebar-text); display: flex; align-items: center; gap: 12px; cursor: pointer; font: inherit; font-size: 0.9rem; font-weight: 800; transition: all 0.25s ease; text-align: left; }
        .menu-group-trigger:hover { background: rgba(99, 102, 241, 0.08); color: var(--text-strong); }
        .menu-group-trigger.active { background: linear-gradient(90deg, rgba(99, 102, 241, 0.13), rgba(99, 102, 241, 0.03)); color: var(--sidebar-accent); }
        .menu-group-label { flex: 1; }
        .menu-group-chevron { transition: transform 0.25s ease; }
        .menu-group-chevron.open { transform: rotate(180deg); }
        .menu-group-items { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.28s ease; }
        .menu-group-items.open { grid-template-rows: 1fr; }
        .menu-group-items-inner { overflow: hidden; padding: 0 0 0 10px; }
        .menu-group-items-inner .menu-item { min-height: 42px; padding: 11px 14px 11px 18px; border-radius: 14px; border-left: 0; gap: 12px; }
        .menu-group-items-inner .menu-item:hover { padding-left: 20px; transform: translateX(2px); }
        .menu-group-items-inner .menu-item.active { box-shadow: none; background: rgba(99, 102, 241, 0.14); }
        
        .main-content { margin-left: 280px; padding: 36px; flex: 1; min-width: 0; width: calc(100vw - 280px); max-width: calc(100vw - 280px); overflow-x: hidden; transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1); }
        .main-content.expanded { margin-left: 0; width: 100vw; max-width: 100vw; }
        .topbar { background: var(--bg-topbar); padding: 18px 24px; border-radius: 24px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; box-shadow: 0 18px 48px rgba(15,23,42,0.08); border: 1px solid var(--border-card); transition: transform 0.3s ease, box-shadow 0.3s ease; backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); position: sticky; top: 22px; z-index: 30; min-height: 76px; }
        .topbar:hover { transform: translateY(-1px); box-shadow: 0 22px 54px rgba(15,23,42,0.10); }
        .topbar-title { letter-spacing: -0.025em; }
        .topbar-left { display: flex; align-items: center; gap: 18px; }
        .btn-menu { background: rgba(255,255,255,0.08); border: none; padding: 10px; border-radius: 14px; cursor: pointer; color: var(--text-secondary); display: flex; align-items: center; justify-content: center; transition: all 0.25s ease; box-shadow: inset 0 1px 2px rgba(255,255,255,0.15); }
        .btn-menu:hover { background: rgba(255,255,255,0.16); color: var(--text-strong); transform: scale(1.05); }
        .btn-menu:active { transform: scale(0.98); }
        .topbar-title { font-weight: 800; color: var(--text-strong); font-size: 1.2rem; letter-spacing: -0.02em; display: flex; align-items: center; }
        .topbar-actions { display: flex; align-items: center; gap: 16px; }
        .topbar-subtitle { font-size: 0.88rem; color: var(--text-muted); font-weight: 500; display: flex; align-items: center; gap: 8px; }
        .theme-toggle { background: var(--bg-secondary); border: 1px solid var(--border-card); padding: 10px; border-radius: 50%; color: var(--text-secondary); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.3s ease; box-shadow: inset 0 1px 2px rgba(0,0,0,0.05); }
        .theme-toggle:hover { background: var(--bg-secondary-hover); color: var(--text-strong); transform: rotate(15deg) scale(1.05); }
        
        .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 26px; }
        .page-title { margin: 0; font-weight: 800; font-size: 1.95rem; color: var(--text-strong); letter-spacing: -0.025em; text-shadow: 0 4px 22px rgba(0,0,0,0.06); }
        .page-subtitle { margin: 8px 0 0 0; color: var(--text-muted); font-size: 0.95rem; font-weight: 500; display: flex; align-items: center; gap: 8px; }
        
        .card { background: var(--bg-card); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); border-radius: 28px; box-shadow: 0 22px 60px rgba(15,23,42,0.09); overflow: hidden; border: 1px solid var(--border-card); transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1); }
        .card:hover { box-shadow: 0 26px 70px rgba(15,23,42,0.12); transform: translateY(-3px); }
        
        .btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 12px 24px; border-radius: 16px; font-size: 0.92rem; font-weight: 700; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease; border: none; letter-spacing: 0.01em; }
        .btn:hover { transform: translateY(-1px); }
        .btn:active { transform: translateY(0) scale(0.98); }
        .btn-primary { background: linear-gradient(135deg, var(--primary), var(--primary-hover)); color: #ffffff; box-shadow: 0 16px 36px rgba(79,70,229,0.18); }
        .btn-primary:hover { box-shadow: 0 20px 42px rgba(79,70,229,0.24); filter: brightness(1.04); }
        .btn-secondary { background-color: var(--bg-secondary); border: 1px solid var(--border-card); color: var(--text-main); }
        .btn-secondary:hover { background-color: var(--bg-secondary-hover); color: var(--text-strong); border-color: var(--text-muted); }
        
        .btn-icon { padding: 10px; border-radius: 15px; display: inline-flex; align-items: center; justify-content: center; transition: all 0.18s ease; border: none; }
        .btn-icon:hover { transform: scale(1.08); }
        .btn-icon:active { transform: scale(0.95); }
        .btn-edit { background-color: rgba(245, 158, 11, 0.17); color: #d97706; }
        .btn-edit:hover { background-color: rgba(245, 158, 11, 0.28); color: #b45309; }
        .btn-delete { background-color: rgba(239, 68, 68, 0.13); color: #ef4444; }
        .btn-delete:hover { background-color: rgba(239, 68, 68, 0.24); color: #dc2626; }

        .dark .btn-edit { background-color: rgba(251, 191, 36, 0.15); color: #fbbf24; }
        .dark .btn-edit:hover { background-color: rgba(251, 191, 36, 0.25); color: #fde68a; }
        .dark .btn-delete { background-color: rgba(248, 113, 113, 0.15); color: #f87171; }
        .dark .btn-delete:hover { background-color: rgba(248, 113, 113, 0.25); color: #fca5a5; }

        .table-container { width: 100%; overflow-x: auto; overflow-y: auto; max-height: calc(100vh - 250px); }
        .table-toolbar { padding: 18px 24px; border-bottom: 1px solid var(--border-card); display: grid; grid-template-columns: minmax(220px, 1fr) repeat(2, minmax(160px, 220px)) auto auto; gap: 12px; align-items: center; background: var(--bg-modal-footer); }
        .table-toolbar .form-control { padding: 11px 14px; font-size: 0.875rem; }
        .table-toolbar-summary { color: var(--text-muted); font-size: 0.8rem; font-weight: 700; text-align: right; white-space: nowrap; }
        .sortable-th { width: 100%; background: transparent; border: none; color: inherit; font: inherit; text-transform: inherit; letter-spacing: inherit; padding: 0; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
        .sortable-th:hover { color: var(--primary); }
        table { width: 100%; border-collapse: separate; border-spacing: 0; text-align: left; position: relative; }
        th { position: sticky; top: 0; z-index: 10; padding: 18px 24px; background-color: var(--bg-th); font-size: 0.75rem; font-weight: 700; color: var(--text-th); text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid var(--border-card); white-space: nowrap; transition: all 0.3s; box-shadow: 0 1px 0 var(--border-card); }
        td { padding: 16px 24px; font-size: 0.875rem; color: var(--text-main); border-bottom: 1px solid var(--border-td); white-space: nowrap; font-weight: 500; transition: all 0.3s; }
        tr:hover td { background-color: var(--bg-hover-tr); }
        tr:last-child td { border-bottom: none; }
        .badge { background: var(--bg-badge); padding: 6px 12px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; color: var(--text-badge); transition: all 0.3s; box-shadow: inset 0 0 0 1px rgba(99,102,241,0.2); }

        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: var(--modal-overlay); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: flex; justify-content: center; align-items: center; z-index: 50; padding: 24px; animation: fadeIn 0.3s ease-out; }
        .modal-content { background: var(--bg-modal); border-radius: 28px; width: 100%; max-width: 860px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5), 0 0 0 1px var(--border-card); animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; position: relative; overflow: hidden; backdrop-filter: blur(32px); -webkit-backdrop-filter: blur(32px); border: 1px solid var(--border-card); }

        .modal-header { padding: 32px 40px 24px; border-bottom: 1px solid var(--border-card); display: flex; justify-content: space-between; align-items: flex-start; background: linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 100%); }
        .modal-header h3 { margin: 0; font-size: 1.5rem; font-weight: 800; color: var(--text-strong); display: flex; align-items: center; gap: 16px; letter-spacing: -0.01em; }
        .modal-close { background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 8px; border-radius: 12px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; margin-top: -4px; margin-right: -8px; }
        .modal-close:hover { background: var(--bg-secondary); color: var(--text-strong); transform: scale(1.05); }
        .modal-body { padding: 40px; overflow-y: auto; display: grid; grid-template-columns: repeat(2, 1fr); gap: 28px 32px; }
        .modal-footer { padding: 24px 40px; border-top: 1px solid var(--border-card); display: flex; justify-content: flex-end; gap: 16px; background: var(--bg-modal-footer); }
        
        .form-group { position: relative; display: flex; flex-direction: column; gap: 8px; }
        .form-group.full-width { grid-column: 1 / -1; }
        .form-label { font-size: 0.875rem; font-weight: 600; color: var(--text-strong); display: flex; align-items: center; gap: 6px; letter-spacing: 0.01em; }
        .form-control { width: 100%; padding: 14px 18px; border-radius: 12px; border: 1px solid var(--border-input); font-size: 0.95rem; font-weight: 400; transition: all 0.2s ease; outline: none; font-family: inherit; color: var(--text-input); background-color: var(--bg-input); box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
        .dark .form-control { box-shadow: inset 0 1px 2px rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.1); background-color: rgba(0,0,0,0.2); }
        .form-control:hover { border-color: var(--primary); }
        .form-control.error { border-color: #ef4444; box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.12); }
        .field-error { color: #dc2626; font-size: 0.78rem; font-weight: 600; line-height: 1.4; }
        .form-section-title { color: var(--text-muted); font-size: 0.78rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.06em; padding: 4px 0; border-bottom: 1px solid var(--border-card); }
        .form-advanced { display: flex; justify-content: flex-start; padding-top: 4px; }
        .dark .form-control:hover { border-color: var(--primary-hover); }
        .form-control:focus { border-color: var(--primary); box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.15), 0 1px 2px rgba(0,0,0,0.05); background-color: var(--bg-modal); }
        .dark .form-control:focus { border-color: var(--primary); box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.2), inset 0 1px 2px rgba(0,0,0,0.2); background-color: var(--bg-card); }
        .form-control::placeholder { color: var(--text-muted); opacity: 0.7; font-weight: 400; }
        textarea.form-control { resize: vertical; min-height: 120px; line-height: 1.6; }

        .notification-container { position: fixed; top: 80px; right: 24px; z-index: 1000; display: flex; flex-direction: column; gap: 12px; }
        .notification-toast { width: 350px; background: var(--bg-modal); border-radius: 16px; padding: 16px; box-shadow: var(--shadow-lg); border: 1px solid var(--border-modal); display: flex; gap: 12px; align-items: flex-start; animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1); backdrop-filter: blur(16px); }
        .notification-icon { flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
        .notification-icon.success { background: rgba(34, 197, 94, 0.1); color: #22c55e; }
        .notification-icon.update { background: rgba(99, 102, 241, 0.1); color: #6366f1; }
        .notification-icon.delete { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
        .notification-content h4 { margin: 0 0 4px 0; font-size: 0.9rem; font-weight: 700; color: var(--text-strong); }
        .notification-content p { margin: 0; font-size: 0.85rem; color: var(--text-muted); }
        @keyframes slideInRight { from { opacity: 0; transform: translateX(100%); } to { opacity: 1; transform: translateX(0); } }

        .loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 0; color: var(--primary); gap: 12px; font-weight: 600; }
        .empty-state { text-align: center; padding: 60px 20px; color: var(--text-muted); }
        .empty-state-icon { margin-bottom: 16px; opacity: 0.5; color: var(--text-muted); }
        
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .loading-spin { animation: spin 1s linear infinite; }
        
        .sidebar-search-container { padding: 0 24px 20px; display: flex; flex-direction: column; gap: 12px; }
        .sidebar-search { position: relative; display: flex; align-items: center; }
        .sidebar-search input { width: 100%; padding: 12px 14px 12px 40px; border-radius: 14px; border: 1px solid rgba(99, 102, 241, 0.16); background: var(--bg-surface); color: var(--text-strong); font-size: 0.9rem; transition: all 0.3s ease, transform 0.3s ease; box-shadow: inset 0 2px 8px rgba(15, 23, 42, 0.08); }
        .dark .sidebar-search input { box-shadow: inset 0 2px 10px rgba(0,0,0,0.35); background: rgba(15, 23, 42, 0.6); border: 1px solid rgba(99, 102, 241, 0.2); }
        .sidebar-search input:focus { border-color: var(--accent); box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.14); outline: none; background: var(--bg-card); transform: translateY(-1px); }
        .dark .sidebar-search input:focus { border-color: var(--accent); box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.18); background: rgba(15, 23, 42, 0.72); }
        .sidebar-search input::placeholder { color: var(--text-muted); opacity: 0.75; }
        .sidebar-search-icon { position: absolute; left: 12px; color: var(--text-muted); pointer-events: none; transition: all 0.3s ease; }
        .sidebar-search input:focus + .sidebar-search-icon, .sidebar-search input:focus ~ .sidebar-search-icon { color: var(--accent); transform: scale(1.05); }
        
        .topbar-icon-btn { display: flex; align-items: center; justify-content: center; padding: 8px; border-radius: 50%; border: 1px solid var(--border-card); background: var(--bg-secondary); color: var(--text-secondary); cursor: pointer; transition: all 0.3s; position: relative; box-shadow: inset 0 1px 2px 0 rgba(0,0,0,0.05); }
        .topbar-icon-btn:hover { background: var(--bg-secondary-hover); color: var(--text-strong); transform: scale(1.1); }
        .topbar-action-badge { position: absolute; top: -4px; right: -4px; width: 18px; height: 18px; background: #ef4444; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg-topbar); color: white; font-size: 10px; font-weight: bold; display: flex; align-items: center; justify-content: center; }

        .notification-dropdown { position: absolute; top: 100%; right: 0; margin-top: 12px; width: 320px; background: var(--bg-modal); border: 1px solid var(--border-card); border-radius: 16px; box-shadow: var(--shadow-lg); z-index: 100; overflow: hidden; backdrop-filter: blur(16px); }
        .notification-dropdown-header { display: flex; justify-content: space-between; align-items: center; padding: 16px; border-bottom: 1px solid var(--border-card); }
        .notification-dropdown-header h4 { margin: 0; font-size: 1rem; color: var(--text-strong); font-weight: 700; }
        .notification-dropdown-header button { background: none; border: none; color: var(--primary); font-size: 0.8rem; cursor: pointer; padding: 0; font-weight: 600; }
        .notification-dropdown-header button:hover { text-decoration: underline; }
        .notification-dropdown-body { max-height: 300px; overflow-y: auto; }
        .notification-item { padding: 12px 16px; border-bottom: 1px solid var(--border-card); font-size: 0.85rem; color: var(--text-main); transition: background 0.2s; }
        .notification-item:last-child { border-bottom: none; }
        .notification-item.unread { background: rgba(99, 102, 241, 0.05); border-left: 3px solid var(--primary); }
        .notification-item p { margin: 0 0 4px 0; line-height: 1.4; }
        .notification-item .time { font-size: 0.75rem; color: var(--text-muted); }
        .notification-item-row { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: start; }
        .notification-item-actions { display: flex; gap: 4px; align-items: center; }
        .notification-action-btn { width: 28px; height: 28px; border: none; border-radius: 9px; background: transparent; color: var(--text-muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s ease; }
        .notification-action-btn:hover { background: rgba(99, 102, 241, 0.12); color: var(--primary); }
        .notification-action-btn.read-active { color: #22c55e; }
        .notification-delete-btn:hover { background: rgba(239, 68, 68, 0.12); color: #ef4444; }
        .empty-notif { padding: 24px; text-align: center; color: var(--text-muted); font-size: 0.85rem; margin: 0; }

        /* Production UI polish: calmer, denser, and easier to scan */
        :root {
          --primary: #0e7490;
          --primary-hover: #155e75;
          --accent: #f59e0b;
          --accent-soft: rgba(245, 158, 11, 0.13);
          --bg-body: #f6f8fb;
          --bg-card: #ffffff;
          --bg-topbar: rgba(255, 255, 255, 0.94);
          --bg-surface: #f8fafc;
          --bg-secondary: #f1f5f9;
          --bg-secondary-hover: #e2e8f0;
          --border-card: #dbe4ee;
          --border-td: #e7edf4;
          --border-input: #cbd5e1;
          --text-main: #334155;
          --text-muted: #64748b;
          --text-strong: #0f172a;
          --sidebar-bg: #ffffff;
          --sidebar-text: #475569;
          --sidebar-accent: #0e7490;
          --bg-th: #f8fafc;
          --text-th: #475569;
          --bg-hover-tr: #f8fbfd;
          --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04);
          --shadow-md: 0 8px 22px rgba(15, 23, 42, 0.07);
          --shadow-lg: 0 18px 42px rgba(15, 23, 42, 0.11);
        }

        .dark {
          --primary: #22d3ee;
          --primary-hover: #67e8f9;
          --accent: #fbbf24;
          --accent-soft: rgba(251, 191, 36, 0.14);
          --bg-body: #101418;
          --bg-card: #171c22;
          --bg-topbar: rgba(23, 28, 34, 0.96);
          --bg-surface: #1f2730;
          --bg-secondary: #202832;
          --bg-secondary-hover: #2a3541;
          --border-card: #33404d;
          --border-td: #2a3541;
          --border-input: #435160;
          --text-main: #cbd5e1;
          --text-muted: #94a3b8;
          --text-strong: #f8fafc;
          --sidebar-bg: #151a20;
          --sidebar-text: #cbd5e1;
          --sidebar-accent: #22d3ee;
          --bg-th: #202832;
          --text-th: #cbd5e1;
          --bg-hover-tr: #202832;
          --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.22);
          --shadow-md: 0 8px 22px rgba(0, 0, 0, 0.26);
          --shadow-lg: 0 18px 42px rgba(0, 0, 0, 0.34);
        }

        body {
          background: var(--bg-body);
          background-image: linear-gradient(180deg, rgba(14, 116, 144, 0.05), transparent 260px);
          color: var(--text-main);
        }

        .dark body {
          background-image: linear-gradient(180deg, rgba(34, 211, 238, 0.06), transparent 260px);
        }

        .app-container {
          background: var(--bg-body);
          background-image: linear-gradient(180deg, rgba(14, 116, 144, 0.05), transparent 260px);
        }

        .app-container.dark {
          background-image: linear-gradient(180deg, rgba(34, 211, 238, 0.06), transparent 260px);
        }

        .sidebar,
        .topbar,
        .card,
        .dash-card,
        .master-summary-card,
        .quick-actions-card,
        .modal-content,
        .notification-dropdown,
        .notification-toast,
        .tour-card {
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
        }

        .sidebar {
          width: 292px;
          background: var(--sidebar-bg);
          border-right: 1px solid var(--border-card);
          box-shadow: 4px 0 22px rgba(15, 23, 42, 0.04);
        }

        .sidebar-logo {
          margin: 0 16px 14px;
          padding: 18px 8px 18px 0;
          border-radius: 0;
          border-bottom: 1px solid var(--border-card);
          background: transparent;
        }

        .sidebar-logo:hover {
          transform: none;
          background: transparent;
        }

        .sidebar-logo-icon {
          width: 42px;
          height: 42px;
          border-radius: 8px;
          background: #ffffff;
          border: 1px solid var(--border-card);
          box-shadow: var(--shadow-sm);
        }

        .sidebar-search-container {
          padding: 0 16px 16px;
        }

        .sidebar-search input,
        .form-control,
        .date-filter-input {
          border-radius: 8px;
          min-height: 42px;
          background: var(--bg-surface);
          box-shadow: none;
        }

        .menu-section {
          padding: 14px 18px 8px;
          letter-spacing: 0;
          font-size: 0.72rem;
          color: var(--text-muted);
        }

        .menu-group {
          margin: 4px 10px;
        }

        .menu-group-trigger,
        .menu-group-items-inner .menu-item,
        .menu-item {
          border-radius: 8px;
        }

        .menu-item {
          margin: 2px 10px;
          padding: 11px 12px;
          border-left: 0;
          gap: 12px;
          font-weight: 650;
        }

        .menu-item:hover,
        .menu-group-items-inner .menu-item:hover {
          transform: none;
          padding-left: 12px;
          background: rgba(14, 116, 144, 0.08);
        }

        .menu-item.active,
        .menu-group-trigger.active,
        .menu-group-items-inner .menu-item.active {
          background: rgba(14, 116, 144, 0.12);
          color: var(--sidebar-accent);
          box-shadow: inset 3px 0 0 var(--sidebar-accent);
        }

        .main-content {
          margin-left: 292px;
          width: calc(100vw - 292px);
          max-width: calc(100vw - 292px);
          padding: 24px;
        }

        .topbar {
          top: 16px;
          min-height: 64px;
          margin-bottom: 22px;
          padding: 12px 16px;
          border-radius: 8px;
          box-shadow: var(--shadow-md);
        }

        .topbar:hover {
          transform: none;
          box-shadow: var(--shadow-md);
        }

        .topbar-title {
          font-size: 1rem;
          letter-spacing: 0;
        }

        .topbar-actions {
          gap: 8px;
        }

        .topbar-icon-btn,
        .theme-toggle,
        .btn-menu {
          width: 38px;
          height: 38px;
          padding: 0;
          border-radius: 8px;
          background: var(--bg-surface);
          box-shadow: none;
        }

        .topbar-icon-btn:hover,
        .theme-toggle:hover,
        .btn-menu:hover {
          transform: none;
          background: var(--bg-secondary-hover);
        }

        .page-header {
          align-items: center;
          gap: 16px;
          margin-bottom: 18px;
          padding: 0 2px;
        }

        .page-title {
          font-size: 1.55rem;
          letter-spacing: 0;
          text-shadow: none;
        }

        .page-subtitle {
          gap: 8px;
          margin-top: 6px;
          font-size: 0.86rem;
        }

        .page-actions {
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .card,
        .master-summary-card,
        .modal-content,
        .tour-card {
          border-radius: 8px;
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          box-shadow: var(--shadow-sm);
        }

        .card:hover,
        .master-summary-card:hover {
          transform: none;
          box-shadow: var(--shadow-md);
        }

        .master-summary-grid {
          gap: 14px;
          margin-bottom: 16px;
        }

        .master-summary-card {
          min-height: 154px;
          padding: 18px;
        }

        .master-summary-icon {
          border-radius: 8px;
        }

        .btn {
          min-height: 38px;
          padding: 9px 14px;
          border-radius: 8px;
          font-size: 0.86rem;
          letter-spacing: 0;
        }

        .btn:hover {
          transform: none;
        }

        .btn-primary {
          background: var(--primary);
          box-shadow: 0 10px 22px rgba(14, 116, 144, 0.2);
        }

        .btn-primary:hover {
          background: var(--primary-hover);
          filter: none;
          box-shadow: 0 12px 26px rgba(14, 116, 144, 0.24);
        }

        .btn-secondary {
          background: var(--bg-surface);
          border-color: var(--border-card);
        }

        .btn-icon {
          border-radius: 8px;
          width: 36px;
          height: 36px;
          padding: 0;
        }

        .table-toolbar {
          padding: 14px 16px;
          background: var(--bg-surface);
          grid-template-columns: minmax(240px, 1fr) repeat(2, minmax(150px, 210px)) auto auto;
        }

        .table-container {
          max-height: calc(100vh - 230px);
        }

        table {
          border-spacing: 0;
        }

        th {
          padding: 13px 16px;
          background: var(--bg-th);
          border-bottom: 1px solid var(--border-card);
          font-size: 0.72rem;
          letter-spacing: 0;
        }

        td {
          padding: 13px 16px;
          font-size: 0.84rem;
        }

        .badge {
          border-radius: 999px;
          padding: 4px 9px;
          box-shadow: none;
        }

        .modal-overlay {
          padding: 18px;
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
        }

        .modal-header {
          padding: 22px 24px 18px;
          background: var(--bg-card);
        }

        .modal-header h3 {
          font-size: 1.15rem;
          gap: 12px;
        }

        .modal-body {
          padding: 24px;
          gap: 18px 20px;
        }

        .modal-footer {
          padding: 16px 24px;
          gap: 10px;
          background: var(--bg-surface);
        }

        .modal-close {
          border-radius: 8px;
        }

        .form-label {
          font-size: 0.82rem;
          font-weight: 750;
        }

        .form-control {
          padding: 11px 13px;
          font-size: 0.9rem;
        }

        .form-control:focus {
          background: var(--bg-card);
          box-shadow: 0 0 0 3px rgba(14, 116, 144, 0.16);
        }

        .notification-dropdown,
        .notification-toast {
          border-radius: 8px;
        }

        .notification-container {
          top: 74px;
          right: 18px;
        }
          

        .tour-card {
          border-radius: 8px;
        }

        @media (max-width: 900px) {
          .sidebar { width: min(82vw, 320px); box-shadow: 24px 0 60px rgba(15, 23, 42, 0.28); }
          .main-content, .main-content.expanded { margin-left: 0; width: 100vw; max-width: 100vw; padding: 18px; }
          .topbar { top: 12px; border-radius: 8px; padding: 14px 16px; min-height: 64px; }
          .topbar-title { font-size: 1rem; }
          .tour-card { right: 16px; bottom: 16px; }
          .master-summary-grid { grid-template-columns: 1fr; }
          .table-toolbar { grid-template-columns: 1fr; }
          .table-toolbar-summary { text-align: left; }
        }
      `}</style>

      {/* SIDEBAR */}
      {isMobileViewport && (
        <button
          type="button"
          className={`sidebar-backdrop ${isSidebarOpen ? 'visible' : ''}`}
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Tutup menu"
        />
      )}
      <div className={`sidebar ${!isSidebarOpen ? 'closed' : ''} ${showTour && currentTourStep?.target === 'sidebar' ? 'tour-highlight' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <BPSLogoSmall />
          </div>
          <div>
            <span>BPS</span>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '400', marginTop: '2px' }}>Dashboard</div>
          </div>
        </div>
        
        <div className="sidebar-search-container">
          <div className="sidebar-search">
            <Search size={16} className="sidebar-search-icon" />
            <input type="text" placeholder="Cari menu..." />
          </div>
        </div>

        <div className="menu-section">Menu Utama</div>
        <MenuItem icon={<LayoutDashboard size={18}/>} label="Dashboard" active={activeMenu === 'Dashboard'} onClick={() => handleMenuSelect('Dashboard')} />
        <MenuItem icon={<Kanban size={18}/>} label="Agile Scrum" active={activeMenu === 'Agile Scrum'} onClick={() => handleMenuSelect('Agile Scrum')} />

        {role === 'customer' && (
          <MenuItem icon={<ShoppingCart size={18}/>} label="Portal Pelanggan" active={activeMenu === 'Portal Pelanggan'} onClick={() => handleMenuSelect('Portal Pelanggan')} />
        )}
        {role === 'supplier' && (
          <MenuItem icon={<Package size={18}/>} label="Portal Mitra" active={activeMenu === 'Portal Mitra'} onClick={() => handleMenuSelect('Portal Mitra')} />
        )}

        {role === 'admin' && (
          <MenuGroup
            id="master"
            icon={<Users size={18} />}
            label="Master Data"
            open={openMenuGroups.master}
            active={['Master Data', 'Customer', 'Supplier', 'Bahan Baku'].includes(activeMenu)}
            onToggle={toggleMenuGroup}
          >
            <MenuItem icon={<LayoutDashboard size={17}/>} label="Ringkasan" active={activeMenu === 'Master Data'} onClick={() => handleMenuSelect('Master Data')} />
            <MenuItem icon={<Users size={17}/>} label="Customer" active={activeMenu === 'Customer'} onClick={() => handleMenuSelect('Customer')} />
            <MenuItem icon={<Package size={17}/>} label="Supplier" active={activeMenu === 'Supplier'} onClick={() => handleMenuSelect('Supplier')} />
            <MenuItem icon={<Package size={17}/>} label="Barang" active={activeMenu === 'Bahan Baku'} onClick={() => handleMenuSelect('Bahan Baku')} />
          </MenuGroup>
        )}

        {(role === 'admin' || role === 'customer' || role === 'supplier') && (
          <MenuGroup
            id="transaksi"
            icon={<ShoppingCart size={18} />}
            label="Transaksi"
            open={openMenuGroups.transaksi}
            active={['Faktur', 'Pembelian', 'Produksi', 'Penerbitan'].includes(activeMenu)}
            onToggle={toggleMenuGroup}
          >
            {(role === 'admin' || role === 'customer') && <MenuItem icon={<FileText size={17}/>} label="Faktur" active={activeMenu === 'Faktur'} onClick={() => handleMenuSelect('Faktur')} />}
            {(role === 'admin' || role === 'supplier') && <MenuItem icon={<ShoppingCart size={17}/>} label="Pembelian" active={activeMenu === 'Pembelian'} onClick={() => handleMenuSelect('Pembelian')} />}
            {role === 'admin' && <MenuItem icon={<Factory size={17}/>} label="Produksi" active={activeMenu === 'Produksi'} onClick={() => handleMenuSelect('Produksi')} />}
            {role === 'admin' && <MenuItem icon={<Send size={17}/>} label="Penerbitan" active={activeMenu === 'Penerbitan'} onClick={() => handleMenuSelect('Penerbitan')} />}
          </MenuGroup>
        )}

        {(role === 'admin' || role === 'customer') && (
          <MenuGroup
            id="pengiriman"
            icon={<Truck size={18} />}
            label="Pengiriman"
            open={openMenuGroups.pengiriman}
            active={['Pengiriman', 'Surat Jalan', 'Memo'].includes(activeMenu)}
            onToggle={toggleMenuGroup}
          >
            <MenuItem icon={<Truck size={17}/>} label="Pengiriman" active={activeMenu === 'Pengiriman'} onClick={() => handleMenuSelect('Pengiriman')} />
            <MenuItem icon={<Send size={17}/>} label="Surat Jalan" active={activeMenu === 'Surat Jalan'} onClick={() => handleMenuSelect('Surat Jalan')} />
            {role === 'admin' && <MenuItem icon={<FileText size={17}/>} label="Memo" active={activeMenu === 'Memo'} onClick={() => handleMenuSelect('Memo')} />}
          </MenuGroup>
        )}

        {role === 'admin' && (
          <MenuGroup
            id="laporan"
            icon={<BarChart3 size={18} />}
            label="Laporan"
            open={openMenuGroups.laporan}
            active={['Rekapan', 'Operasional'].includes(activeMenu)}
            onToggle={toggleMenuGroup}
          >
            <MenuItem icon={<BarChart3 size={17}/>} label="Rekapan" active={activeMenu === 'Rekapan'} onClick={() => handleMenuSelect('Rekapan')} />
            <MenuItem icon={<ClipboardList size={17}/>} label="Analisis Keuangan" active={activeMenu === 'Operasional'} onClick={() => handleMenuSelect('Operasional')} />
          </MenuGroup>
        )}

        {role === 'admin' && (
          <MenuItem icon={<Shield size={18}/>} label="Persetujuan Akun" active={activeMenu === 'Pengguna'} onClick={() => handleMenuSelect('Pengguna')} />
        )}

        <MenuGroup
          id="dukungan"
          icon={<HelpCircle size={18} />}
          label="Dukungan"
          open={openMenuGroups.dukungan}
          active={['Bantuan', 'Update Website'].includes(activeMenu)}
          onToggle={toggleMenuGroup}
        >
          <MenuItem icon={<HelpCircle size={17}/>} label="Bantuan" active={activeMenu === 'Bantuan'} onClick={() => handleMenuSelect('Bantuan')} />
          <MenuItem icon={<History size={17}/>} label="Update Website" active={activeMenu === 'Update Website'} onClick={() => handleMenuSelect('Update Website')} />
        </MenuGroup>

        <MenuGroup
          id="pengaturan"
          icon={<Settings size={18} />}
          label="Pengaturan"
          open={openMenuGroups.pengaturan}
          active={['Pengaturan', 'Upload Excel', 'Trash'].includes(activeMenu)}
          onToggle={toggleMenuGroup}
        >
          <MenuItem icon={<Settings size={17}/>} label="Profil & Sistem" active={activeMenu === 'Pengaturan'} onClick={() => handleMenuSelect('Pengaturan')} />
          {role === 'admin' && <MenuItem icon={<Info size={17}/>} label="Import Excel" active={activeMenu === 'Upload Excel'} onClick={() => handleMenuSelect('Upload Excel')} />}
          {role === 'admin' && <MenuItem icon={<Trash2 size={17}/>} label="Trash" active={activeMenu === 'Trash'} onClick={() => handleMenuSelect('Trash')} />}
        </MenuGroup>

      </div>

      {/* CONTENT */}
      <div className={`main-content ${!isSidebarOpen ? 'expanded' : ''} ${showTour && currentTourStep?.target === 'content' ? 'tour-highlight' : ''}`}>
        <div className={`topbar ${showTour && currentTourStep?.target === 'topbar' ? 'tour-highlight' : ''}`}>
          <div className="topbar-left">
            <button className="btn-menu" onClick={() => setIsSidebarOpen(!isSidebarOpen)} title="Toggle Menu">
              <Menu size={24} />
            </button>
            <div className="topbar-title">PT. Bintang Plastik <span style={{ color: 'var(--primary)', marginLeft: '4px' }}>Sempurna</span></div>
          </div>
          <div className="topbar-actions">
            <button className="topbar-icon-btn" onClick={startTour} title="Mulai Panduan">
              <HelpCircle size={18} />
            </button>
            <a className="topbar-icon-btn" href={buildAdminWhatsappUrl({ email: userEmail, role })} target="_blank" rel="noopener noreferrer" title="Hubungi Admin">
              <MessageCircle size={18} />
            </a>
            <div style={{ position: 'relative' }}>
              <button className="topbar-icon-btn" onClick={() => setShowNotificationDropdown(!showNotificationDropdown)} title="Notifikasi">
                 <Bell size={18} />
                 {unreadCount > 0 && <span className="topbar-action-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              
              {showNotificationDropdown && (
                <div className="notification-dropdown">
                  <div className="notification-dropdown-header">
                    <h4>Notifikasi</h4>
                    <div style={{ display: 'flex', gap: 10 }}>
                      {unreadCount > 0 && (
                        <button onClick={async () => {
                            try {
                              await api.put('/notifications/read-all');
                            } catch {
                              console.warn('Gagal tandai semua notifikasi di server, lanjut lokal.');
                            }
                            setNotifications(prev => prev.map(n => ({...n, read: true})));
                        }}>Tandai dibaca</button>
                      )}
                      {notifications.length > 0 && <button onClick={handleClearNotifications}>Kosongkan</button>}
                    </div>
                  </div>
                  <div className="notification-dropdown-body">
                    {notifications.length > 0 ? notifications.map(notif => (
                      <div key={notif.id} className={`notification-item ${!notif.read ? 'unread' : ''}`}>
                         <div className="notification-item-row">
                           <div>
                             <p><strong>{notif.module}</strong>: {notif.message}</p>
                             <span className="time">{new Date(notif.time).toLocaleTimeString()}</span>
                             <span className="time" style={{ marginLeft: 8 }}>{formatRelativeTime(notif.time)}</span>
                           </div>
                           <div className="notification-item-actions">
                             <button
                               className={`notification-action-btn ${notif.read ? 'read-active' : ''}`}
                               onClick={() => handleToggleNotificationRead(notif.id)}
                               title={notif.read ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
                             >
                               <CheckCircle size={14} />
                             </button>
                             <button className="notification-action-btn notification-delete-btn" onClick={() => handleDeleteNotification(notif.id)} title="Hapus notifikasi">
                               <X size={14} />
                             </button>
                           </div>
                         </div>
                      </div>
                    )) : <p className="empty-notif">Belum ada notifikasi baru</p>}
                  </div>
                </div>
              )}
            </div>
            <button className="topbar-icon-btn" onClick={() => handleMenuSelect('Pengaturan')} title="Pengaturan">
               <Settings size={18} />
            </button>
            <div style={{ width: '1px', height: '24px', background: 'var(--border-card)', margin: '0 4px' }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-secondary)', padding: '4px 12px', borderRadius: '12px', border: '1px solid var(--border-card)' }}>
               <Users size={16} style={{ color: 'var(--text-muted)' }} />
               <span style={{ color: 'var(--text-strong)', fontWeight: '600', fontSize: '0.875rem', textTransform: 'capitalize' }}>
                 {role}
               </span>
            </div>
            <button onClick={toggleTheme} className="theme-toggle" title={`Ganti ke mode ${theme === 'light' ? 'gelap' : 'terang'}`}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <div className="topbar-subtitle" style={{ background: profilePhoto ? 'transparent' : 'var(--primary)', color: 'white', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.2rem', flexShrink: 0, overflow: 'hidden', border: profilePhoto ? '2px solid var(--border-card)' : 'none' }} title={userEmail || role.toUpperCase()}>
              {profilePhoto ? (
                <img src={api.defaults.baseURL ? api.defaults.baseURL.replace('/api', '') + profilePhoto : `http://localhost:5000${profilePhoto}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ display: 'inline-block' }} className="user-name">
                  {(userEmail || role).toUpperCase().charAt(0)}
                </span>
              )}
            </div>
            <button className="topbar-icon-btn" style={{ marginLeft: '4px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: 'transparent' }} onClick={handleLogoutRequest} title="Keluar">
               <LogOut size={18} />
            </button>
          </div>
        </div>

        <div className={`page-header ${showTour && currentTourStep?.target === 'page-header' ? 'tour-highlight' : ''}`}>
          <div>
            <h2 className="page-title">{activeMenu}</h2>
            {!['Dashboard', 'Agile Scrum', 'Pengaturan', 'Pengguna', 'Master Data'].includes(activeMenu) && (
              <p className="page-subtitle">
                <span className="badge">Table: tb_{getEndpoint(activeMenu).replace('-', '_')}</span>
                Total {displayData.length} records found
              </p>
            )}
          </div>
          {!['Dashboard', 'Agile Scrum', 'Pengaturan', 'Pengguna', 'Master Data'].includes(activeMenu) && role === 'admin' && (
            <div className="page-actions" style={{ display: 'flex', gap: '12px' }}>
              <button 
                className="btn btn-secondary"
                onClick={() => setShowReportModal(true)} 
                style={{ color: '#3b82f6', borderColor: '#bfdbfe', background: 'rgba(59, 130, 246, 0.1)' }}
              >
                <FileOutput size={18} /> Cetak Laporan
              </button>
              {role === 'admin' && (
                <>
                  {isSelectionMode ? (
                    <>
                      {selectedItems.length > 0 && (
                        <>
                          <button 
                            className="btn btn-secondary"
                            onClick={handlePrintSelected}
                            style={{ color: '#10b981', borderColor: '#a7f3d0', background: 'rgba(16, 185, 129, 0.1)' }}
                          >
                            <Printer size={18} /> Cetak Terpilih ({selectedItems.length})
                          </button>
                          <button 
                            className="btn btn-secondary"
                            onClick={handleBulkDelete}
                            style={{ color: '#ef4444', borderColor: '#fca5a5', background: 'rgba(239, 68, 68, 0.1)' }}
                          >
                            <Trash2 size={18} /> Hapus Terpilih ({selectedItems.length})
                          </button>
                        </>
                      )}
                      <button 
                        className="btn btn-secondary"
                        onClick={() => {
                          setIsSelectionMode(false);
                          setSelectedItems([]);
                        }}
                      >
                        <X size={18} /> Batal Pilih
                      </button>
                    </>
                  ) : (
                    <button 
                      className="btn btn-secondary"
                      onClick={() => setIsSelectionMode(true)} 
                    >
                      <CheckCircle size={18} /> Pilih Data
                    </button>
                  )}
                  <button 
                    className="btn btn-primary"
                    onClick={() => {
                      setEditId(null);
                      setFormData({});
                      setFormErrors({});
                      setShowAdvancedFields(false);
                      setShowModal(true);
                    }} 
                  >
                    <Plus size={18} /> Tambah Data
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {activeMenu === 'Dashboard' ? ( 
          <>
            <Dashboard role={role} userEmail={userEmail} onQuickCreate={handleQuickCreate} />
            <WebsiteUpdates showPopup popupOnly role={role} />
          </>
        ) : activeMenu === 'Agile Scrum' ? (
          <AgileScrum userEmail={userEmail} role={role} onNotify={addToast} />
        ) : activeMenu === 'Master Data' ? (
          <div className="master-summary-grid">
            {masterDataModules.map(module => {
              const Icon = module.icon;
              return (
                <article className="master-summary-card" key={module.key}>
                  <div className="master-summary-head">
                    <div>
                      <p className="master-summary-label">{module.label}</p>
                      <p className="master-summary-value">{masterSummaryLoading ? '...' : masterSummary[module.key]}</p>
                    </div>
                    <span className="master-summary-icon" style={{ background: module.accent }}>
                      <Icon size={22} />
                    </span>
                  </div>
                  <p className="master-summary-note">Kelola data {module.label.toLowerCase()} melalui modul utama tanpa mengubah endpoint atau struktur tabel yang sudah berjalan.</p>
                  <button className="btn btn-primary" onClick={() => handleMenuSelect(module.menu)}>Buka {module.label}</button>
                </article>
              );
            })}
          </div>
        ) : activeMenu === 'Portal Mitra' ? (
          <PortalSupplier userEmail={userEmail} />
        ) : activeMenu === 'Portal Pelanggan' ? (
          <PortalCustomer userEmail={userEmail} />
        ) : activeMenu === 'Pengaturan' ? (
          <SettingsView theme={theme} toggleTheme={toggleTheme} />
        ) : activeMenu === 'Pengguna' ? (
          <UsersManagement />
        ) : activeMenu === 'Bantuan' ? (
          <HelpCenter userEmail={userEmail} role={role} />
        ) : activeMenu === 'Update Website' ? (
          <WebsiteUpdates showPopup={false} role={role} />
        ) : activeMenu === 'Upload Excel' ? (
          <div className="card" style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
               <Info size={48} style={{ color: 'var(--primary)', marginBottom: '16px' }} />
               <h3 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 8px 0', color: 'var(--text-strong)' }}>Upload Data Excel</h3>
               <p style={{ color: 'var(--text-muted)', margin: 0 }}>Sinkronisasikan data lama Anda menggunakan format Excel (.xlsx)</p>
            </div>
            
            <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
               <div className="form-group">
                 <label className="form-label">Tujuan Tabel Database</label>
                 <select 
                   className="form-control" 
                   value={uploadType} 
                   onChange={(e) => setUploadType(e.target.value)}
                 >
                   <option value="pembelian_bahan">Pembelian Bahan</option>
                   <option value="bahan_baku">Bahan Baku</option>
                   <option value="detail_produksi">Detail Produksi</option>
                   <option value="surat_jalan">Surat Jalan</option>
                   <option value="penerbitan_faktur">Penerbitan Faktur</option>
                  <option value="faktur">Faktur</option>
                   <option value="pengiriman">Pengiriman</option>
                   <option value="operasional">Operasional</option>
                   <option value="customer">Customer</option>
                   <option value="supplier">Supplier</option>
                   <option value="memo">Memo</option>
                   <option value="rekapan">Rekapan</option>
                 </select>
               </div>
               
               <div className="form-group">
                 <label className="form-label">Pilih File (.xlsx)</label>
                 <input 
                   type="file" 
                   id="excel-file-input"
                   accept=".xlsx, .xls" 
                   className="form-control" 
                   onChange={handleFileChange}
                   style={{ padding: '10px 14px' }}
                 />
                 <small style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
                   Pastikan format kolom Excel sesuai dengan yang telah ditentukan. Data akan dimulai dari baris ke-4.
                 </small>
               </div>
               
               {previewData && previewHeaders.length > 0 && (
                 <div className="form-group" style={{ marginTop: '8px' }}>
                   <label className="form-label">Pratinjau Data (5 Baris Pertama)</label>
                   <div style={{ overflowX: 'auto', border: '1px solid var(--border-card)', borderRadius: '12px', background: 'var(--bg-card)' }}>
                     <table style={{ minWidth: '100%', fontSize: '0.8rem', borderCollapse: 'collapse' }}>
                       <thead>
                         <tr>
                           {previewHeaders.map((header, idx) => (
                             <th key={idx} style={{ padding: '12px', background: 'var(--bg-th)', color: 'var(--text-th)', whiteSpace: 'nowrap', borderBottom: '2px solid var(--border-card)' }}>{header}</th>
                           ))}
                         </tr>
                       </thead>
                       <tbody>
                         {previewData.map((row, rowIndex) => (
                           <tr key={rowIndex}>
                             {previewHeaders.map((_, colIndex) => (
                               <td key={colIndex} style={{ padding: '12px', borderBottom: '1px solid var(--border-td)', whiteSpace: 'nowrap', color: 'var(--text-main)' }}>
                                 {row[colIndex] !== undefined && row[colIndex] !== null ? String(row[colIndex]) : '-'}
                               </td>
                             ))}
                           </tr>
                         ))}
                       </tbody>
                     </table>
                   </div>
                 </div>
               )}

               {uploadResult && (
                 <div style={{ 
                   padding: '16px', 
                   borderRadius: '12px', 
                   background: uploadResult.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                   border: `1px solid ${uploadResult.type === 'success' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                   color: uploadResult.type === 'success' ? '#16a34a' : '#dc2626'
                 }}>
                   {uploadResult.type === 'success' ? (
                     <div>
                       <strong>Berhasil!</strong> {uploadResult.data.message}.<br/>
                       <span style={{ fontSize: '0.9em' }}>Data berhasil dimasukkan: {uploadResult.data.success} baris.</span><br/>
                       {uploadResult.data.failed > 0 && <span style={{ fontSize: '0.9em' }}>Data gagal dimasukkan: {uploadResult.data.failed} baris.</span>}
                     </div>
                   ) : (
                     <div>
                       <strong>Gagal!</strong> {uploadResult.message}
                     </div>
                   )}
                 </div>
               )}
               
               <button 
                 type="submit" 
                 className="btn btn-primary" 
                 disabled={uploading || !uploadFile}
                 style={{ padding: '14px', fontSize: '1rem', marginTop: '8px', opacity: (uploading || !uploadFile) ? 0.7 : 1 }}
               >
                 {uploading ? (
                   <><Loader2 size={18} className="loading-spin" /> Memproses Data...</>
                 ) : (
                   <><Info size={18} /> Upload dan Sinkronisasi</>
                 )}
               </button>
            </form>
          </div>
        ) : activeMenu === 'Trash' ? (
          <div className="card">
            {loading ? (
              <div className="loading-container">
                <Loader2 size={32} className="loading-spin" />
                Memuat Data...
              </div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      {isSelectionMode && (
                        <th style={{ width: '40px' }}>
                          <input 
                            type="checkbox" 
                            onChange={handleSelectAll} 
                            checked={data.length > 0 && selectedItems.length === data.length}
                            style={{ cursor: 'pointer' }}
                          />
                        </th>
                      )}
                      <th>NO</th>
                      <th>MODUL</th>
                      <th>ORIGINAL ID</th>
                      <th>TANGGAL DIHAPUS</th>
                      <th>PREVIEW DATA</th>
                      <th style={{ textAlign: 'right' }}>AKSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.length > 0 ? data.map((item, index) => (
                      <tr key={item.id} style={{ backgroundColor: selectedItems.includes(item.id) ? 'var(--bg-badge)' : 'transparent' }}>
                        {isSelectionMode && (
                          <td>
                            <input 
                              type="checkbox" 
                              checked={selectedItems.includes(item.id)} 
                              onChange={(e) => handleSelect(e, item.id)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                        )}
                        <td style={{ color: 'var(--text-muted)' }}>{index + 1}</td>
                        <td><span className="badge">{item.module_name}</span></td>
                        <td>{item.original_id}</td>
                        <td>{formatDeletedAt(item.deleted_at)}</td>
                        <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                           {formatTrashPreview(item.data)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button onClick={() => handleRestoreTrash(item)} className="btn btn-icon btn-edit" title="Restore" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                              <RotateCcw size={16} />
                            </button>
                            <button onClick={() => handlePermanentDeleteTrash(item)} className="btn btn-icon btn-delete" title="Hapus Permanen">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={isSelectionMode ? 7 : 6}>
                          <div className="empty-state">
                             <Trash2 size={48} className="empty-state-icon" />
                             <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-strong)' }}>Trash Kosong</h3>
                             <p style={{ margin: 0 }}>Tidak ada data yang baru saja dihapus.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="card">
            {loading ? (
              <div className="loading-container">
                <Loader2 size={32} className="loading-spin" />
                Memuat Data...
              </div>
            ) : (
              <>
                <div className="table-toolbar">
                  <input
                    className="form-control"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Cari data ${activeMenu.toLowerCase()}...`}
                  />
                  {statusField ? (
                    <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="">Semua status</option>
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  ) : <div />}
                  {hasMonthField ? (
                    <select className="form-control" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
                      <option value="">Semua bulan</option>
                      {['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'].map((month) => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </select>
                  ) : <div />}
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAllColumns(prev => !prev)}>
                    {showAllColumns ? 'Kolom Penting' : 'Semua Kolom'}
                  </button>
                  <div className="table-toolbar-summary">
                    {displayData.length} dari {baseRoleData.length} data
                  </div>
                </div>
                <div className="table-container">
                  <table>
                  <thead>
                    <tr>
                      {isSelectionMode && (
                        <th style={{ width: '40px' }}>
                          <input 
                            type="checkbox" 
                            onChange={handleSelectAll} 
                            checked={displayData.length > 0 && selectedItems.length === displayData.length}
                            style={{ cursor: 'pointer' }}
                          />
                        </th>
                      )}
                      <th>NO</th>
                      {visibleTableFields.map((field, i) => (
                        <th key={i}>
                          <button type="button" className="sortable-th" onClick={() => handleSort(field.name)}>
                            {field.label}
                            {sortConfig.field === field.name && <span>{sortConfig.direction === 'asc' ? 'A-Z' : 'Z-A'}</span>}
                          </button>
                        </th>
                      ))}
                      {(role === 'admin' || (role === 'customer' && (activeMenu === 'Surat Jalan' || activeMenu === 'Pengiriman' || activeMenu === 'Faktur'))) && <th style={{ textAlign: 'right' }}>AKSI</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {displayData.length > 0 ? displayData.map((item, index) => (
                      <tr key={item.id || index} style={{ backgroundColor: selectedItems.includes(item.id) ? 'var(--bg-badge)' : 'transparent' }}>
                        {isSelectionMode && (
                          <td>
                            <input 
                              type="checkbox" 
                              checked={selectedItems.includes(item.id)} 
                              onChange={(e) => handleSelect(e, item.id)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                        )}
                        <td style={{ color: 'var(--text-muted)' }}>{index + 1}</td>
                        {visibleTableFields.map((field, i) => (
                          <td key={i}>
                            {item[field.name] !== null && item[field.name] !== undefined && item[field.name] !== "" ? (
                              <span className={field.name.includes('status') || field.name.includes('sisa') ? "badge" : ""}>
                                {isCurrencyField(field) ? formatRupiahInput(item[field.name]) : String(item[field.name])}
                              </span>
                            ) : <span style={{ color: 'var(--border-input)' }}>-</span>}
                          </td>
                        ))}
                        {(role === 'admin' || (role === 'customer' && (activeMenu === 'Surat Jalan' || activeMenu === 'Pengiriman'))) && (
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                              {activeMenu === 'Surat Jalan' && (
                                <button onClick={() => handlePrint(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {activeMenu === 'Pengiriman' && (
                                <button onClick={() => handlePrintPengiriman(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {role === 'customer' && activeMenu === 'Pengiriman' && (item.status === 'Dalam Perjalanan' || item.status === 'Sedang Terkirim') && (
                                <button 
                                  onClick={() => handleConfirmDeliveryReceived(item)} 
                                  className="btn btn-icon" 
                                  title="Konfirmasi Terima Barang" 
                                  style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}
                                >
                                  <CheckCircle size={16} />
                                </button>
                              )}
                              {role === 'admin' && activeMenu === 'Operasional' && (
                                <button onClick={() => handlePrintOperasional(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {(role === 'admin' || role === 'customer') && activeMenu === 'Faktur' && (
                                <button onClick={() => handlePrintFaktur(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {(role === 'admin' || role === 'customer') && activeMenu === 'Penerbitan' && (
                                <button onClick={() => handlePrintFaktur(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {(role === 'admin' || role === 'supplier') && activeMenu === 'Pembelian' && (
                                <button onClick={() => handlePrintPembelian(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {role === 'admin' && activeMenu === 'Memo' && (
                                <button onClick={() => handlePrintMemo(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {role === 'admin' && activeMenu === 'Rekapan' && (
                                <button onClick={() => handlePrintRekapan(item)} className="btn btn-icon btn-print" title="Cetak PDF" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                  <Printer size={16} />
                                </button>
                              )}
                              {role === 'admin' && (
                                <>
                                  <button onClick={() => handleEdit(item)} className="btn btn-icon btn-edit" title="Edit">
                                    <Edit size={16} />
                                  </button>
                                  <button onClick={() => handleDelete(item.id)} className="btn btn-icon btn-delete" title="Hapus">
                                    <Trash2 size={16} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={visibleTableFields.length + 2}>
                          <div className="empty-state">
                             <Search size={48} className="empty-state-icon" />
                             <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-strong)' }}>{baseRoleData.length > 0 ? 'Data tidak ditemukan' : 'Belum ada data'}</h3>
                             <p style={{ margin: 0 }}>{baseRoleData.length > 0 ? 'Coba ubah kata kunci atau filter yang aktif.' : `Data ${activeMenu} masih kosong. Silakan tambah data baru.`}</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--primary)' }}>
                  {editId ? <Edit size={24} /> : <Plus size={24} />}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                   <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Formulir</span>
                   <span style={{ fontSize: '1.25rem' }}>{editId ? 'Edit Data' : 'Tambah Data'} <span style={{ color: 'var(--primary)' }}>{activeMenu}</span></span>
                </div>
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)} title="Tutup Modal">
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>
            
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="modal-body">
                {formErrors._server && (
                  <div className="field-error" style={{ marginBottom: 12 }}>
                    {formErrors._server}
                  </div>
                )}
                <div className="form-section-title full-width">Data Utama</div>
                {primaryFormFields.map(renderFormField)}
                {advancedFormFields.length > 0 && (
                  <div className="form-advanced full-width">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowAdvancedFields(prev => !prev)}>
                      {showAdvancedFields ? 'Sembunyikan Detail Tambahan' : `Tampilkan Detail Tambahan (${advancedFormFields.length})`}
                    </button>
                  </div>
                )}
                {showAdvancedFields && advancedFormFields.length > 0 && (
                  <>
                    <div className="form-section-title full-width">Detail Tambahan</div>
                    {advancedFormFields.map(renderFormField)}
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary" style={{ padding: '12px 24px', fontWeight: 700 }}>Batal</button>
                <button type="submit" className="btn btn-primary" style={{ padding: '12px 24px', fontWeight: 700 }}>
                  {editId ? 'Simpan Perubahan' : 'Simpan Data Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '460px' }}>
            <div className="modal-header" style={{ padding: '28px 32px 20px' }}>
              <h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: confirmDialog.tone === 'danger' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(34, 197, 94, 0.12)', borderRadius: '14px', color: confirmDialog.tone === 'danger' ? '#ef4444' : '#22c55e' }}>
                  {confirmDialog.icon === 'logout' ? <LogOut size={24} /> : confirmDialog.icon === 'restore' ? <RotateCcw size={24} /> : confirmDialog.icon === 'confirm' ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Konfirmasi Aksi</span>
                  <span style={{ fontSize: '1.2rem' }}>{confirmDialog.title}</span>
                </div>
              </h3>
              <button className="modal-close" onClick={() => !confirmBusy && setConfirmDialog(null)} title="Tutup" disabled={confirmBusy}>
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'block', padding: '24px 32px' }}>
              <p style={{ margin: 0, color: 'var(--text-main)', lineHeight: 1.7 }}>{confirmDialog.message}</p>
            </div>
            <div className="modal-footer" style={{ padding: '20px 32px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmDialog(null)} disabled={confirmBusy}>Batal</button>
              <button type="button" className="btn" onClick={handleConfirmAction} disabled={confirmBusy} style={{ background: confirmDialog.tone === 'danger' ? '#ef4444' : '#22c55e', color: '#fff', boxShadow: confirmDialog.tone === 'danger' ? '0 14px 30px rgba(239,68,68,0.24)' : '0 14px 30px rgba(34,197,94,0.22)' }}>
                {confirmBusy ? <><Loader2 size={18} className="loading-spin" /> Memproses...</> : <>{confirmDialog.icon === 'logout' ? <LogOut size={18} /> : confirmDialog.icon === 'restore' ? <RotateCcw size={18} /> : confirmDialog.icon === 'confirm' ? <CheckCircle size={18} /> : <Trash2 size={18} />} {confirmDialog.confirmLabel || 'Lanjutkan'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REPORT MODAL */}
      {showReportModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '48px', height: '48px', background: 'var(--bg-badge)', borderRadius: '12px', color: 'var(--primary)' }}>
                  <FileOutput size={24} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                   <span style={{ fontSize: '1.25rem' }}>Cetak Laporan</span>
                </div>
              </h3>
              <button className="modal-close" onClick={() => setShowReportModal(false)} title="Tutup">
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>
            
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px', gridTemplateColumns: '1fr' }}>
              <div className="form-group full-width">
                <label className="form-label">Pilih Bulan</label>
                <select 
                  className="form-control"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                >
                  <option value="Semua">Semua Bulan (Tahunan)</option>
                  <option value="JANUARI">Januari</option>
                  <option value="FEBRUARI">Februari</option>
                  <option value="MARET">Maret</option>
                  <option value="APRIL">April</option>
                  <option value="MEI">Mei</option>
                  <option value="JUNI">Juni</option>
                  <option value="JULI">Juli</option>
                  <option value="AGUSTUS">Agustus</option>
                  <option value="SEPTEMBER">September</option>
                  <option value="OKTOBER">Oktober</option>
                  <option value="NOVEMBER">November</option>
                  <option value="DESEMBER">Desember</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label className="form-label">Tahun</label>
                <input 
                  type="number"
                  className="form-control"
                  value={reportYear}
                  onChange={(e) => setReportYear(e.target.value)}
                  placeholder="Misal: 2026"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" onClick={() => setShowReportModal(false)} className="btn btn-secondary">Batal</button>
              <button type="button" onClick={handleGenerateReport} className="btn btn-primary">
                <Printer size={18} /> Cetak
              </button>
            </div>
          </div>
        </div>
      )}

      {showTour && currentTourStep && (
        <div className="tour-card" role="dialog" aria-label="Panduan BPS System">
          <div className="tour-card-header">
            <h3>{currentTourStep.title}</h3>
            <span className="tour-step-counter">{activeTourStep + 1}/{tourSteps.length}</span>
          </div>
          <p>{currentTourStep.description}</p>
          <div className="tour-actions">
            <button type="button" className="btn btn-secondary" onClick={closeTour}>Lewati</button>
            <div className="tour-actions-group">
              <button type="button" className="btn btn-secondary" onClick={previousTourStep} disabled={activeTourStep === 0}>Kembali</button>
              <button type="button" className="btn btn-primary" onClick={nextTourStep}>
                {activeTourStep === tourSteps.length - 1 ? 'Selesai' : 'Lanjut'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NOTIFICATION CONTAINER */}
      <div className="notification-container">
        {toastNotifications.map(notif => {
          const iconMap = {
            create: <CheckCircle size={20} />,
            update: <Info size={20} />,
            delete: <XCircle size={20} />
          };
          const classMap = {
            create: 'success',
            update: 'update',
            delete: 'delete'
          };
          return (
            <div key={notif.id} className="notification-toast">
              <div className={`notification-icon ${classMap[notif.action] || 'update'}`}>{iconMap[notif.action] || <Bell size={20} />}</div>
              <div className="notification-content">
                <h4>Pembaruan Data: {notif.module}</h4>
                <p>{notif.message}</p>
              </div>
            </div>
          );
        })}
      </div>
      <CetakSuratJalan ref={printComponentRef} />
      <CetakPengiriman ref={pengirimanComponentRef} />
      <CetakOperasional ref={operasionalComponentRef} />
      <CetakFaktur ref={fakturComponentRef} />
      <CetakPembelian ref={pembelianComponentRef} />
      <CetakMemo ref={memoComponentRef} />
      <CetakRekapan ref={rekapanComponentRef} />
      <CetakLaporan ref={reportComponentRef} />
    </div>
  );
}

function MenuItem({ icon, label, active, onClick }) {
  return (
    <div className={`menu-item ${active ? 'active' : ''}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
    </div>
  );
}

function MenuGroup({ id, icon, label, open, active, onToggle, children }) {
  return (
    <div className="menu-group">
      <button type="button" className={`menu-group-trigger ${active ? 'active' : ''}`} onClick={() => onToggle(id)}>
        {icon}
        <span className="menu-group-label">{label}</span>
        <ChevronDown size={16} className={`menu-group-chevron ${open ? 'open' : ''}`} />
      </button>
      <div className={`menu-group-items ${open ? 'open' : ''}`}>
        <div className="menu-group-items-inner">
          {children}
        </div>
      </div>
    </div>
  );
}

export default App;


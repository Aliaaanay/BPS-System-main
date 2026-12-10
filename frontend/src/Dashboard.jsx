import React, { useState, useEffect, useCallback } from 'react';
import api from './api';
import { io } from 'socket.io-client';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { Users, DollarSign, ShoppingCart, ArrowDown, ArrowUp, Loader2, Activity, Package, CheckCircle, Truck, Shield, Bike, BarChart3, Factory, Plus, FileText } from 'lucide-react';
import { formatRupiah } from './utils/format';
const formatCurrency = (value) => formatRupiah(value);

const formatYAxis = (value) => {
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace(/\.0$/, '')}jt`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}rb`;
  return value;
};

const TIME_FILTERS = [
  { id: '1day', label: '1 Hari' },
  { id: '7days', label: '7 Hari' },
  { id: '30days', label: '1 Bulan' },
  { id: '6months', label: '6 Bulan' },
  { id: '12months', label: '12 Bulan' },
  { id: 'customDate', label: 'Pilih Tanggal' }
];

const getTimeFilterLabel = (filterId) => TIME_FILTERS.find(filter => filter.id === filterId)?.label || 'Periode Ini';
const isMonthlyFilter = (filterId) => filterId === '6months' || filterId === '12months';
const normalizeList = (responseData) => Array.isArray(responseData) ? responseData : responseData?.data || [];

const getStatusColor = (status) => {
  const s = status?.toLowerCase();
  if (s === 'terkirim') return '#10b981';      
  if (s === 'sedang terkirim' || s === 'dalam perjalanan') return '#3b82f6'; 
  if (s === 'gagal terkirim') return '#ef4444'; 
  if (s === 'diproses') return '#f59e0b';      
  return '#64748b';                            // Slate/Gray
};

const getStatusIconComponent = (status, size = 18) => {
  const s = status?.toLowerCase();
  if (s === 'dalam perjalanan') return <Bike size={size} />;
  if (s === 'sedang terkirim' || s === 'terkirim') return <Truck size={size} />;
  if (s === 'gagal terkirim') return <Activity size={size} />;
  return <Package size={size} />;
};

function Dashboard({ role, userEmail, onQuickCreate }) {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalSuppliers: 0,
    periodRevenue: 0,
    periodExpense: 0,
    personalTotal: 0,
    personalPending: 0,
    personalSuccess: 0
  });
  const [chartData, setChartData] = useState([]);
  const [expensePieData, setExpensePieData] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rawData, setRawData] = useState(null);
  
  const [timeFilter, setTimeFilter] = useState('30days');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchDashboardData = useCallback(async () => {
      setLoading(true);
      try {
        const [customerRes, supplierRes, operasionalRes, fakturRes, penerbitanRes, pengirimanRes, pembelianRes, usersRes] = await Promise.all([
          api.get('/customers'),
          api.get('/suppliers'),
          api.get('/operasional'),
          api.get('/faktur'),
          api.get('/penerbitan-faktur'),
          api.get('/pengiriman'),
          api.get('/pembelian-bahan'),
          role === 'admin' ? api.get('/users') : Promise.resolve({ data: [] })
        ]);

        setRawData({
           customers: normalizeList(customerRes.data),
           suppliers: normalizeList(supplierRes.data),
           users: normalizeList(usersRes.data),
           operasional: normalizeList(operasionalRes.data),
           faktur: [...normalizeList(fakturRes.data), ...normalizeList(penerbitanRes.data)],
           pengiriman: normalizeList(pengirimanRes.data),
           pembelian: normalizeList(pembelianRes.data)
        });
      } catch (error) {
        console.error("Gagal memuat data dashboard:", error);
      }
      setLoading(false);
    }, [role]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    const backendUrl = api.defaults.baseURL ? api.defaults.baseURL.replace('/api', '') : window.location.origin;
    const socket = io(backendUrl);

    socket.on('data_update', (notification) => {
      if (['Customer', 'Supplier'].includes(notification.module)) {
        fetchDashboardData();
      }
    });

    return () => socket.disconnect();
  }, [fetchDashboardData]);

  useEffect(() => {
    if (!rawData) return;
    
    const now = new Date();
    let startDate = new Date(now);
    
    if (timeFilter === 'customDate') {
      startDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date(now);
      startDate.setHours(0,0,0,0);
    } else if (timeFilter === 'today' || timeFilter === '1day') {
      startDate.setHours(0,0,0,0);
    } else if (timeFilter === '7days') {
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0,0,0,0);
    } else if (timeFilter === '30days') {
      startDate.setDate(now.getDate() - 29);
      startDate.setHours(0,0,0,0);
    } else if (isMonthlyFilter(timeFilter)) {
      const monthCount = timeFilter === '12months' ? 12 : 6;
      startDate.setMonth(now.getMonth() - (monthCount - 1));
      startDate.setDate(1);
      startDate.setHours(0,0,0,0);
    }

    const filterByDate = (dateString) => {
        if (!dateString) return false;
        const d = new Date(dateString);
        const endDate = timeFilter === 'customDate' && selectedDate
          ? new Date(`${selectedDate}T23:59:59.999`)
          : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        return d >= startDate && d <= endDate;
    };

    const { customers, suppliers, users = [], operasional, faktur, pengiriman, pembelian } = rawData;
    const customerUserCount = users.filter(user => user.role === 'customer').length;
    const supplierUserCount = users.filter(user => user.role === 'supplier').length;
    
    const totalCustomers = customers.length + customerUserCount;
    const totalSuppliers = suppliers.length + supplierUserCount;

    const periodRevenue = faktur
      .filter(item => filterByDate(item.tanggal_bayar))
      .reduce((sum, item) => sum + (Number(item.jumlah_bayar) || 0), 0);

    const periodExpense = operasional
      .filter(item => filterByDate(item.tanggal))
      .reduce((sum, item) => sum + (Number(item.keluar) || 0), 0);

    const summary = {};
    
    if (isMonthlyFilter(timeFilter)) {
        const loopMonth = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
        const endMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        while (loopMonth <= endMonth) {
            const monthKey = `${loopMonth.getFullYear()}-${String(loopMonth.getMonth()+1).padStart(2, '0')}`;
            const monthName = loopMonth.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
            summary[monthKey] = { name: monthName, Pemasukan: 0, Pengeluaran: 0 };
            loopMonth.setMonth(loopMonth.getMonth() + 1);
        }
    } else {
        const loopDate = new Date(startDate);
        const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        while (loopDate <= endDate) {
            const offset = loopDate.getTimezoneOffset() * 60000;
            const localISOTime = (new Date(loopDate - offset)).toISOString().split('T')[0];
            const formattedDate = loopDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
            summary[localISOTime] = { name: formattedDate, Pemasukan: 0, Pengeluaran: 0 };
            loopDate.setDate(loopDate.getDate() + 1);
        }
    }

    operasional.forEach(item => {
        if (!item.tanggal || !filterByDate(item.tanggal)) return;
        const d = new Date(item.tanggal);
        const offset = d.getTimezoneOffset() * 60000;
        
        let dateKey;
        let name;
        if (isMonthlyFilter(timeFilter)) {
            dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, '0')}`;
            name = d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
        } else {
            dateKey = (new Date(d - offset)).toISOString().split('T')[0];
            name = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        }
            
        if (!summary[dateKey]) {
            summary[dateKey] = { name, Pemasukan: 0, Pengeluaran: 0 };
        }
        summary[dateKey].Pemasukan += Number(item.masuk) || 0;
        summary[dateKey].Pengeluaran += Number(item.keluar) || 0;
    });

    const sortedChartData = Object.keys(summary)
        .sort((a, b) => a.localeCompare(b))
        .map(key => summary[key]);

    // Build Recent Activities
    const activities = [];
    operasional.forEach(item => {
      if (item.tanggal) {
        activities.push({
          id: `op-${item.id}`,
          date: new Date(item.tanggal),
          type: Number(item.masuk) > 0 ? 'Pemasukan' : 'Pengeluaran',
          desc: item.item,
          amount: Number(item.masuk) > 0 ? item.masuk : item.keluar
        });
      }
    });
    faktur.forEach(item => {
      if (item.tanggal_bayar) {
        activities.push({
          id: `fk-${item.id}`,
          date: new Date(item.tanggal_bayar),
          type: 'Pemasukan',
          desc: `Faktur: ${item.no_faktur || item.customer}`,
          amount: item.jumlah_bayar
        });
      }
    });
    customers.forEach(item => {
      if (item.created_at) {
        activities.push({
          id: `cs-${item.id}`,
          date: new Date(item.created_at),
          type: 'Customer Baru',
          desc: item.nama_customer,
          amount: null
        });
      }
    });
    suppliers.forEach(item => {
      if (item.created_at) {
        activities.push({
          id: `sp-${item.id}`,
          date: new Date(item.created_at),
          type: 'Supplier Baru',
          desc: item.nama_supplier,
          amount: null
        });
      }
    });

    // Role Specific Logic
    let personalTotal = 0;
    let personalPending = 0;
    if (role === 'customer') {
      // 1. Filter Pengiriman milik customer ini
      const myOrders = pengiriman.filter(p => 
        p.kepada?.toLowerCase().includes(userEmail?.split('@')[0].toLowerCase()) || 
        p.alamat?.toLowerCase().includes(userEmail?.split('@')[0].toLowerCase()) ||
        p.kepada?.toLowerCase().includes(userEmail?.toLowerCase())
      );
      
      personalTotal = myOrders.length;
      const pending = myOrders.filter(p => p.status?.toLowerCase() === 'diproses' || !p.status).length;
      personalPending = pending;
      
      // 2. Bangun Pie Chart Data berdasarkan status pengiriman
      const statusGroups = myOrders.reduce((acc, curr) => {
        const s = curr.status || 'Diproses';
        acc[s] = (acc[s] || 0) + 1;
        return acc;
      }, {});
      setExpensePieData(Object.keys(statusGroups).map(key => ({ name: key, value: statusGroups[key] })));

      // 3. Bangun Aktivitas Khusus Customer (Hanya pengiriman & faktur terkait)
      const customerActivities = myOrders.map(o => ({
        id: `pg-${o.id}`,
        date: new Date(o.tanggal || Date.now()),
        type: 'Status Pengiriman',
        desc: `Pesanan ${o.no_po || o.no_surat_jalan || o.id}: ${o.status || 'Diproses'}`,
        status: o.status || 'Diproses',
        amount: null
      })).sort((a, b) => b.date - a.date);
      
      setRecentActivities(customerActivities.slice(0, 6));
    } else if (role === 'supplier') {
      const myDeliveries = pembelian.filter(p => 
        p.sumber_data?.toLowerCase().includes(userEmail?.toLowerCase())
      );
      personalTotal = myDeliveries.reduce((sum, p) => sum + (Number(p.qty_kg) || 0), 0);
      personalPending = myDeliveries.filter(p => p.keterangan_status?.toLowerCase().includes('menunggu')).length;
      
      activities.sort((a, b) => b.date - a.date);
      setRecentActivities(activities.filter(a => a.type.includes('Supplier')).slice(0, 6));
      setExpensePieData([]);
    } else {
      activities.sort((a, b) => b.date - a.date);
      setRecentActivities(activities.slice(0, 6));
      setExpensePieData([]);
    }

    setStats({
      totalCustomers,
      totalSuppliers,
      periodRevenue,
      periodExpense,
      personalTotal,
      personalPending,
      personalSuccess: personalTotal - personalPending
    });
    setChartData(sortedChartData);

  }, [rawData, timeFilter, selectedDate, role, userEmail]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen w-full" style={{ color: 'var(--text-muted)' }}>
        <Loader2 size={32} className="animate-spin mr-3" style={{ color: 'var(--primary)' }} />
        <span className="text-lg font-medium">Memuat Data Dashboard...</span>
      </div>
    );
  }

  const isStaff = role === 'admin';

  const filters = TIME_FILTERS;
  const cashBalance = stats.periodRevenue - stats.periodExpense;
  const quickActions = [
    { label: 'Tambah Faktur', menu: 'Faktur', icon: FileText, tone: '#2563eb' },
    { label: 'Tambah Pembelian', menu: 'Pembelian', icon: ShoppingCart, tone: '#22c55e' },
    { label: 'Tambah Produksi', menu: 'Produksi', icon: Factory, tone: '#f59e0b' },
    { label: 'Tambah Surat Jalan', menu: 'Surat Jalan', icon: Truck, tone: '#ef4444' }
  ];

  // RENDER UNTUK CUSTOMER
  if (role === 'customer') {
    return (
      <div className="dashboard-wrapper">
        <style>{dashboardStyles}</style>
        
        {/* Header Welcome */}
        <div className="welcome-banner mb-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Halo, {userEmail?.split('@')[0]}! 👋</h2>
            <p className="text-white/80 font-medium">Pantau status pesanan dan pengiriman Anda secara real-time.</p>
          </div>
          <div className="hidden md:block">
            <Truck size={48} className="text-white opacity-20" />
          </div>
        </div>

        {/* Stats Grid - Customer KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="dash-card">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <ShoppingCart size={24} />
              </div>
              <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                Total
              </span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Total Pesanan</p>
            <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.personalTotal}</h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Semua pesanan Anda</p>
          </div>
          <div className="dash-card">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(251, 146, 60, 0.1)', color: '#fb923c' }}>
                <Activity size={24} />
              </div>
              <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(251, 146, 60, 0.1)', color: '#fb923c' }}>
                Pending
              </span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Dalam Proses</p>
            <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.personalPending}</h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Menunggu pengiriman</p>
          </div>
          <div className="dash-card">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                <CheckCircle size={24} />
              </div>
              <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                Sukses
              </span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Sudah Terkirim</p>
            <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.personalSuccess}</h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Pesanan selesai</p>
          </div>
          <div className="dash-card" style={{ borderLeft: '4px solid #3b82f6' }}>
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(100, 116, 139, 0.1)', color: '#64748b' }}>
                <Users size={24} />
              </div>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Email Terdaftar</p>
            <h3 className="text-lg font-bold truncate" style={{ color: 'var(--text-strong)' }}>{userEmail}</h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>ID unik pelanggan</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Status Distribution Pie Chart */}
          <div className="dash-card h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h4 className="text-lg font-bold" style={{ color: 'var(--text-strong)' }}>Distribusi Status Pesanan</h4>
            </div>
            {expensePieData.length > 0 ? (
              <>
                <div className="flex-1 min-h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expensePieData} innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                        {expensePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={getStatusColor(entry.name)} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-lg)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  {expensePieData.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2 p-2.5 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: getStatusColor(entry.name) }}></div>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 truncate">{entry.name}</span>
                      <span className="text-xs font-bold" style={{ color: 'var(--text-strong)' }}>({entry.value})</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                <Package size={40} className="mb-2 opacity-20" />
                <p className="text-sm">Belum ada data pesanan</p>
              </div>
            )}
          </div>

          {/* Shipping Activity Log */}
          <div className="lg:col-span-2 dash-card flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h4 className="text-lg font-bold" style={{ color: 'var(--text-strong)' }}>Riwayat Pengiriman Terbaru</h4>
              <Truck size={20} style={{ color: 'var(--primary)' }} />
            </div>
            <div className="flex flex-col gap-3 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
              {recentActivities.length > 0 ? recentActivities.map(act => (
                <div key={act.id} className="flex items-center gap-4 p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                  <div className="w-12 h-12 rounded-full flex items-center justify-center bg-white dark:bg-slate-800 shadow-sm flex-shrink-0">
                    <div 
                      className={act.status?.toLowerCase() === 'gagal terkirim' ? 'animate-shake' : ''} 
                      style={{ color: getStatusColor(act.status), display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      {getStatusIconComponent(act.status, 20)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate text-slate-700 dark:text-slate-200">{act.desc}</div>
                    <div className="text-xs text-muted font-medium mt-1">{act.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                  </div>
                  <div className="text-xs font-bold px-3 py-1 rounded-full flex-shrink-0" style={{ background: `${getStatusColor(act.status)}20`, color: getStatusColor(act.status) }}>
                    {act.status}
                  </div>
                </div>
              )) : (
                <div className="text-center py-10 text-slate-400">
                  <Package size={32} className="mx-auto mb-2 opacity-20" />
                  <p>Belum ada riwayat pengiriman</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RENDER UNTUK SUPPLIER
  if (role === 'supplier') {
    return (
      <div className="dashboard-wrapper">
        <style>{dashboardStyles}</style>
        
        {/* Header Welcome */}
        <div className="welcome-banner mb-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Halo, {userEmail?.split('@')[0]}! 👋</h2>
            <p className="text-white/80 font-medium">Kelola pengiriman bahan dan status kemitraan Anda.</p>
          </div>
          <div className="hidden md:block">
            <Factory size={48} className="text-white opacity-20" />
          </div>
        </div>

        {/* Stats Grid - Supplier KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="dash-card">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                <Package size={24} />
              </div>
              <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                Total
              </span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Total Bahan Terkirim</p>
            <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.personalTotal} <span className="text-lg font-normal text-slate-400">Kg</span></h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Akumulasi pengiriman</p>
          </div>
          <div className="dash-card">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(251, 146, 60, 0.1)', color: '#fb923c' }}>
                <Activity size={24} />
              </div>
              <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(251, 146, 60, 0.1)', color: '#fb923c' }}>
                Pending
              </span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Menunggu Konfirmasi</p>
            <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.personalPending}</h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Pesanan belum dikonfirmasi</p>
          </div>
          <div className="dash-card">
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                <Shield size={24} />
              </div>
              <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
                Status
              </span>
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Status Kemitraan</p>
            <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>Aktif</h3>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Bermitra dengan BPS</p>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Material Delivery Chart */}
          <div className="lg:col-span-2 dash-card">
            <h4 className="text-lg font-bold mb-6" style={{ color: 'var(--text-strong)' }}>Volume Pengiriman Bahan (7 Hari Terakhir)</h4>
            <div className="h-[300px] w-full">
              <ResponsiveContainer>
                <BarChart data={chartData.slice(-7)}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-card)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{fill: 'var(--bg-secondary)'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-lg)'}} formatter={(value) => formatYAxis(value)} />
                  <Bar dataKey="Pemasukan" name="Volume (Kg)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="dash-card flex flex-col">
            <h4 className="text-lg font-bold mb-4" style={{ color: 'var(--text-strong)' }}>Informasi Kemitraan</h4>
            <div className="flex flex-col gap-4">
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Periode Aktif</p>
                <p className="text-sm font-bold" style={{ color: 'var(--text-strong)' }}>2024 - Sekarang</p>
              </div>
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Total Pesanan</p>
                <p className="text-sm font-bold" style={{ color: 'var(--text-strong)' }}>{rawData?.pembelian?.length || 0} Pesanan</p>
              </div>
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Rating Kemitraan</p>
                <p className="text-sm font-bold" style={{ color: '#22c55e' }}>⭐ Terpercaya</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      <style>{dashboardStyles}</style>

      {/* Header Welcome */}
      <div className="welcome-banner mb-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Dashboard Bisnis</h2>
          <p className="text-white/80 font-medium">{isStaff ? 'Pantau kinerja operasional dan keuangan perusahaan' : 'Data loading...'}</p>
        </div>
        <div className="hidden md:block">
          <BarChart3 size={48} className="text-white opacity-20" />
        </div>
      </div>

      {/* Time Filter Tabs */}
      <div className="mb-8 flex justify-center md:justify-start">
        <div className="time-filter-wrap">
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setTimeFilter(filter.id)}
              className={`filter-btn ${timeFilter === filter.id ? 'active' : 'inactive'}`}
            >
              {filter.label}
            </button>
          ))}
          {timeFilter === 'customDate' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="date-filter-input"
            />
          )}
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6 mb-8">
        <div className="dash-card">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
              <Users size={24} />
            </div>
            <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
              <ArrowUp size={14} className="mr-1" /> {stats.totalCustomers > 0 ? 'Aktif' : 'Data'}
            </span>
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Total Pelanggan</p>
          <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.totalCustomers}</h3>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Pelanggan terdaftar</p>
        </div>

        <div className="dash-card">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
              <DollarSign size={24} />
            </div>
            <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
              <ArrowUp size={14} className="mr-1" /> Pendapatan
            </span>
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Pendapatan {getTimeFilterLabel(timeFilter)}</p>
          <h3 className="text-2xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{formatYAxis(stats.periodRevenue)}</h3>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{formatCurrency(stats.periodRevenue)}</p>
        </div>

        <div className="dash-card">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
              <ArrowDown size={24} />
            </div>
            <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
              <ArrowDown size={14} className="mr-1" /> Pengeluaran
            </span>
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Biaya / Pengeluaran</p>
          <h3 className="text-2xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{formatYAxis(stats.periodExpense)}</h3>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{formatCurrency(stats.periodExpense)}</p>
        </div>

        <div className="dash-card">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(37, 99, 235, 0.1)', color: '#2563eb' }}>
              <DollarSign size={24} />
            </div>
            <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: cashBalance >= 0 ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: cashBalance >= 0 ? '#22c55e' : '#ef4444' }}>
              Saldo
            </span>
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Saldo Kas</p>
          <h3 className="text-2xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{formatYAxis(Math.abs(cashBalance))}</h3>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{formatCurrency(cashBalance)}</p>
        </div>

        <div className="dash-card">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}>
              <ShoppingCart size={24} />
            </div>
            <span className="flex items-center text-xs font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#22c55e' }}>
              <ArrowUp size={14} className="mr-1" /> Partner
            </span>
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Total Supplier</p>
          <h3 className="text-3xl font-extrabold" style={{ color: 'var(--text-strong)' }}>{stats.totalSuppliers}</h3>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Supplier aktif</p>
        </div>
      </div>

      {role === 'admin' && (
        <div className="quick-actions-card mb-8">
          <div>
            <h4>Quick Action</h4>
            <p>Akses cepat untuk pekerjaan yang paling sering dilakukan.</p>
          </div>
          <div className="quick-actions-grid">
            {quickActions.map(({ label, menu, icon: Icon, tone }) => (
              <button key={menu} type="button" className="quick-action-btn" onClick={() => onQuickCreate?.(menu)} style={{ '--quick-tone': tone }}>
                <span><Icon size={18} /></span>
                <strong>{label}</strong>
                <Plus size={16} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Charts & Analysis Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Operational Chart */}
        <div className="lg:col-span-2 dash-card">
          <h4 className="text-lg font-bold mb-6" style={{ color: 'var(--text-strong)' }}>Analisis Keuangan Operasional</h4>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPemasukan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPengeluaran" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-card)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                <YAxis 
                  stroke="var(--text-muted)" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={formatYAxis} 
                  dx={-10} 
                  width={60}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-card)', borderRadius: '16px', boxShadow: 'var(--shadow-lg)' }}
                  itemStyle={{ color: 'var(--text-strong)', fontWeight: 'bold' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Area type="monotone" name="Pemasukan" dataKey="Pemasukan" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorPemasukan)" />
                <Area type="monotone" name="Pengeluaran" dataKey="Pengeluaran" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorPengeluaran)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center items-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Pemasukan</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Pengeluaran</span>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Activities */}
        <div className="lg:col-span-1 dash-card flex flex-col min-h-[430px]">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-bold" style={{ color: 'var(--text-strong)' }}>Aktivitas Terbaru</h4>
              <Activity size={20} style={{ color: 'var(--primary)' }} />
            </div>
            
            <div className="flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2 flex-1">
              {recentActivities.length > 0 ? recentActivities.map((act) => (
                <div key={act.id} className="flex items-start gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-card)' }}>
                  <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ 
                    backgroundColor: act.type === 'Pemasukan' ? '#10b981' : act.type === 'Pengeluaran' ? '#ef4444' : 'var(--primary)' 
                  }}></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <p className="text-sm font-semibold" style={{ color: 'var(--text-strong)' }}>{act.desc}</p>
                      {act.amount && <span className="text-xs font-bold" style={{ color: act.type === 'Pemasukan' ? '#10b981' : '#ef4444' }}>
                        {act.type === 'Pemasukan' ? '+' : '-'}{formatYAxis(act.amount)}
                      </span>}
                    </div>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{act.type} • {act.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</p>
                  </div>
                </div>
              )) : (
                <p className="text-sm text-center mt-4" style={{ color: 'var(--text-muted)' }}>Belum ada aktivitas.</p>
              )}
            </div>
        </div>
      </div>
    </div>
  );
}

const dashboardStyles = `
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: var(--border-td);
    border-radius: 10px;
  }

  .dash-card {
    background: var(--bg-card);
    border: 1px solid var(--border-card);
    border-radius: 8px;
    padding: 20px;
    box-shadow: var(--shadow-sm);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    height: 100%;
  }
  .dash-card:hover {
    transform: none;
    box-shadow: var(--shadow-md);
  }

  .quick-actions-card {
    display: grid;
    grid-template-columns: minmax(180px, 0.8fr) minmax(0, 1.6fr);
    gap: 18px;
    align-items: center;
    background: var(--bg-card);
    border: 1px solid var(--border-card);
    border-radius: 8px;
    padding: 20px;
    box-shadow: var(--shadow-sm);
  }

  .quick-actions-card h4 {
    margin: 0 0 6px;
    color: var(--text-strong);
    font-size: 1.05rem;
    font-weight: 800;
  }

  .quick-actions-card p {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.88rem;
    line-height: 1.55;
  }

  .quick-actions-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }

  .quick-action-btn {
    min-height: 66px;
    border: 1px solid var(--border-card);
    border-radius: 8px;
    background: var(--bg-secondary);
    color: var(--text-strong);
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 10px;
    padding: 12px;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
    text-align: left;
  }

  .quick-action-btn:hover {
    transform: none;
    border-color: var(--quick-tone);
    box-shadow: var(--shadow-md);
  }

  .quick-action-btn span {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--quick-tone) 14%, transparent);
    color: var(--quick-tone);
  }

  .quick-action-btn strong {
    font-size: 0.88rem;
    line-height: 1.25;
  }

  .welcome-banner {
    background: linear-gradient(135deg, #0f766e, #0e7490);
    border-radius: 8px;
    padding: 28px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: var(--shadow-md);
  }

  @media (max-width: 1100px) {
    .quick-actions-card { grid-template-columns: 1fr; }
    .quick-actions-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (max-width: 620px) {
    .quick-actions-grid { grid-template-columns: 1fr; }
  }

  .icon-box {
    width: 48px;
    height: 48px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .stat-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-muted);
    margin-bottom: 2px;
  }
  .stat-value {
    font-size: 1.5rem;
    font-weight: 800;
    color: var(--text-strong);
    line-height: 1;
  }

  .time-filter-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    background: var(--bg-secondary);
    padding: 6px;
    border-radius: 8px;
    width: max-content;
    max-width: 100%;
  }

  .date-filter-input {
    min-height: 36px;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--border-card);
    background: var(--bg-card);
    color: var(--text-strong);
    font-size: 0.875rem;
    font-weight: 600;
    outline: none;
  }

  .date-filter-input:focus {
    border-color: var(--primary);
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
  }

  .filter-btn {
    padding: 8px 18px;
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 600;
    transition: all 0.2s;
    border: none;
    cursor: pointer;
  }
  .filter-btn.active {
    background: var(--bg-card);
    color: var(--primary);
    box-shadow: var(--shadow-sm);
  }

  .dash-card h4,
  .quick-actions-card h4 {
    letter-spacing: 0;
  }

  .dash-card .recharts-wrapper text {
    font-family: inherit;
  }

  .recharts-default-tooltip {
    border-radius: 8px !important;
    box-shadow: var(--shadow-md) !important;
  }

  @media (max-width: 768px) {
    .dash-card {
      padding: 16px;
    }

    .welcome-banner {
      padding: 22px;
    }

    .time-filter-wrap {
      width: 100%;
    }

    .filter-btn {
      flex: 1;
      padding-inline: 10px;
    }
  }

  .animate-shake {
    animation: shake 0.6s cubic-bezier(.36,.07,.19,.97) both infinite;
    transform: translate3d(0, 0, 0);
    backface-visibility: hidden;
    perspective: 1000px;
  }

  @keyframes shake {
    10%, 90% { transform: translate3d(-1px, 0, 0); }
    20%, 80% { transform: translate3d(2px, 0, 0); }
    30%, 50%, 70% { transform: translate3d(-3px, 0, 0); }
    40%, 60% { transform: translate3d(3px, 0, 0); }
  }

  .filter-btn.inactive {
    background: transparent;
    color: var(--text-muted);
  }
`;

export default Dashboard;

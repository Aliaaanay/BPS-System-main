import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Edit,
  Flag,
  Kanban,
  Layers,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
  X
} from 'lucide-react';
import api from './api';

const KANBAN_COLUMNS = [
  { key: 'To Do', label: 'To Do', accent: '#64748b', softBg: 'rgba(100, 116, 139, 0.12)' },
  { key: 'In Progress', label: 'In Progress', accent: '#2563eb', softBg: 'rgba(37, 99, 235, 0.12)' },
  { key: 'Review', label: 'Review', accent: '#d97706', softBg: 'rgba(217, 119, 6, 0.14)' },
  { key: 'Done', label: 'Done', accent: '#059669', softBg: 'rgba(5, 150, 105, 0.12)' }
];

const PRIORITY_STYLE = {
  High: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.12)' },
  Medium: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)' },
  Low: { color: '#059669', bg: 'rgba(5, 150, 105, 0.12)' }
};

const TYPE_STYLE = {
  'User Story': { color: '#4f46e5', bg: 'rgba(79, 70, 229, 0.12)' },
  Task: { color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)' },
  Bug: { color: '#e11d48', bg: 'rgba(225, 29, 72, 0.12)' },
  Improvement: { color: '#0d9488', bg: 'rgba(13, 148, 136, 0.12)' }
};

const SPRINT_STATUS_STYLE = {
  Planning: { color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' },
  Aktif: { color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)' },
  Selesai: { color: '#059669', bg: 'rgba(5, 150, 105, 0.14)' }
};

const SCRUM_STAGES = [
  {
    step: '01',
    title: 'Product Backlog',
    desc: 'Menghimpun seluruh kebutuhan fitur, perbaikan bug, dan permintaan stakeholder (Admin, Customer, Supplier) lengkap dengan prioritas dan estimasi Story Points.'
  },
  {
    step: '02',
    title: 'Sprint Planning',
    desc: 'Memilih item dari Product Backlog ke dalam satu siklus Sprint (misalnya 1–2 minggu) beserta Sprint Goal yang terukur.'
  },
  {
    step: '03',
    title: 'Daily Scrum & Kanban Board',
    desc: 'Memantau progres harian tugas melalui papan Kanban (To Do → In Progress → Review → Done) serta mengidentifikasi hambatan sejak dini.'
  },
  {
    step: '04',
    title: 'Sprint Review',
    desc: 'Meninjau hasil pekerjaan pada status Review/Done bersama seluruh pihak terkait sebelum fitur dinyatakan selesai.'
  },
  {
    step: '05',
    title: 'Sprint Retrospective',
    desc: 'Mencatat hal yang berjalan baik, area perbaikan, dan rencana aksi nyata untuk meningkatkan kecepatan & kualitas Sprint berikutnya.'
  }
];

const emptyItemForm = {
  judul: '',
  deskripsi: '',
  sprint_id: '',
  tipe: 'User Story',
  prioritas: 'Medium',
  status: 'Backlog',
  story_points: 3,
  pic: ''
};

const emptySprintForm = {
  nama_sprint: '',
  goal: '',
  tanggal_mulai: '',
  tanggal_selesai: '',
  status: 'Planning',
  catatan_retro: ''
};

const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

function AgileScrum({ userEmail = '', role = 'customer', onNotify }) {
  const [sprints, setSprints] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [activeTab, setActiveTab] = useState('board');
  const [selectedSprintId, setSelectedSprintId] = useState('auto');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [draggedItemId, setDraggedItemId] = useState(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemForm, setItemForm] = useState(emptyItemForm);

  const [sprintModalOpen, setSprintModalOpen] = useState(false);
  const [editingSprintId, setEditingSprintId] = useState(null);
  const [sprintForm, setSprintForm] = useState(emptySprintForm);

  const [retroSprintId, setRetroSprintId] = useState('');
  const [retroDraft, setRetroDraft] = useState(null);
  const [retroSavedNotice, setRetroSavedNotice] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(null);

  const notify = useCallback((action, message) => {
    if (typeof onNotify === 'function') {
      onNotify({ module: 'Agile Scrum', action, message });
    }
  }, [onNotify]);

  const applyScrumOverview = useCallback((payload) => {
    const nextSprints = Array.isArray(payload?.sprints) ? payload.sprints : [];
    const nextItems = Array.isArray(payload?.items) ? payload.items : [];
    setSprints(nextSprints);
    setItems(nextItems);
    setErrorMsg('');

    setSelectedSprintId(prev => {
      if (prev === 'auto') {
        const active = nextSprints.find(s => s.status === 'Aktif') || nextSprints[0];
        return active ? String(active.id) : 'ALL';
      }
      if (prev !== 'ALL' && !nextSprints.some(s => String(s.id) === String(prev))) {
        const active = nextSprints.find(s => s.status === 'Aktif') || nextSprints[0];
        return active ? String(active.id) : 'ALL';
      }
      return prev;
    });

    setRetroSprintId(prev => {
      if (prev && nextSprints.some(s => String(s.id) === String(prev))) return prev;
      const target = nextSprints.find(s => s.status === 'Aktif') || nextSprints[0];
      return target ? String(target.id) : '';
    });
  }, []);

  const loadScrumData = useCallback(async () => {
    try {
      const response = await api.get('/scrum/overview');
      applyScrumOverview(response.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal memuat data Agile Scrum.');
    } finally {
      setLoading(false);
    }
  }, [applyScrumOverview]);

  useEffect(() => {
    let cancelled = false;
    api.get('/scrum/overview')
      .then((response) => {
        if (!cancelled) applyScrumOverview(response.data);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err.response?.data?.message || 'Gagal memuat data Agile Scrum.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyScrumOverview]);

  useEffect(() => {
    const backendUrl = api.defaults.baseURL ? api.defaults.baseURL.replace('/api', '') : window.location.origin;
    const socket = io(backendUrl);
    socket.on('data_update', (notification) => {
      if (notification.module === 'Agile Scrum') {
        loadScrumData();
      }
    });
    return () => socket.disconnect();
  }, [loadScrumData]);

  const activeRetroSprint = useMemo(
    () => sprints.find(s => String(s.id) === String(retroSprintId)) || null,
    [sprints, retroSprintId]
  );

  const retroText = retroDraft !== null ? retroDraft : (activeRetroSprint?.catatan_retro || '');

  const activeSprint = useMemo(
    () => sprints.find(s => s.status === 'Aktif') || null,
    [sprints]
  );

  const selectedSprint = useMemo(
    () => (selectedSprintId !== 'ALL' && selectedSprintId !== 'auto'
      ? sprints.find(s => String(s.id) === String(selectedSprintId)) || null
      : null),
    [sprints, selectedSprintId]
  );

  const sprintLookup = useMemo(() => {
    const map = new Map();
    sprints.forEach(s => map.set(s.id, s));
    return map;
  }, [sprints]);

  const metrics = useMemo(() => {
    const scopeItems = selectedSprintId !== 'ALL' && selectedSprintId !== 'auto'
      ? items.filter(it => String(it.sprint_id) === String(selectedSprintId))
      : items;

    const totalPoints = scopeItems.reduce((sum, it) => sum + (Number(it.story_points) || 0), 0);
    const donePoints = scopeItems
      .filter(it => it.status === 'Done')
      .reduce((sum, it) => sum + (Number(it.story_points) || 0), 0);

    const progress = totalPoints > 0 ? Math.round((donePoints / totalPoints) * 100) : 0;
    const backlogCount = items.filter(it => !it.sprint_id || it.status === 'Backlog').length;
    const inProgressCount = scopeItems.filter(it => it.status === 'In Progress').length;
    const doneCount = scopeItems.filter(it => it.status === 'Done').length;

    return {
      totalItems: scopeItems.length,
      totalPoints,
      donePoints,
      progress,
      backlogCount,
      inProgressCount,
      doneCount
    };
  }, [items, selectedSprintId]);

  const filteredBoardItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter(item => {
      if (item.status === 'Backlog') return false;
      if (selectedSprintId !== 'ALL' && selectedSprintId !== 'auto') {
        if (String(item.sprint_id) !== String(selectedSprintId)) return false;
      }
      if (filterPriority !== 'ALL' && item.prioritas !== filterPriority) return false;
      if (filterType !== 'ALL' && item.tipe !== filterType) return false;
      if (q) {
        const hay = `${item.judul} ${item.deskripsi || ''} ${item.pic || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedSprintId, filterPriority, filterType, searchQuery]);

  const backlogItems = useMemo(
    () => items.filter(it => !it.sprint_id || it.status === 'Backlog'),
    [items]
  );

  const sprintAssignedItems = useMemo(
    () => items.filter(it => it.sprint_id && it.status !== 'Backlog'),
    [items]
  );

  const openCreateItem = (defaultStatus = 'To Do', defaultSprintId = '') => {
    const sprintValue = defaultStatus === 'Backlog'
      ? ''
      : (defaultSprintId || (selectedSprintId !== 'ALL' && selectedSprintId !== 'auto' ? selectedSprintId : (activeSprint ? String(activeSprint.id) : '')));

    setEditingItemId(null);
    setItemForm({
      ...emptyItemForm,
      sprint_id: sprintValue,
      status: sprintValue ? (defaultStatus === 'Backlog' ? 'To Do' : defaultStatus) : 'Backlog',
      pic: userEmail || ''
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setEditingItemId(item.id);
    setItemForm({
      judul: item.judul || '',
      deskripsi: item.deskripsi || '',
      sprint_id: item.sprint_id ? String(item.sprint_id) : '',
      tipe: item.tipe || 'User Story',
      prioritas: item.prioritas || 'Medium',
      status: item.status || 'Backlog',
      story_points: item.story_points ?? 1,
      pic: item.pic || ''
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = async (event) => {
    event.preventDefault();
    if (!itemForm.judul.trim()) {
      setErrorMsg('Judul task / user story wajib diisi.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const payload = {
        ...itemForm,
        sprint_id: itemForm.sprint_id ? Number(itemForm.sprint_id) : null,
        story_points: Number(itemForm.story_points) || 1
      };

      if (editingItemId) {
        await api.put(`/scrum/items/${editingItemId}`, payload);
        notify('update', `Item "${payload.judul}" berhasil diperbarui.`);
      } else {
        await api.post('/scrum/items', payload);
        notify('create', `Item "${payload.judul}" berhasil ditambahkan.`);
      }

      setItemModalOpen(false);
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal menyimpan item Scrum.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveStatus = async (item, nextStatus) => {
    try {
      await api.patch(`/scrum/items/${item.id}/status`, {
        status: nextStatus,
        sprint_id: nextStatus === 'Backlog' ? null : item.sprint_id
      });
      notify('update', `"${item.judul}" dipindahkan ke ${nextStatus}.`);
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal memindahkan status.');
    }
  };

  const handleAssignSprint = async (item, nextSprintId) => {
    try {
      const sprintIdNum = nextSprintId ? Number(nextSprintId) : null;
      await api.put(`/scrum/items/${item.id}`, {
        sprint_id: sprintIdNum,
        status: sprintIdNum ? (item.status === 'Backlog' ? 'To Do' : item.status) : 'Backlog'
      });
      notify('update', sprintIdNum ? `"${item.judul}" dimasukkan ke Sprint.` : `"${item.judul}" dikembalikan ke Backlog.`);
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal memperbarui penugasan Sprint.');
    }
  };

  const openCreateSprint = () => {
    setEditingSprintId(null);
    setSprintForm(emptySprintForm);
    setSprintModalOpen(true);
  };

  const openEditSprint = (sprint) => {
    setEditingSprintId(sprint.id);
    setSprintForm({
      nama_sprint: sprint.nama_sprint || '',
      goal: sprint.goal || '',
      tanggal_mulai: sprint.tanggal_mulai || '',
      tanggal_selesai: sprint.tanggal_selesai || '',
      status: sprint.status || 'Planning',
      catatan_retro: sprint.catatan_retro || ''
    });
    setSprintModalOpen(true);
  };

  const handleSaveSprint = async (event) => {
    event.preventDefault();
    if (!sprintForm.nama_sprint.trim()) {
      setErrorMsg('Nama Sprint wajib diisi.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      if (editingSprintId) {
        await api.put(`/scrum/sprints/${editingSprintId}`, sprintForm);
        notify('update', `Sprint "${sprintForm.nama_sprint}" diperbarui.`);
      } else {
        const res = await api.post('/scrum/sprints', sprintForm);
        if (res.data?.data?.id) {
          setSelectedSprintId(String(res.data.data.id));
        }
        notify('create', `Sprint "${sprintForm.nama_sprint}" berhasil dibuat.`);
      }
      setSprintModalOpen(false);
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal menyimpan Sprint.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickSprintStatus = async (sprint, nextStatus) => {
    try {
      await api.put(`/scrum/sprints/${sprint.id}`, { status: nextStatus });
      notify('update', `Status "${sprint.nama_sprint}" diubah menjadi ${nextStatus}.`);
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal memperbarui status Sprint.');
    }
  };

  const handleSaveRetro = async (event) => {
    event.preventDefault();
    if (!retroSprintId) return;
    setSaving(true);
    try {
      await api.put(`/scrum/sprints/${retroSprintId}`, { catatan_retro: retroText });
      setRetroDraft(null);
      setRetroSavedNotice('Catatan Sprint Retrospective berhasil disimpan ke database.');
      notify('update', 'Catatan Sprint Retrospective diperbarui.');
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal menyimpan catatan Retrospective.');
    } finally {
      setSaving(false);
    }
  };

  const executeConfirmDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      if (confirmDelete.type === 'item') {
        await api.delete(`/scrum/items/${confirmDelete.id}`);
        notify('delete', `Item "${confirmDelete.title}" dihapus.`);
      } else {
        await api.delete(`/scrum/sprints/${confirmDelete.id}`);
        notify('delete', `Sprint "${confirmDelete.title}" dihapus.`);
      }
      setConfirmDelete(null);
      await loadScrumData();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Gagal menghapus data.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="scrum-page">
      <style>{`
        .scrum-page { display: flex; flex-direction: column; gap: 20px; }
        .scrum-hero {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          padding: 24px;
          border-radius: 18px;
          background: linear-gradient(135deg, rgba(14, 116, 144, 0.12), rgba(79, 70, 229, 0.1));
          border: 1px solid var(--border-card);
          box-shadow: var(--shadow-sm);
        }
        .scrum-hero h2 { margin: 0 0 6px; font-size: 1.55rem; font-weight: 800; color: var(--text-strong); display: flex; align-items: center; gap: 10px; }
        .scrum-hero p { margin: 0; color: var(--text-muted); line-height: 1.55; max-width: 720px; }
        .scrum-hero-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .scrum-role-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 0.78rem;
          font-weight: 700;
          background: var(--bg-badge);
          color: var(--text-badge);
          text-transform: capitalize;
        }
        .scrum-kpis {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          gap: 14px;
        }
        .scrum-kpi-card {
          padding: 18px;
          border-radius: 16px;
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          box-shadow: var(--shadow-sm);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .scrum-kpi-label { font-size: 0.82rem; font-weight: 700; color: var(--text-muted); display: flex; align-items: center; justify-content: space-between; }
        .scrum-kpi-value { font-size: 1.5rem; font-weight: 800; color: var(--text-strong); }
        .scrum-kpi-sub { font-size: 0.8rem; color: var(--text-muted); }
        .scrum-progress-track { width: 100%; height: 8px; border-radius: 999px; background: var(--bg-secondary); overflow: hidden; }
        .scrum-progress-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--primary), #10b981); transition: width 0.3s ease; }

        .scrum-tabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          padding: 6px;
          border-radius: 14px;
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          width: fit-content;
        }
        .scrum-tab-btn {
          border: none;
          background: transparent;
          color: var(--text-muted);
          font-weight: 700;
          font-size: 0.9rem;
          padding: 10px 16px;
          border-radius: 10px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: all 0.2s ease;
        }
        .scrum-tab-btn.active {
          background: var(--primary);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(14, 116, 144, 0.22);
        }

        .scrum-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
          padding: 16px;
          border-radius: 16px;
          background: var(--bg-card);
          border: 1px solid var(--border-card);
        }
        .scrum-search-box {
          flex: 1;
          min-width: 200px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid var(--border-input);
          background: var(--bg-input);
        }
        .scrum-search-box input {
          border: none;
          outline: none;
          background: transparent;
          color: var(--text-strong);
          padding: 10px 0;
          width: 100%;
          font: inherit;
        }
        .scrum-select {
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid var(--border-input);
          background: var(--bg-input);
          color: var(--text-strong);
          font: inherit;
          font-size: 0.88rem;
          font-weight: 600;
        }

        .scrum-sprint-banner {
          padding: 16px 20px;
          border-radius: 14px;
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .scrum-sprint-banner h4 { margin: 0 0 4px; color: var(--text-strong); font-size: 1.05rem; display: flex; align-items: center; gap: 8px; }
        .scrum-sprint-banner p { margin: 0; color: var(--text-muted); font-size: 0.88rem; }

        .scrum-board {
          display: grid;
          grid-template-columns: repeat(4, minmax(250px, 1fr));
          gap: 16px;
          align-items: start;
        }
        .scrum-col {
          background: var(--bg-surface);
          border: 1px solid var(--border-card);
          border-radius: 16px;
          padding: 14px;
          min-height: 360px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          transition: border-color 0.2s ease, background 0.2s ease;
        }
        .scrum-col-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--border-card);
        }
        .scrum-col-title { display: flex; align-items: center; gap: 8px; font-weight: 800; color: var(--text-strong); font-size: 0.95rem; }
        .scrum-col-dot { width: 10px; height: 10px; border-radius: 50%; }
        .scrum-col-count {
          padding: 2px 9px;
          border-radius: 999px;
          font-size: 0.78rem;
          font-weight: 800;
        }
        .scrum-col-add {
          border: 1px dashed var(--border-input);
          background: transparent;
          color: var(--text-muted);
          border-radius: 10px;
          padding: 8px;
          cursor: pointer;
          font-weight: 700;
          font-size: 0.82rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        .scrum-col-add:hover { border-color: var(--primary); color: var(--primary); }

        .scrum-card {
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          border-radius: 14px;
          padding: 14px;
          box-shadow: var(--shadow-sm);
          display: flex;
          flex-direction: column;
          gap: 10px;
          cursor: grab;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .scrum-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
        .scrum-card-badges { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .scrum-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 800;
        }
        .scrum-card-title { margin: 0; font-size: 0.94rem; font-weight: 700; color: var(--text-strong); line-height: 1.4; }
        .scrum-card-desc { margin: 0; font-size: 0.82rem; color: var(--text-muted); line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .scrum-card-meta { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.76rem; color: var(--text-muted); padding-top: 4px; border-top: 1px solid var(--border-td); }
        .scrum-card-actions { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
        .scrum-icon-btn {
          border: 1px solid var(--border-card);
          background: var(--bg-secondary);
          color: var(--text-main);
          border-radius: 8px;
          padding: 5px 8px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          font-size: 0.75rem;
          font-weight: 700;
        }
        .scrum-icon-btn:hover { border-color: var(--primary); color: var(--primary); }
        .scrum-icon-btn.danger:hover { border-color: #ef4444; color: #ef4444; }
        .scrum-icon-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        .scrum-section {
          background: var(--bg-card);
          border: 1px solid var(--border-card);
          border-radius: 16px;
          padding: 20px;
          box-shadow: var(--shadow-sm);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .scrum-section-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
        .scrum-section-head h3 { margin: 0; font-size: 1.12rem; color: var(--text-strong); display: flex; align-items: center; gap: 8px; }
        .scrum-sprint-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
        .scrum-sprint-card {
          padding: 16px;
          border-radius: 14px;
          background: var(--bg-surface);
          border: 1px solid var(--border-card);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .scrum-table-wrap { overflow-x: auto; }
        .scrum-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
        .scrum-table th { text-align: left; padding: 12px; background: var(--bg-th); color: var(--text-th); font-weight: 700; border-bottom: 1px solid var(--border-card); }
        .scrum-table td { padding: 12px; border-bottom: 1px solid var(--border-td); color: var(--text-main); vertical-align: middle; }
        .scrum-table tr:hover td { background: var(--bg-hover-tr); }

        .scrum-stages-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
        .scrum-stage-card {
          padding: 18px;
          border-radius: 14px;
          background: var(--bg-surface);
          border: 1px solid var(--border-card);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .scrum-stage-num { font-size: 0.78rem; font-weight: 900; color: var(--primary); letter-spacing: 0.08em; }
        .scrum-stage-card h4 { margin: 0; color: var(--text-strong); font-size: 1rem; }
        .scrum-stage-card p { margin: 0; color: var(--text-muted); font-size: 0.85rem; line-height: 1.55; }

        .scrum-alert {
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 0.88rem;
          font-weight: 600;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .scrum-alert.error { background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.3); color: #dc2626; }
        .scrum-alert.success { background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.3); color: #059669; }

        @media (max-width: 1120px) { .scrum-board { grid-template-columns: repeat(2, minmax(240px, 1fr)); } }
        @media (max-width: 680px) { .scrum-board { grid-template-columns: 1fr; } }
      `}</style>

      {/* HERO */}
      <div className="scrum-hero">
        <div>
          <h2>
            <Kanban size={24} color="var(--primary)" />
            Metode Agile Scrum
            <span className="scrum-role-pill"><Users size={13} /> Akses: {role}</span>
          </h2>
          <p>
            Pengelolaan pengembangan & operasional BPS System menggunakan kerangka kerja <strong>Agile Scrum</strong>:
            Product Backlog, Sprint Planning, Kanban Board (To Do, In Progress, Review, Done), hingga Sprint Retrospective yang tersimpan di MySQL.
          </p>
        </div>
        <div className="scrum-hero-actions">
          <button type="button" className="btn btn-secondary" onClick={openCreateSprint}>
            <Plus size={17} /> Buat Sprint
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openCreateItem(activeTab === 'backlog' ? 'Backlog' : 'To Do')}>
            <Plus size={17} /> Tambah User Story / Task
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="scrum-alert error">
          <span>{errorMsg}</span>
          <button type="button" className="scrum-icon-btn" onClick={() => setErrorMsg('')}><X size={14} /></button>
        </div>
      )}

      {/* KPI CARDS */}
      <div className="scrum-kpis">
        <div className="scrum-kpi-card">
          <div className="scrum-kpi-label">Sprint Aktif <Play size={16} color="var(--primary)" /></div>
          <div className="scrum-kpi-value" style={{ fontSize: '1.15rem' }}>
            {activeSprint ? activeSprint.nama_sprint : 'Belum Ada Sprint Aktif'}
          </div>
          <div className="scrum-kpi-sub">
            {activeSprint
              ? `${formatDate(activeSprint.tanggal_mulai)} – ${formatDate(activeSprint.tanggal_selesai)}`
              : `${sprints.length} total sprint terdaftar`}
          </div>
        </div>

        <div className="scrum-kpi-card">
          <div className="scrum-kpi-label">Progress Story Points <Target size={16} color="#10b981" /></div>
          <div className="scrum-kpi-value">{metrics.donePoints} / {metrics.totalPoints} SP</div>
          <div className="scrum-progress-track">
            <div className="scrum-progress-fill" style={{ width: `${metrics.progress}%` }} />
          </div>
          <div className="scrum-kpi-sub">{metrics.progress}% selesai ({metrics.doneCount} dari {metrics.totalItems} item)</div>
        </div>

        <div className="scrum-kpi-card">
          <div className="scrum-kpi-label">Sedang Dikerjakan <Sparkles size={16} color="#2563eb" /></div>
          <div className="scrum-kpi-value">{metrics.inProgressCount}</div>
          <div className="scrum-kpi-sub">Task berstatus In Progress</div>
        </div>

        <div className="scrum-kpi-card">
          <div className="scrum-kpi-label">Product Backlog <Layers size={16} color="#d97706" /></div>
          <div className="scrum-kpi-value">{metrics.backlogCount}</div>
          <div className="scrum-kpi-sub">Item siap dijadwalkan ke Sprint</div>
        </div>
      </div>

      {/* TABS */}
      <div className="scrum-tabs">
        <button type="button" className={`scrum-tab-btn ${activeTab === 'board' ? 'active' : ''}`} onClick={() => setActiveTab('board')}>
          <Kanban size={17} /> Kanban Sprint Board
        </button>
        <button type="button" className={`scrum-tab-btn ${activeTab === 'backlog' ? 'active' : ''}`} onClick={() => setActiveTab('backlog')}>
          <Layers size={17} /> Product Backlog &amp; Sprint
        </button>
        <button type="button" className={`scrum-tab-btn ${activeTab === 'guide' ? 'active' : ''}`} onClick={() => setActiveTab('guide')}>
          <CheckCircle2 size={17} /> Alur Scrum &amp; Retrospective
        </button>
      </div>

      {loading ? (
        <div className="loading-container">
          <Loader2 size={28} className="loading-spin" />
          <span>Memuat data Agile Scrum...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: KANBAN SPRINT BOARD */}
          {activeTab === 'board' && (
            <>
              <div className="scrum-toolbar">
                <select
                  className="scrum-select"
                  value={selectedSprintId}
                  onChange={(e) => setSelectedSprintId(e.target.value)}
                  aria-label="Pilih Sprint"
                >
                  <option value="ALL">Semua Sprint</option>
                  {sprints.map(sp => (
                    <option key={sp.id} value={String(sp.id)}>
                      {sp.nama_sprint} ({sp.status})
                    </option>
                  ))}
                </select>

                <div className="scrum-search-box">
                  <Search size={16} color="var(--text-muted)" />
                  <input
                    type="text"
                    placeholder="Cari task, deskripsi, atau PIC..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <select className="scrum-select" value={filterType} onChange={(e) => setFilterType(e.target.value)} aria-label="Filter Tipe">
                  <option value="ALL">Semua Tipe</option>
                  <option value="User Story">User Story</option>
                  <option value="Task">Task</option>
                  <option value="Bug">Bug</option>
                  <option value="Improvement">Improvement</option>
                </select>

                <select className="scrum-select" value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} aria-label="Filter Prioritas">
                  <option value="ALL">Semua Prioritas</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              {selectedSprint && (
                <div className="scrum-sprint-banner">
                  <div>
                    <h4>
                      <Target size={18} color="var(--primary)" />
                      {selectedSprint.nama_sprint}
                      <span
                        className="scrum-pill"
                        style={{
                          color: SPRINT_STATUS_STYLE[selectedSprint.status]?.color,
                          background: SPRINT_STATUS_STYLE[selectedSprint.status]?.bg
                        }}
                      >
                        {selectedSprint.status}
                      </span>
                    </h4>
                    <p>{selectedSprint.goal || 'Belum ada Sprint Goal.'}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.84rem', fontWeight: 600 }}>
                    <Calendar size={15} />
                    {formatDate(selectedSprint.tanggal_mulai)} – {formatDate(selectedSprint.tanggal_selesai)}
                  </div>
                </div>
              )}

              <div className="scrum-board">
                {KANBAN_COLUMNS.map((col, colIndex) => {
                  const colItems = filteredBoardItems.filter(it => it.status === col.key);
                  const prevCol = colIndex > 0 ? KANBAN_COLUMNS[colIndex - 1] : null;
                  const nextCol = colIndex < KANBAN_COLUMNS.length - 1 ? KANBAN_COLUMNS[colIndex + 1] : null;

                  return (
                    <div
                      key={col.key}
                      className="scrum-col"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (!draggedItemId) return;
                        const dragged = items.find(it => it.id === draggedItemId);
                        setDraggedItemId(null);
                        if (dragged && dragged.status !== col.key) {
                          handleMoveStatus(dragged, col.key);
                        }
                      }}
                    >
                      <div className="scrum-col-head">
                        <div className="scrum-col-title">
                          <span className="scrum-col-dot" style={{ background: col.accent }} />
                          {col.label}
                        </div>
                        <span className="scrum-col-count" style={{ color: col.accent, background: col.softBg }}>
                          {colItems.length}
                        </span>
                      </div>

                      {colItems.map(item => {
                        const typeSty = TYPE_STYLE[item.tipe] || TYPE_STYLE.Task;
                        const prioSty = PRIORITY_STYLE[item.prioritas] || PRIORITY_STYLE.Medium;
                        const sprintObj = item.sprint_id ? sprintLookup.get(item.sprint_id) : null;

                        return (
                          <article
                            key={item.id}
                            className="scrum-card"
                            draggable
                            onDragStart={() => setDraggedItemId(item.id)}
                            onDragEnd={() => setDraggedItemId(null)}
                          >
                            <div className="scrum-card-badges">
                              <span className="scrum-pill" style={{ color: typeSty.color, background: typeSty.bg }}>
                                {item.tipe}
                              </span>
                              <span className="scrum-pill" style={{ color: prioSty.color, background: prioSty.bg }}>
                                <Flag size={10} /> {item.prioritas}
                              </span>
                              <span className="scrum-pill" style={{ color: 'var(--text-strong)', background: 'var(--bg-secondary)' }}>
                                {item.story_points} SP
                              </span>
                            </div>

                            <h5 className="scrum-card-title">{item.judul}</h5>
                            {item.deskripsi && <p className="scrum-card-desc">{item.deskripsi}</p>}

                            <div className="scrum-card-meta">
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>
                                PIC: <strong>{item.pic || 'Belum ditentukan'}</strong>
                              </span>
                              {selectedSprintId === 'ALL' && sprintObj && (
                                <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                                  #{sprintObj.id}
                                </span>
                              )}
                            </div>

                            <div className="scrum-card-actions">
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <button
                                  type="button"
                                  className="scrum-icon-btn"
                                  disabled={!prevCol}
                                  title={prevCol ? `Pindah ke ${prevCol.label}` : 'Kolom paling kiri'}
                                  onClick={() => prevCol && handleMoveStatus(item, prevCol.key)}
                                >
                                  <ArrowLeft size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="scrum-icon-btn"
                                  disabled={!nextCol}
                                  title={nextCol ? `Pindah ke ${nextCol.label}` : 'Sudah Done'}
                                  onClick={() => nextCol && handleMoveStatus(item, nextCol.key)}
                                >
                                  <ArrowRight size={13} />
                                </button>
                              </div>

                              <div style={{ display: 'flex', gap: '4px' }}>
                                <button
                                  type="button"
                                  className="scrum-icon-btn"
                                  title="Kembalikan ke Product Backlog"
                                  onClick={() => handleMoveStatus(item, 'Backlog')}
                                >
                                  <RotateCcw size={13} />
                                </button>
                                <button type="button" className="scrum-icon-btn" title="Edit" onClick={() => openEditItem(item)}>
                                  <Edit size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="scrum-icon-btn danger"
                                  title="Hapus"
                                  onClick={() => setConfirmDelete({ type: 'item', id: item.id, title: item.judul })}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}

                      <button type="button" className="scrum-col-add" onClick={() => openCreateItem(col.key)}>
                        <Plus size={14} /> Tambah di {col.label}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: PRODUCT BACKLOG & SPRINT */}
          {activeTab === 'backlog' && (
            <>
              <div className="scrum-section">
                <div className="scrum-section-head">
                  <h3><Play size={18} color="var(--primary)" /> Daftar Sprint</h3>
                  <button type="button" className="btn btn-primary" onClick={openCreateSprint}>
                    <Plus size={16} /> Buat Sprint Baru
                  </button>
                </div>

                <div className="scrum-sprint-grid">
                  {sprints.map(sp => {
                    const spItems = items.filter(it => it.sprint_id === sp.id);
                    const spDone = spItems.filter(it => it.status === 'Done').length;
                    const stSty = SPRINT_STATUS_STYLE[sp.status] || SPRINT_STATUS_STYLE.Planning;

                    return (
                      <div key={sp.id} className="scrum-sprint-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <strong style={{ color: 'var(--text-strong)', fontSize: '0.98rem' }}>{sp.nama_sprint}</strong>
                          <span className="scrum-pill" style={{ color: stSty.color, background: stSty.bg }}>{sp.status}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                          {sp.goal || 'Belum ada Sprint Goal.'}
                        </p>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                          <span>{formatDate(sp.tanggal_mulai)} – {formatDate(sp.tanggal_selesai)}</span>
                          <span><strong>{spDone}/{spItems.length}</strong> task selesai</span>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '6px' }}>
                          {sp.status === 'Planning' && (
                            <button type="button" className="scrum-icon-btn" onClick={() => handleQuickSprintStatus(sp, 'Aktif')}>
                              <Play size={12} /> Mulai Sprint
                            </button>
                          )}
                          {sp.status === 'Aktif' && (
                            <button type="button" className="scrum-icon-btn" onClick={() => handleQuickSprintStatus(sp, 'Selesai')}>
                              <CheckCircle2 size={12} /> Selesaikan
                            </button>
                          )}
                          <button
                            type="button"
                            className="scrum-icon-btn"
                            onClick={() => {
                              setSelectedSprintId(String(sp.id));
                              setActiveTab('board');
                            }}
                          >
                            <Kanban size={12} /> Buka Board
                          </button>
                          <button type="button" className="scrum-icon-btn" onClick={() => openEditSprint(sp)}>
                            <Edit size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            className="scrum-icon-btn danger"
                            onClick={() => setConfirmDelete({ type: 'sprint', id: sp.id, title: sp.nama_sprint })}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="scrum-section">
                <div className="scrum-section-head">
                  <h3><Layers size={18} color="#d97706" /> Product Backlog ({backlogItems.length} item)</h3>
                  <button type="button" className="btn btn-primary" onClick={() => openCreateItem('Backlog')}>
                    <Plus size={16} /> Tambah ke Backlog
                  </button>
                </div>

                <div className="scrum-table-wrap">
                  <table className="scrum-table">
                    <thead>
                      <tr>
                        <th>Judul &amp; Deskripsi</th>
                        <th>Tipe</th>
                        <th>Prioritas</th>
                        <th>SP</th>
                        <th>PIC</th>
                        <th>Masukkan ke Sprint</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backlogItems.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                            Product Backlog kosong. Tambahkan User Story atau Task baru.
                          </td>
                        </tr>
                      ) : backlogItems.map(item => (
                        <tr key={item.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--text-strong)' }}>{item.judul}</div>
                            {item.deskripsi && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.deskripsi}</div>}
                          </td>
                          <td>
                            <span className="scrum-pill" style={{ color: TYPE_STYLE[item.tipe]?.color, background: TYPE_STYLE[item.tipe]?.bg }}>
                              {item.tipe}
                            </span>
                          </td>
                          <td>
                            <span className="scrum-pill" style={{ color: PRIORITY_STYLE[item.prioritas]?.color, background: PRIORITY_STYLE[item.prioritas]?.bg }}>
                              {item.prioritas}
                            </span>
                          </td>
                          <td><strong>{item.story_points}</strong></td>
                          <td>{item.pic || '-'}</td>
                          <td>
                            <select
                              className="scrum-select"
                              style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                              value=""
                              onChange={(e) => e.target.value && handleAssignSprint(item, e.target.value)}
                            >
                              <option value="">+ Pilih Sprint...</option>
                              {sprints.map(sp => (
                                <option key={sp.id} value={String(sp.id)}>{sp.nama_sprint}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button type="button" className="scrum-icon-btn" onClick={() => openEditItem(item)}><Edit size={13} /></button>
                              <button
                                type="button"
                                className="scrum-icon-btn danger"
                                onClick={() => setConfirmDelete({ type: 'item', id: item.id, title: item.judul })}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="scrum-section">
                <div className="scrum-section-head">
                  <h3><Kanban size={18} color="#2563eb" /> Item yang Sudah Masuk Sprint ({sprintAssignedItems.length} item)</h3>
                </div>
                <div className="scrum-table-wrap">
                  <table className="scrum-table">
                    <thead>
                      <tr>
                        <th>Judul</th>
                        <th>Sprint</th>
                        <th>Status</th>
                        <th>Prioritas</th>
                        <th>SP</th>
                        <th>PIC</th>
                        <th>Pindah Sprint</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sprintAssignedItems.map(item => (
                        <tr key={item.id}>
                          <td><strong style={{ color: 'var(--text-strong)' }}>{item.judul}</strong></td>
                          <td>{sprintLookup.get(item.sprint_id)?.nama_sprint || '-'}</td>
                          <td><span className="scrum-pill" style={{ background: 'var(--bg-secondary)', color: 'var(--text-strong)' }}>{item.status}</span></td>
                          <td>
                            <span className="scrum-pill" style={{ color: PRIORITY_STYLE[item.prioritas]?.color, background: PRIORITY_STYLE[item.prioritas]?.bg }}>
                              {item.prioritas}
                            </span>
                          </td>
                          <td>{item.story_points}</td>
                          <td>{item.pic || '-'}</td>
                          <td>
                            <select
                              className="scrum-select"
                              style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                              value={item.sprint_id ? String(item.sprint_id) : ''}
                              onChange={(e) => handleAssignSprint(item, e.target.value)}
                            >
                              <option value="">Kembalikan ke Backlog</option>
                              {sprints.map(sp => (
                                <option key={sp.id} value={String(sp.id)}>{sp.nama_sprint}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* TAB 3: ALUR METODE & RETROSPECTIVE */}
          {activeTab === 'guide' && (
            <>
              <div className="scrum-section">
                <div className="scrum-section-head">
                  <h3><Sparkles size={18} color="var(--primary)" /> Alur Penerapan Metode Agile Scrum pada BPS System</h3>
                </div>
                <div className="scrum-stages-grid">
                  {SCRUM_STAGES.map(stage => (
                    <article key={stage.step} className="scrum-stage-card">
                      <span className="scrum-stage-num">TAHAP {stage.step}</span>
                      <h4>{stage.title}</h4>
                      <p>{stage.desc}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div className="scrum-section">
                <div className="scrum-section-head">
                  <h3><CheckCircle2 size={18} color="#059669" /> Catatan Sprint Retrospective</h3>
                </div>

                {retroSavedNotice && (
                  <div className="scrum-alert success">
                    <span>{retroSavedNotice}</span>
                    <button type="button" className="scrum-icon-btn" onClick={() => setRetroSavedNotice('')}><X size={14} /></button>
                  </div>
                )}

                <form onSubmit={handleSaveRetro} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="form-group">
                    <label className="form-label">Pilih Sprint</label>
                    <select
                      className="form-control"
                      value={retroSprintId}
                      onChange={(e) => {
                        setRetroSprintId(e.target.value);
                        setRetroDraft(null);
                        setRetroSavedNotice('');
                      }}
                    >
                      {sprints.map(sp => (
                        <option key={sp.id} value={String(sp.id)}>
                          {sp.nama_sprint} ({sp.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Hasil Evaluasi (What went well / To improve / Action items)</label>
                    <textarea
                      className="form-control"
                      rows={5}
                      placeholder="Contoh:&#10;What went well: ...&#10;To improve: ...&#10;Action items: ..."
                      value={retroText}
                      onChange={(e) => setRetroDraft(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary" disabled={saving || !retroSprintId}>
                      {saving ? 'Menyimpan...' : 'Simpan Retrospective'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </>
      )}

      {/* MODAL TAMBAH / EDIT ITEM SCRUM */}
      {itemModalOpen && (
        <div className="modal-overlay" onClick={() => setItemModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '680px' }}>
            <div className="modal-header">
              <h3>{editingItemId ? 'Edit Item Scrum' : 'Tambah User Story / Task'}</h3>
              <button type="button" className="modal-close" onClick={() => setItemModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="modal-body">
                <div className="form-group full-width">
                  <label className="form-label">Judul Task / User Story *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Contoh: Integrasi cetak Surat Jalan PDF"
                    value={itemForm.judul}
                    onChange={(e) => setItemForm(prev => ({ ...prev, judul: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Deskripsi / Acceptance Criteria</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Jelaskan detail kebutuhan atau kriteria selesai..."
                    value={itemForm.deskripsi}
                    onChange={(e) => setItemForm(prev => ({ ...prev, deskripsi: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sprint</label>
                  <select
                    className="form-control"
                    value={itemForm.sprint_id}
                    onChange={(e) => {
                      const nextSprint = e.target.value;
                      setItemForm(prev => ({
                        ...prev,
                        sprint_id: nextSprint,
                        status: nextSprint ? (prev.status === 'Backlog' ? 'To Do' : prev.status) : 'Backlog'
                      }));
                    }}
                  >
                    <option value="">Product Backlog (Belum masuk Sprint)</option>
                    {sprints.map(sp => (
                      <option key={sp.id} value={String(sp.id)}>{sp.nama_sprint} ({sp.status})</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={itemForm.status}
                    onChange={(e) => setItemForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="Backlog">Backlog</option>
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Review">Review</option>
                    <option value="Done">Done</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Tipe</label>
                  <select
                    className="form-control"
                    value={itemForm.tipe}
                    onChange={(e) => setItemForm(prev => ({ ...prev, tipe: e.target.value }))}
                  >
                    <option value="User Story">User Story</option>
                    <option value="Task">Task</option>
                    <option value="Bug">Bug</option>
                    <option value="Improvement">Improvement</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Prioritas</label>
                  <select
                    className="form-control"
                    value={itemForm.prioritas}
                    onChange={(e) => setItemForm(prev => ({ ...prev, prioritas: e.target.value }))}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Story Points</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="form-control"
                    value={itemForm.story_points}
                    onChange={(e) => setItemForm(prev => ({ ...prev, story_points: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">PIC / Penanggung Jawab</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Email atau nama PIC"
                    value={itemForm.pic}
                    onChange={(e) => setItemForm(prev => ({ ...prev, pic: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setItemModalOpen(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT SPRINT */}
      {sprintModalOpen && (
        <div className="modal-overlay" onClick={() => setSprintModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3>{editingSprintId ? 'Edit Sprint' : 'Buat Sprint Baru'}</h3>
              <button type="button" className="modal-close" onClick={() => setSprintModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveSprint}>
              <div className="modal-body">
                <div className="form-group full-width">
                  <label className="form-label">Nama Sprint *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Contoh: Sprint 4 - Integrasi Laporan"
                    value={sprintForm.nama_sprint}
                    onChange={(e) => setSprintForm(prev => ({ ...prev, nama_sprint: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Sprint Goal</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    placeholder="Target utama yang ingin dicapai pada Sprint ini..."
                    value={sprintForm.goal}
                    onChange={(e) => setSprintForm(prev => ({ ...prev, goal: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tanggal Mulai</label>
                  <input
                    type="date"
                    className="form-control"
                    value={sprintForm.tanggal_mulai}
                    onChange={(e) => setSprintForm(prev => ({ ...prev, tanggal_mulai: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tanggal Selesai</label>
                  <input
                    type="date"
                    className="form-control"
                    value={sprintForm.tanggal_selesai}
                    onChange={(e) => setSprintForm(prev => ({ ...prev, tanggal_selesai: e.target.value }))}
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Status Sprint</label>
                  <select
                    className="form-control"
                    value={sprintForm.status}
                    onChange={(e) => setSprintForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="Planning">Planning</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setSprintModalOpen(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Sprint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
            <div className="modal-header">
              <h3>Hapus {confirmDelete.type === 'sprint' ? 'Sprint' : 'Item Scrum'}</h3>
              <button type="button" className="modal-close" onClick={() => setConfirmDelete(null)}><X size={20} /></button>
            </div>
            <div className="modal-body" style={{ gridTemplateColumns: '1fr' }}>
              <p style={{ margin: 0, color: 'var(--text-main)', lineHeight: 1.6 }}>
                Yakin ingin menghapus <strong>{confirmDelete.title}</strong>?
                {confirmDelete.type === 'sprint' && ' Item aktif di dalam Sprint ini akan dikembalikan ke Product Backlog.'}
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>Batal</button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: '#ef4444', borderColor: '#ef4444' }}
                disabled={saving}
                onClick={executeConfirmDelete}
              >
                {saving ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AgileScrum;

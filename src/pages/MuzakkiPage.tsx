import React, { useEffect, useState, useRef } from 'react';
import { 
  getMuzakkiList, 
  addMuzakki, 
  updateMuzakki, 
  deleteMuzakki 
} from '../lib/db';
import { Muzakki } from '../types';
import { formatRupiah, formatDateID, exportToExcel, exportToPDF } from '../lib/utils';
import { 
  Plus, 
  Search, 
  Download, 
  Upload, 
  FileSpreadsheet, 
  FileText, 
  Edit2, 
  Trash2, 
  X, 
  Loader2, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight,
  Filter,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { useAppToast } from '../context/ToastContext';
import * as XLSX from 'xlsx';
import { AnimatePresence, motion } from 'motion/react';

export const MuzakkiPage: React.FC = () => {
  const { success, error, info } = useAppToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [data, setData] = useState<Muzakki[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterJenisZakat, setFilterJenisZakat] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [sortBy, setSortBy] = useState<'nama' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Active items for operations
  const [selectedMuzakki, setSelectedMuzakki] = useState<Muzakki | null>(null);

  // Form states
  const [formNama, setFormNama] = useState('');
  const [formNik, setFormNik] = useState('');
  const [formAlamat, setFormAlamat] = useState('');
  const [formNomorHp, setFormNomorHp] = useState('');
  const [formJenisKelamin, setFormJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [formJenisZakat, setFormJenisZakat] = useState<'Zakat Fitrah' | 'Zakat Maal' | 'Zakat Profesi' | 'Lainnya'>('Zakat Fitrah');
  const [formCatatan, setFormCatatan] = useState('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Import states
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importData, setImportData] = useState<any[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await getMuzakkiList();
      setData(list);
    } catch (e: any) {
      error("Gagal memuat data Muzakki: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter & Sort Logic
  const filteredData = data.filter(item => {
    const matchesSearch = 
      item.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.alamat.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.nomorHp.includes(searchTerm) ||
      (item.nik && item.nik.includes(searchTerm));
    
    const matchesZakat = filterJenisZakat ? item.jenisZakat === filterJenisZakat : true;
    const matchesGender = filterGender ? item.jenisKelamin === filterGender : true;

    return matchesSearch && matchesZakat && matchesGender;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'nama') {
      comparison = a.nama.localeCompare(b.nama);
    } else {
      comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterJenisZakat, filterGender]);

  // Form Validation
  const validateForm = () => {
    const errs: { [key: string]: string } = {};
    if (!formNama.trim()) errs.nama = "Nama wajib diisi!";
    if (!formAlamat.trim()) errs.alamat = "Alamat wajib diisi!";
    if (!formNomorHp.trim()) {
      errs.nomorHp = "Nomor HP wajib diisi!";
    } else if (!/^\d+$/.test(formNomorHp.trim())) {
      errs.nomorHp = "Nomor HP hanya boleh berisi angka!";
    }
    if (formNik && !/^\d{16}$/.test(formNik.trim())) {
      errs.nik = "NIK harus terdiri dari 16 digit angka!";
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const resetForm = () => {
    setFormNama('');
    setFormNik('');
    setFormAlamat('');
    setFormNomorHp('');
    setFormJenisKelamin('Laki-laki');
    setFormJenisZakat('Zakat Fitrah');
    setFormCatatan('');
    setFormErrors({});
  };

  // Add Handler
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await addMuzakki({
        nama: formNama.trim(),
        nik: formNik.trim() || undefined,
        alamat: formAlamat.trim(),
        nomorHp: formNomorHp.trim(),
        jenisKelamin: formJenisKelamin,
        jenisZakat: formJenisZakat,
        catatan: formCatatan.trim() || undefined
      });
      success("Data Muzakki berhasil ditambahkan!");
      setShowAddModal(false);
      resetForm();
      loadData();
    } catch (e: any) {
      error("Gagal menambahkan data: " + e.message);
    }
  };

  // Edit Initiator
  const openEdit = (item: Muzakki) => {
    setSelectedMuzakki(item);
    setFormNama(item.nama);
    setFormNik(item.nik || '');
    setFormAlamat(item.alamat);
    setFormNomorHp(item.nomorHp);
    setFormJenisKelamin(item.jenisKelamin);
    setFormJenisZakat(item.jenisZakat);
    setFormCatatan(item.catatan || '');
    setFormErrors({});
    setShowEditModal(true);
  };

  // Edit Handler
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMuzakki || !validateForm()) return;

    try {
      await updateMuzakki(selectedMuzakki.id, {
        nama: formNama.trim(),
        nik: formNik.trim() || undefined,
        alamat: formAlamat.trim(),
        nomorHp: formNomorHp.trim(),
        jenisKelamin: formJenisKelamin,
        jenisZakat: formJenisZakat,
        catatan: formCatatan.trim() || undefined
      });
      success("Data Muzakki berhasil diperbarui!");
      setShowEditModal(false);
      setSelectedMuzakki(null);
      resetForm();
      loadData();
    } catch (e: any) {
      error("Gagal memperbarui data: " + e.message);
    }
  };

  // Delete Initiator
  const openDelete = (item: Muzakki) => {
    setSelectedMuzakki(item);
    setShowDeleteConfirm(true);
  };

  // Delete Handler
  const handleDelete = async () => {
    if (!selectedMuzakki) return;
    try {
      await deleteMuzakki(selectedMuzakki.id);
      success("Data Muzakki berhasil dihapus!");
      setShowDeleteConfirm(false);
      setSelectedMuzakki(null);
      loadData();
    } catch (e: any) {
      error("Gagal menghapus data: " + e.message);
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    const excelRows = filteredData.map(item => ({
      'Nama Muzakki': item.nama,
      'NIK': item.nik || '-',
      'Jenis Kelamin': item.jenisKelamin,
      'Alamat': item.alamat,
      'No HP': item.nomorHp,
      'Jenis Zakat': item.jenisZakat,
      'Catatan': item.catatan || '-',
      'Tanggal Ditambahkan': formatDateID(item.createdAt)
    }));
    exportToExcel(excelRows, 'Daftar_Muzakki');
    success("Data Excel berhasil diekspor!");
  };

  const handleExportPDF = () => {
    const headers = ['Nama', 'NIK', 'Jenis Kelamin', 'Alamat', 'Nomor HP', 'Jenis Zakat'];
    const rows = filteredData.map(item => [
      item.nama,
      item.nik || '-',
      item.jenisKelamin,
      item.alamat,
      item.nomorHp,
      item.jenisZakat
    ]);
    exportToPDF('Laporan Daftar Muzakki', headers, rows, 'Laporan_Muzakki');
    success("Laporan PDF berhasil diunduh!");
  };

  // Import handling
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const json: any[] = XLSX.utils.sheet_to_json(ws);

        if (json.length === 0) {
          setImportErrors(["File Excel kosong atau tidak terbaca!"]);
          return;
        }

        // Validate rows
        const errorsList: string[] = [];
        const validatedRows: Omit<Muzakki, 'id' | 'createdAt'>[] = [];

        json.forEach((row, idx) => {
          const rowNum = idx + 2; // Row number in excel starts from 2 (header is 1)
          const nama = row['Nama Muzakki'] || row['Nama'] || row['nama'];
          const nik = row['NIK'] || row['nik'];
          const alamat = row['Alamat'] || row['alamat'];
          const nomorHp = String(row['No HP'] || row['No. HP'] || row['Nomor HP'] || row['hp'] || '');
          const jenisKelamin = row['Jenis Kelamin'] || row['Gender'] || row['gender'];
          const jenisZakat = row['Jenis Zakat'] || row['zakat'];
          const catatan = row['Catatan'] || row['catatan'] || '';

          if (!nama || String(nama).trim() === '') {
            errorsList.push(`Baris ${rowNum}: Nama tidak boleh kosong.`);
          }
          if (!alamat || String(alamat).trim() === '') {
            errorsList.push(`Baris ${rowNum}: Alamat tidak boleh kosong.`);
          }
          if (!nomorHp || nomorHp.trim() === '') {
            errorsList.push(`Baris ${rowNum}: Nomor HP tidak boleh kosong.`);
          } else if (!/^\d+$/.test(nomorHp.trim())) {
            errorsList.push(`Baris ${rowNum}: Nomor HP harus berupa angka.`);
          }
          if (nik && !/^\d{16}$/.test(String(nik).trim())) {
            errorsList.push(`Baris ${rowNum}: NIK harus berupa 16 digit angka.`);
          }

          const cleanGender = String(jenisKelamin).trim();
          if (cleanGender !== 'Laki-laki' && cleanGender !== 'Perempuan') {
            errorsList.push(`Baris ${rowNum}: Jenis Kelamin harus 'Laki-laki' atau 'Perempuan'.`);
          }

          const cleanZakat = String(jenisZakat).trim();
          const validZakatTypes = ['Zakat Fitrah', 'Zakat Maal', 'Zakat Profesi', 'Lainnya'];
          if (!validZakatTypes.includes(cleanZakat)) {
            errorsList.push(`Baris ${rowNum}: Jenis Zakat harus salah satu dari: ${validZakatTypes.join(', ')}.`);
          }

          if (errorsList.length === 0) {
            validatedRows.push({
              nama: String(nama).trim(),
              nik: nik ? String(nik).trim() : undefined,
              alamat: String(alamat).trim(),
              nomorHp: nomorHp.trim(),
              jenisKelamin: cleanGender as any,
              jenisZakat: cleanZakat as any,
              catatan: catatan ? String(catatan).trim() : undefined
            });
          }
        });

        if (errorsList.length > 0) {
          setImportErrors(errorsList);
          setImportData([]);
        } else {
          setImportErrors([]);
          setImportData(validatedRows);
          info(`Berhasil memvalidasi ${validatedRows.length} baris data Excel. Siap disimpan!`);
        }
      } catch (err: any) {
        setImportErrors(["Gagal membaca struktur file Excel: " + err.message]);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleImportSave = async () => {
    if (importData.length === 0) return;
    try {
      setLoading(true);
      for (const item of importData) {
        await addMuzakki(item);
      }
      success(`Berhasil mengimpor ${importData.length} data Muzakki!`);
      setShowImportModal(false);
      setImportData([]);
      setImportErrors([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadData();
    } catch (e: any) {
      error("Gagal menyimpan data impor: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Pengelolaan Data Muzakki</h1>
          <p className="text-xs text-slate-500">Daftar warga pembayar zakat fitrah, maal, maupun profesi</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 font-semibold text-xs transition-colors"
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>Impor Excel</span>
          </button>

          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 font-semibold text-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Excel</span>
          </button>

          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 font-semibold text-xs transition-colors"
          >
            <FileText className="w-4 h-4 text-rose-500" />
            <span>Cetak PDF</span>
          </button>

          <button 
            onClick={() => { resetForm(); setShowAddModal(true); }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-xs shadow-lg shadow-emerald-100 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Muzakki</span>
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH ROW */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari Muzakki berdasarkan nama, NIK, alamat, atau HP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl text-sm focus:outline-none transition-all"
          />
        </div>

        {/* Filter Jenis Zakat */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <select
            value={filterJenisZakat}
            onChange={(e) => setFilterJenisZakat(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="">Semua Jenis Zakat</option>
            <option value="Zakat Fitrah">Zakat Fitrah</option>
            <option value="Zakat Maal">Zakat Maal</option>
            <option value="Zakat Profesi">Zakat Profesi</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>

        {/* Filter Gender */}
        <select
          value={filterGender}
          onChange={(e) => setFilterGender(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Semua Jenis Kelamin</option>
          <option value="Laki-laki">Laki-laki</option>
          <option value="Perempuan">Perempuan</option>
        </select>
      </div>

      {/* DATA TABLE VIEW */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Mengunduh database Muzakki...</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
            <AlertTriangle className="w-10 h-10 text-amber-500" />
            <p className="text-sm font-semibold text-slate-800">Tidak ada data Muzakki ditemukan</p>
            <p className="text-xs text-slate-400">Gunakan filter yang berbeda atau tambahkan data baru.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <th className="p-4">Nama</th>
                  <th className="p-4">NIK</th>
                  <th className="p-4">Jenis Kelamin</th>
                  <th className="p-4">Alamat</th>
                  <th className="p-4">Nomor HP</th>
                  <th className="p-4">Jenis Zakat</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((item) => (
                  <tr key={item.id} className="border-b border-slate-50 last:border-none hover:bg-slate-50/40 text-slate-700 transition-colors">
                    <td className="p-4 font-semibold text-slate-900">{item.nama}</td>
                    <td className="p-4 font-mono text-xs">{item.nik || '-'}</td>
                    <td className="p-4">
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                        item.jenisKelamin === 'Laki-laki' ? 'bg-sky-50 text-sky-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {item.jenisKelamin}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500 max-w-xs truncate" title={item.alamat}>{item.alamat}</td>
                    <td className="p-4 font-mono text-xs">{item.nomorHp}</td>
                    <td className="p-4 font-semibold text-emerald-700">{item.jenisZakat}</td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button 
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          title="Ubah Data"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => openDelete(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Hapus Data"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION SECTION */}
        {filteredData.length > 0 && (
          <div className="bg-slate-50/50 border-t border-slate-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Menampilkan {Math.min(filteredData.length, (currentPage - 1) * itemsPerPage + 1)}-
              {Math.min(filteredData.length, currentPage * itemsPerPage)} dari {filteredData.length} Muzakki
            </span>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-500 transition-all"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-500 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="text-xs font-semibold text-slate-700 px-3 font-mono">
                {currentPage} / {totalPages || 1}
              </span>

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-500 transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-500 transition-all"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT DATA MODAL */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            onClick={() => { setShowAddModal(false); setShowEditModal(false); }} 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-950">
                {showAddModal ? "Tambah Muzakki Baru" : "Edit Data Muzakki"}
              </h3>
              <button 
                onClick={() => { setShowAddModal(false); setShowEditModal(false); }}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={showAddModal ? handleAdd : handleEdit} className="space-y-4 mt-4">
              {/* Nama */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nama Lengkap *</label>
                <input
                  type="text"
                  placeholder="Contoh: Haji Ahmad"
                  value={formNama}
                  onChange={(e) => {
                    setFormNama(e.target.value);
                    if (formErrors.nama) setFormErrors(p => ({ ...p, nama: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.nama ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {formErrors.nama && <p className="text-xs font-semibold text-rose-600">{formErrors.nama}</p>}
              </div>

              {/* NIK */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">NIK (KTP) <span className="text-slate-400 font-normal">(Opsional)</span></label>
                <input
                  type="text"
                  maxLength={16}
                  placeholder="16 digit nomor induk kependudukan"
                  value={formNik}
                  onChange={(e) => {
                    setFormNik(e.target.value);
                    if (formErrors.nik) setFormErrors(p => ({ ...p, nik: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.nik ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {formErrors.nik && <p className="text-xs font-semibold text-rose-600">{formErrors.nik}</p>}
              </div>

              {/* Alamat */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Alamat Rumah *</label>
                <textarea
                  placeholder="Tulis alamat rumah lengkap..."
                  rows={2}
                  value={formAlamat}
                  onChange={(e) => {
                    setFormAlamat(e.target.value);
                    if (formErrors.alamat) setFormErrors(p => ({ ...p, alamat: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.alamat ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {formErrors.alamat && <p className="text-xs font-semibold text-rose-600">{formErrors.alamat}</p>}
              </div>

              {/* Nomor HP */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nomor HP *</label>
                <input
                  type="text"
                  placeholder="Contoh: 0812345678"
                  value={formNomorHp}
                  onChange={(e) => {
                    setFormNomorHp(e.target.value);
                    if (formErrors.nomorHp) setFormErrors(p => ({ ...p, nomorHp: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.nomorHp ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {formErrors.nomorHp && <p className="text-xs font-semibold text-rose-600">{formErrors.nomorHp}</p>}
              </div>

              {/* Jenis Kelamin */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Jenis Kelamin</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                    <input
                      type="radio"
                      checked={formJenisKelamin === 'Laki-laki'}
                      onChange={() => setFormJenisKelamin('Laki-laki')}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Laki-laki</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                    <input
                      type="radio"
                      checked={formJenisKelamin === 'Perempuan'}
                      onChange={() => setFormJenisKelamin('Perempuan')}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Perempuan</span>
                  </label>
                </div>
              </div>

              {/* Jenis Zakat */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Jenis Zakat Utama</label>
                <select
                  value={formJenisZakat}
                  onChange={(e) => setFormJenisZakat(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Zakat Fitrah">Zakat Fitrah</option>
                  <option value="Zakat Maal">Zakat Maal</option>
                  <option value="Zakat Profesi">Zakat Profesi</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Catatan */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Catatan Tambahan</label>
                <input
                  type="text"
                  placeholder="Keterangan singkat..."
                  value={formCatatan}
                  onChange={(e) => setFormCatatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setShowEditModal(false); }}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-sm transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-100 transition-colors"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMPORT EXCEL MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            onClick={() => setShowImportModal(false)} 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-xl w-full border border-slate-100 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-950">Impor Data Muzakki via Excel</h3>
              <button 
                onClick={() => setShowImportModal(false)}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mt-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <p className="font-bold text-slate-700">Panduan Struktur Kolom Excel:</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-500">
                  <li><strong>Nama Muzakki</strong> atau <strong>Nama</strong> (Wajib)</li>
                  <li><strong>NIK</strong> (16 Digit Angka, Opsional)</li>
                  <li><strong>Alamat</strong> (Wajib)</li>
                  <li><strong>No HP</strong> (Hanya Angka, Wajib)</li>
                  <li><strong>Jenis Kelamin</strong> (Wajib, berisi: <strong>Laki-laki</strong> atau <strong>Perempuan</strong>)</li>
                  <li><strong>Jenis Zakat</strong> (Wajib, berisi: <strong>Zakat Fitrah</strong>, <strong>Zakat Maal</strong>, <strong>Zakat Profesi</strong>, atau <strong>Lainnya</strong>)</li>
                  <li><strong>Catatan</strong> (Keterangan opsional)</li>
                </ul>
              </div>

              {/* Upload input */}
              <div className="border-2 border-dashed border-slate-200 hover:border-emerald-500 transition-colors rounded-2xl p-8 flex flex-col items-center justify-center gap-3 bg-slate-50/50">
                <FileSpreadsheet className="w-10 h-10 text-emerald-600" />
                <p className="text-sm font-semibold text-slate-700">Pilih berkas Excel (.xlsx)</p>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  accept=".xlsx, .xls"
                  onChange={handleFileUpload}
                  className="text-xs file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                />
              </div>

              {/* Validation errors */}
              {importErrors.length > 0 && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 space-y-2 max-h-48 overflow-y-auto">
                  <div className="flex items-center gap-2 text-rose-700 font-bold text-xs">
                    <AlertTriangle className="w-4.5 h-4.5" />
                    <span>Ada beberapa kesalahan format data:</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-rose-600 font-mono">
                    {importErrors.map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                </div>
              )}

              {/* Valid data indicator */}
              {importData.length > 0 && importErrors.length === 0 && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-800 font-semibold">
                  Validasi Sukses! {importData.length} baris data siap diimpor ke sistem.
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-sm transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleImportSave}
                  disabled={importData.length === 0 || importErrors.length > 0}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-100 transition-colors disabled:opacity-50"
                >
                  Simpan Impor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full border border-slate-100"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                  <Trash2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-950">Hapus Data Muzakki</h3>
                <p className="text-sm text-slate-500 mt-2">
                  Apakah Anda yakin ingin menghapus <strong>{selectedMuzakki?.nama}</strong> dari database? Tindakan ini tidak dapat dibatalkan.
                </p>
                
                <div className="flex gap-3 w-full mt-6">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-lg shadow-rose-200 transition-colors"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

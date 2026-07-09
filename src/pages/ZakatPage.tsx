import React, { useEffect, useState, useRef } from 'react';
import { 
  getZakatTransactions, 
  addZakatTransaction, 
  updateZakatTransaction, 
  deleteZakatTransaction,
  getMuzakkiList
} from '../lib/db';
import { ZakatTransaction, Muzakki } from '../types';
import { formatRupiah, formatDateID, exportToExcel, exportToPDF } from '../lib/utils';
import { 
  Plus, 
  Search, 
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
  AlertTriangle
} from 'lucide-react';
import { useAppToast } from '../context/ToastContext';
import * as XLSX from 'xlsx';
import { AnimatePresence, motion } from 'motion/react';

export const ZakatPage: React.FC = () => {
  const { success, error, info } = useAppToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [data, setData] = useState<ZakatTransaction[]>([]);
  const [muzakkiList, setMuzakkiList] = useState<Muzakki[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [sortBy, setSortBy] = useState<'tanggal' | 'nominal'>('tanggal');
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
  const [selectedTransaction, setSelectedTransaction] = useState<ZakatTransaction | null>(null);

  // Form states
  const [formTanggal, setFormTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [formMuzakkiName, setFormMuzakkiName] = useState('');
  const [formJenisZakat, setFormJenisZakat] = useState<'Zakat Fitrah' | 'Zakat Maal' | 'Zakat Profesi' | 'Lainnya'>('Zakat Fitrah');
  const [formNominal, setFormNominal] = useState('');
  const [formMetode, setFormMetode] = useState<'Tunai' | 'Transfer Bank' | 'E-Wallet' | 'Lainnya'>('Tunai');
  const [formStatus, setFormStatus] = useState<'Berhasil' | 'Pending' | 'Dibatalkan'>('Berhasil');
  const [formKeterangan, setFormKeterangan] = useState('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Import states
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importData, setImportData] = useState<any[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [list, muzList] = await Promise.all([
        getZakatTransactions(),
        getMuzakkiList()
      ]);
      setData(list);
      setMuzakkiList(muzList);
    } catch (e: any) {
      error("Gagal memuat transaksi Zakat: " + e.message);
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
      item.namaMuzakki.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.nomorTransaksi.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.keterangan && item.keterangan.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesType = filterType ? item.jenisZakat === filterType : true;
    const matchesStatus = filterStatus ? item.status === filterStatus : true;
    const matchesMethod = filterMethod ? item.metodePembayaran === filterMethod : true;

    return matchesSearch && matchesType && matchesStatus && matchesMethod;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'nominal') {
      comparison = a.nominal - b.nominal;
    } else {
      comparison = new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime();
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterType, filterStatus, filterMethod]);

  // Form Validation
  const validateForm = () => {
    const errs: { [key: string]: string } = {};
    if (!formTanggal) errs.tanggal = "Tanggal transaksi wajib diisi!";
    if (!formMuzakkiName.trim()) errs.namaMuzakki = "Nama Muzakki wajib diisi!";
    
    const parsedNominal = Number(formNominal);
    if (!formNominal || isNaN(parsedNominal) || parsedNominal <= 0) {
      errs.nominal = "Nominal zakat harus berupa angka positif!";
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const resetForm = () => {
    setFormTanggal(new Date().toISOString().slice(0, 10));
    setFormMuzakkiName('');
    setFormJenisZakat('Zakat Fitrah');
    setFormNominal('');
    setFormMetode('Tunai');
    setFormStatus('Berhasil');
    setFormKeterangan('');
    setFormErrors({});
  };

  // Add Handler
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await addZakatTransaction({
        tanggal: formTanggal,
        namaMuzakki: formMuzakkiName.trim(),
        jenisZakat: formJenisZakat,
        nominal: Number(formNominal),
        metodePembayaran: formMetode,
        status: formStatus,
        keterangan: formKeterangan.trim() || undefined
      });
      success("Transaksi Zakat berhasil ditambahkan!");
      setShowAddModal(false);
      resetForm();
      loadData();
    } catch (e: any) {
      error("Gagal menambahkan transaksi: " + e.message);
    }
  };

  // Edit Initiator
  const openEdit = (item: ZakatTransaction) => {
    setSelectedTransaction(item);
    setFormTanggal(item.tanggal);
    setFormMuzakkiName(item.namaMuzakki);
    setFormJenisZakat(item.jenisZakat);
    setFormNominal(String(item.nominal));
    setFormMetode(item.metodePembayaran);
    setFormStatus(item.status);
    setFormKeterangan(item.keterangan || '');
    setFormErrors({});
    setShowEditModal(true);
  };

  // Edit Handler
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransaction || !validateForm()) return;

    try {
      await updateZakatTransaction(selectedTransaction.id, {
        tanggal: formTanggal,
        namaMuzakki: formMuzakkiName.trim(),
        jenisZakat: formJenisZakat,
        nominal: Number(formNominal),
        metodePembayaran: formMetode,
        status: formStatus,
        keterangan: formKeterangan.trim() || undefined
      });
      success("Transaksi Zakat berhasil diperbarui!");
      setShowEditModal(false);
      setSelectedTransaction(null);
      resetForm();
      loadData();
    } catch (e: any) {
      error("Gagal memperbarui transaksi: " + e.message);
    }
  };

  // Delete Initiator
  const openDelete = (item: ZakatTransaction) => {
    setSelectedTransaction(item);
    setShowDeleteConfirm(true);
  };

  // Delete Handler
  const handleDelete = async () => {
    if (!selectedTransaction) return;
    try {
      await deleteZakatTransaction(selectedTransaction.id);
      success("Transaksi Zakat berhasil dihapus!");
      setShowDeleteConfirm(false);
      setSelectedTransaction(null);
      loadData();
    } catch (e: any) {
      error("Gagal menghapus transaksi: " + e.message);
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    const excelRows = filteredData.map(item => ({
      'No Transaksi': item.nomorTransaksi,
      'Tanggal': formatDateID(item.tanggal),
      'Nama Muzakki': item.namaMuzakki,
      'Jenis Zakat': item.jenisZakat,
      'Nominal': formatRupiah(item.nominal),
      'Metode Pembayaran': item.metodePembayaran,
      'Status': item.status,
      'Keterangan': item.keterangan || '-'
    }));
    exportToExcel(excelRows, 'Transaksi_Zakat');
    success("Excel transaksi zakat berhasil diekspor!");
  };

  const handleExportPDF = () => {
    const headers = ['No Transaksi', 'Tanggal', 'Nama Muzakki', 'Jenis Zakat', 'Nominal', 'Metode', 'Status'];
    const rows = filteredData.map(item => [
      item.nomorTransaksi,
      formatDateID(item.tanggal),
      item.namaMuzakki,
      item.jenisZakat,
      formatRupiah(item.nominal),
      item.metodePembayaran,
      item.status
    ]);
    exportToPDF('Laporan Transaksi Penerimaan Zakat', headers, rows, 'Laporan_Transaksi_Zakat');
    success("PDF transaksi zakat berhasil diunduh!");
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

        const errorsList: string[] = [];
        const validatedRows: Omit<ZakatTransaction, 'id' | 'nomorTransaksi' | 'createdAt'>[] = [];

        json.forEach((row, idx) => {
          const rowNum = idx + 2;
          const namaMuzakki = row['Nama Muzakki'] || row['Nama'] || row['nama'] || row['Muzakki'];
          const tanggal = row['Tanggal'] || row['tanggal'];
          const jenisZakat = row['Jenis Zakat'] || row['zakat'];
          const nominal = Number(row['Nominal'] || row['nominal'] || row['Jumlah'] || 0);
          const metode = row['Metode Pembayaran'] || row['Metode'] || row['metode'] || 'Tunai';
          const status = row['Status'] || row['status'] || 'Berhasil';
          const keterangan = row['Keterangan'] || row['keterangan'] || '';

          if (!namaMuzakki || String(namaMuzakki).trim() === '') {
            errorsList.push(`Baris ${rowNum}: Nama Muzakki wajib diisi.`);
          }

          if (!tanggal) {
            errorsList.push(`Baris ${rowNum}: Tanggal wajib diisi.`);
          }
          
          if (isNaN(nominal) || nominal <= 0) {
            errorsList.push(`Baris ${rowNum}: Nominal harus berupa angka positif.`);
          }

          const cleanZakat = String(jenisZakat).trim();
          const validZakat = ['Zakat Fitrah', 'Zakat Maal', 'Zakat Profesi', 'Lainnya'];
          if (!validZakat.includes(cleanZakat)) {
            errorsList.push(`Baris ${rowNum}: Jenis Zakat harus salah satu dari: ${validZakat.join(', ')}.`);
          }

          const cleanMetode = String(metode).trim();
          const validMethods = ['Tunai', 'Transfer Bank', 'E-Wallet', 'Lainnya'];
          if (!validMethods.includes(cleanMetode)) {
            errorsList.push(`Baris ${rowNum}: Metode Pembayaran harus: ${validMethods.join(', ')}.`);
          }

          const cleanStatus = String(status).trim();
          const validStatuses = ['Berhasil', 'Pending', 'Dibatalkan'];
          if (!validStatuses.includes(cleanStatus)) {
            errorsList.push(`Baris ${rowNum}: Status harus: ${validStatuses.join(', ')}.`);
          }

          let formDateStr = '';
          if (tanggal) {
            try {
              // Handle serial dates or string dates
              if (typeof tanggal === 'number') {
                const utc_days  = Math.floor(tanggal - 25569);
                const utc_value = utc_days * 86400;
                const date_info = new Date(utc_value * 1000);
                formDateStr = date_info.toISOString().slice(0, 10);
              } else {
                const parsedDate = new Date(tanggal);
                if (isNaN(parsedDate.getTime())) {
                  errorsList.push(`Baris ${rowNum}: Format tanggal tidak valid (gunakan YYYY-MM-DD).`);
                } else {
                  formDateStr = parsedDate.toISOString().slice(0, 10);
                }
              }
            } catch(e) {
              errorsList.push(`Baris ${rowNum}: Format tanggal salah.`);
            }
          }

          if (errorsList.length === 0) {
            validatedRows.push({
              tanggal: formDateStr,
              namaMuzakki: String(namaMuzakki).trim(),
              jenisZakat: cleanZakat as any,
              nominal,
              metodePembayaran: cleanMetode as any,
              status: cleanStatus as any,
              keterangan: keterangan ? String(keterangan).trim() : undefined
            });
          }
        });

        if (errorsList.length > 0) {
          setImportErrors(errorsList);
          setImportData([]);
        } else {
          setImportErrors([]);
          setImportData(validatedRows);
          info(`Berhasil memvalidasi ${validatedRows.length} transaksi Excel. Siap disimpan!`);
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
        await addZakatTransaction(item);
      }
      success(`Berhasil mengimpor ${importData.length} transaksi Zakat!`);
      setShowImportModal(false);
      setImportData([]);
      setImportErrors([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadData();
    } catch (e: any) {
      error("Gagal menyimpan transaksi impor: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Transaksi Penerimaan Zakat</h1>
          <p className="text-xs text-slate-500">Pencatatan pemasukan dana zakat fitrah, zakat maal, dan profesi</p>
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
            <span>Tambah Transaksi</span>
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH ROW */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative md:col-span-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari transaksi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl text-xs focus:outline-none transition-all"
          />
        </div>

        {/* Filter Jenis Zakat */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Semua Jenis Zakat</option>
          <option value="Zakat Fitrah">Zakat Fitrah</option>
          <option value="Zakat Maal">Zakat Maal</option>
          <option value="Zakat Profesi">Zakat Profesi</option>
          <option value="Lainnya">Lainnya</option>
        </select>

        {/* Filter Metode */}
        <select
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Semua Metode</option>
          <option value="Tunai">Tunai</option>
          <option value="Transfer Bank">Transfer Bank</option>
          <option value="E-Wallet">E-Wallet</option>
          <option value="Lainnya">Lainnya</option>
        </select>

        {/* Filter Status */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Semua Status</option>
          <option value="Berhasil">Berhasil</option>
          <option value="Pending">Pending</option>
          <option value="Dibatalkan">Dibatalkan</option>
        </select>
      </div>

      {/* DATA TABLE VIEW */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Mengunduh riwayat transaksi Zakat...</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
            <AlertTriangle className="w-10 h-10 text-amber-500" />
            <p className="text-sm font-semibold text-slate-800">Tidak ada transaksi ditemukan</p>
            <p className="text-xs text-slate-400">Silakan tambahkan data penerimaan zakat baru.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <th className="p-4">No Transaksi</th>
                  <th className="p-4">Tanggal</th>
                  <th className="p-4">Nama Muzakki</th>
                  <th className="p-4">Jenis Zakat</th>
                  <th className="p-4">Nominal</th>
                  <th className="p-4">Metode</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((item) => (
                  <tr key={item.id} className="border-b border-slate-50 last:border-none hover:bg-slate-50/40 text-slate-700 transition-colors">
                    <td className="p-4 font-mono text-xs font-semibold text-slate-800">{item.nomorTransaksi}</td>
                    <td className="p-4 text-xs font-mono text-slate-500">{formatDateID(item.tanggal)}</td>
                    <td className="p-4 font-semibold text-slate-900">{item.namaMuzakki}</td>
                    <td className="p-4 text-emerald-800 font-medium">{item.jenisZakat}</td>
                    <td className="p-4 font-bold text-slate-900">{formatRupiah(item.nominal)}</td>
                    <td className="p-4 text-xs font-medium text-slate-600">{item.metodePembayaran}</td>
                    <td className="p-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        item.status === 'Berhasil' ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' : 
                        item.status === 'Pending' ? 'bg-amber-50 text-amber-700 border border-amber-150' : 
                        'bg-rose-50 text-rose-700 border border-rose-150'
                      }`}>
                        {item.status}
                      </span>
                    </td>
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
              {Math.min(filteredData.length, currentPage * itemsPerPage)} dari {filteredData.length} Transaksi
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
                {showAddModal ? "Pencatatan Zakat Baru" : "Edit Transaksi Zakat"}
              </h3>
              <button 
                onClick={() => { setShowAddModal(false); setShowEditModal(false); }}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={showAddModal ? handleAdd : handleEdit} className="space-y-4 mt-4">
              {/* Tanggal */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Tanggal Penerimaan *</label>
                <input
                  type="date"
                  value={formTanggal}
                  onChange={(e) => {
                    setFormTanggal(e.target.value);
                    if (formErrors.tanggal) setFormErrors(p => ({ ...p, tanggal: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.tanggal ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {formErrors.tanggal && <p className="text-xs font-semibold text-rose-600">{formErrors.tanggal}</p>}
              </div>

              {/* Muzakki Name (select or input) */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nama Muzakki *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Masukkan nama pembayar zakat..."
                    value={formMuzakkiName}
                    onChange={(e) => {
                      setFormMuzakkiName(e.target.value);
                      if (formErrors.namaMuzakki) setFormErrors(p => ({ ...p, namaMuzakki: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                      formErrors.namaMuzakki ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                    }`}
                    list="muzakki-suggestions"
                  />
                  <datalist id="muzakki-suggestions">
                    {muzakkiList.map(m => (
                      <option key={m.id} value={m.nama} />
                    ))}
                  </datalist>
                </div>
                <p className="text-[10px] text-slate-400">Masukkan nama baru atau pilih dari daftar muzakki terdaftar.</p>
                {formErrors.namaMuzakki && <p className="text-xs font-semibold text-rose-600">{formErrors.namaMuzakki}</p>}
              </div>

              {/* Jenis Zakat */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Jenis Zakat</label>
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

              {/* Nominal */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nominal Rupiah *</label>
                <input
                  type="number"
                  placeholder="Contoh: 150000"
                  value={formNominal}
                  onChange={(e) => {
                    setFormNominal(e.target.value);
                    if (formErrors.nominal) setFormErrors(p => ({ ...p, nominal: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.nominal ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                />
                {formErrors.nominal && <p className="text-xs font-semibold text-rose-600">{formErrors.nominal}</p>}
              </div>

              {/* Metode Pembayaran */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Metode Pembayaran</label>
                <select
                  value={formMetode}
                  onChange={(e) => setFormMetode(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="E-Wallet">E-Wallet</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Status */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status Transaksi</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Berhasil">Berhasil</option>
                  <option value="Pending">Pending (Menunggu)</option>
                  <option value="Dibatalkan">Dibatalkan</option>
                </select>
              </div>

              {/* Keterangan */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Keterangan / Memo</label>
                <input
                  type="text"
                  placeholder="Catatan tambahan pembayaran..."
                  value={formKeterangan}
                  onChange={(e) => setFormKeterangan(e.target.value)}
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
              <h3 className="text-base font-bold text-slate-950">Impor Penerimaan Zakat via Excel</h3>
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
                  <li><strong>Tanggal</strong> (Format YYYY-MM-DD, Wajib)</li>
                  <li><strong>Jenis Zakat</strong> (Wajib, berisi: <strong>Zakat Fitrah</strong>, <strong>Zakat Maal</strong>, <strong>Zakat Profesi</strong>, atau <strong>Lainnya</strong>)</li>
                  <li><strong>Nominal</strong> atau <strong>Jumlah</strong> (Hanya Angka Positif, Wajib)</li>
                  <li><strong>Metode Pembayaran</strong> (Berisi: <strong>Tunai</strong>, <strong>Transfer Bank</strong>, <strong>E-Wallet</strong>, atau <strong>Lainnya</strong>)</li>
                  <li><strong>Status</strong> (Berisi: <strong>Berhasil</strong>, <strong>Pending</strong>, atau <strong>Dibatalkan</strong>)</li>
                  <li><strong>Keterangan</strong> (Keterangan opsional)</li>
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
                  Validasi Sukses! {importData.length} transaksi zakat siap diimpor ke sistem.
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
                <h3 className="text-lg font-bold text-slate-950">Hapus Transaksi Zakat</h3>
                <p className="text-sm text-slate-500 mt-2">
                  Apakah Anda yakin ingin menghapus transaksi <strong>{selectedTransaction?.nomorTransaksi}</strong>? Catatan keuangan zakat ini akan dihapus secara permanen.
                </p>
                
                <div className="flex gap-3 w-full mt-6">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs transition-colors"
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

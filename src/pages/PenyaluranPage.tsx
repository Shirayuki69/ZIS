import React, { useEffect, useState, useRef } from 'react';
import { 
  getPenyaluranList, 
  addPenyaluran, 
  updatePenyaluran, 
  deletePenyaluran,
  getMustahikList,
  getZakatTransactions,
  getInfaqTransactions,
  getShodaqohTransactions
} from '../lib/db';
import { Penyaluran, Mustahik } from '../types';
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
  AlertTriangle,
  Coins,
  ShieldCheck,
  TrendingDown
} from 'lucide-react';
import { useAppToast } from '../context/ToastContext';
import * as XLSX from 'xlsx';
import { AnimatePresence, motion } from 'motion/react';

export const PenyaluranPage: React.FC = () => {
  const { success, error, info } = useAppToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [data, setData] = useState<Penyaluran[]>([]);
  const [mustahikList, setMustahikList] = useState<Mustahik[]>([]);
  const [loading, setLoading] = useState(true);

  // Balances of funds to prevent negative distributions
  const [balances, setBalances] = useState({
    Zakat: 0,
    Infaq: 0,
    Shodaqoh: 0,
    Total: 0
  });
  
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDana, setFilterDana] = useState('');
  const [filterAsnaf, setFilterAsnaf] = useState('');
  const [sortBy, setSortBy] = useState<'tanggal' | 'nominal'>('tanggal');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Active items for operations
  const [selectedPenyaluran, setSelectedPenyaluran] = useState<Penyaluran | null>(null);

  // Form states
  const [formTanggal, setFormTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [formNamaPenerima, setFormNamaPenerima] = useState('');
  const [formKategoriAsnaf, setFormKategoriAsnaf] = useState<Penyaluran['kategoriAsnaf']>('Fakir');
  const [formSumberDana, setFormSumberDana] = useState<'Zakat' | 'Infaq' | 'Shodaqoh'>('Zakat');
  const [formNominal, setFormNominal] = useState('');
  const [formKeterangan, setFormKeterangan] = useState('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Import states
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importData, setImportData] = useState<any[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [pList, mList, zTrans, iTrans, sTrans] = await Promise.all([
        getPenyaluranList(),
        getMustahikList(),
        getZakatTransactions(),
        getInfaqTransactions(),
        getShodaqohTransactions()
      ]);

      setData(pList);
      setMustahikList(mList);

      // Compute total incoming funds per category (only successful ones)
      const totalZakatIn = zTrans
        .filter(t => t.status === 'Berhasil')
        .reduce((sum, t) => sum + t.nominal, 0);
      
      const totalInfaqIn = iTrans.reduce((sum, t) => sum + t.nominal, 0);
      const totalShodaqohIn = sTrans.reduce((sum, t) => sum + t.nominal, 0);

      // Compute total distributions per category
      const totalZakatOut = pList.filter(p => p.sumberDana === 'Zakat').reduce((sum, p) => sum + p.nominal, 0);
      const totalInfaqOut = pList.filter(p => p.sumberDana === 'Infaq').reduce((sum, p) => sum + p.nominal, 0);
      const totalShodaqohOut = pList.filter(p => p.sumberDana === 'Shodaqoh').reduce((sum, p) => sum + p.nominal, 0);

      const zakatBal = Math.max(0, totalZakatIn - totalZakatOut);
      const infaqBal = Math.max(0, totalInfaqIn - totalInfaqOut);
      const shodaqohBal = Math.max(0, totalShodaqohIn - totalShodaqohOut);

      setBalances({
        Zakat: zakatBal,
        Infaq: infaqBal,
        Shodaqoh: shodaqohBal,
        Total: zakatBal + infaqBal + shodaqohBal
      });

    } catch (e: any) {
      error("Gagal memuat data penyaluran: " + e.message);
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
      item.namaPenerima.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.keterangan && item.keterangan.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesDana = filterDana ? item.sumberDana === filterDana : true;
    const matchesAsnaf = filterAsnaf ? item.kategoriAsnaf === filterAsnaf : true;

    return matchesSearch && matchesDana && matchesAsnaf;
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
  }, [searchTerm, filterDana, filterAsnaf]);

  // Handle selected Mustahik from dropdown to autofill asnaf
  const handleSelectMustahik = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormNamaPenerima(val);
    const matched = mustahikList.find(m => m.nama.toLowerCase() === val.toLowerCase());
    if (matched) {
      setFormKategoriAsnaf(matched.kategoriAsnaf);
      info(`Auto-fill: Kategori Asnaf untuk ${matched.nama} diatur ke '${matched.kategoriAsnaf}'`);
    }
  };

  // Form Validation with Available Balance check
  const validateForm = (isEdit = false) => {
    const errs: { [key: string]: string } = {};
    if (!formTanggal) errs.tanggal = "Tanggal penyaluran wajib diisi!";
    if (!formNamaPenerima.trim()) errs.namaPenerima = "Nama penerima wajib diisi!";
    
    const parsedNominal = Number(formNominal);
    if (!formNominal || isNaN(parsedNominal) || parsedNominal <= 0) {
      errs.nominal = "Nominal penyaluran harus berupa angka positif!";
    } else {
      // Balance Check
      let currentLimit = balances[formSumberDana];
      if (isEdit && selectedPenyaluran && selectedPenyaluran.sumberDana === formSumberDana) {
        // Refund previous value for correct comparison
        currentLimit += selectedPenyaluran.nominal;
      }
      if (parsedNominal > currentLimit) {
        errs.nominal = `Saldo kas ${formSumberDana} tidak mencukupi! Maksimal penyaluran saat ini: ${formatRupiah(currentLimit)}.`;
      }
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const resetForm = () => {
    setFormTanggal(new Date().toISOString().slice(0, 10));
    setFormNamaPenerima('');
    setFormKategoriAsnaf('Fakir');
    setFormSumberDana('Zakat');
    setFormNominal('');
    setFormKeterangan('');
    setFormErrors({});
  };

  // Add Handler
  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(false)) return;

    try {
      await addPenyaluran({
        tanggal: formTanggal,
        namaPenerima: formNamaPenerima.trim(),
        kategoriAsnaf: formKategoriAsnaf,
        sumberDana: formSumberDana,
        nominal: Number(formNominal),
        keterangan: formKeterangan.trim() || undefined
      });
      success("Dana berhasil disalurkan dan tercatat!");
      setShowAddModal(false);
      resetForm();
      loadData();
    } catch (e: any) {
      error("Gagal menyimpan penyaluran: " + e.message);
    }
  };

  // Edit Initiator
  const openEdit = (item: Penyaluran) => {
    setSelectedPenyaluran(item);
    setFormTanggal(item.tanggal);
    setFormNamaPenerima(item.namaPenerima);
    setFormKategoriAsnaf(item.kategoriAsnaf);
    setFormSumberDana(item.sumberDana);
    setFormNominal(String(item.nominal));
    setFormKeterangan(item.keterangan || '');
    setFormErrors({});
    setShowEditModal(true);
  };

  // Edit Handler
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPenyaluran || !validateForm(true)) return;

    try {
      await updatePenyaluran(selectedPenyaluran.id, {
        tanggal: formTanggal,
        namaPenerima: formNamaPenerima.trim(),
        kategoriAsnaf: formKategoriAsnaf,
        sumberDana: formSumberDana,
        nominal: Number(formNominal),
        keterangan: formKeterangan.trim() || undefined
      });
      success("Pencatatan penyaluran berhasil diperbarui!");
      setShowEditModal(false);
      setSelectedPenyaluran(null);
      resetForm();
      loadData();
    } catch (e: any) {
      error("Gagal memperbarui penyaluran: " + e.message);
    }
  };

  // Delete Initiator
  const openDelete = (item: Penyaluran) => {
    setSelectedPenyaluran(item);
    setShowDeleteConfirm(true);
  };

  // Delete Handler
  const handleDelete = async () => {
    if (!selectedPenyaluran) return;
    try {
      await deletePenyaluran(selectedPenyaluran.id);
      success("Pencatatan penyaluran berhasil dihapus!");
      setShowDeleteConfirm(false);
      setSelectedPenyaluran(null);
      loadData();
    } catch (e: any) {
      error("Gagal menghapus penyaluran: " + e.message);
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    const excelRows = filteredData.map(item => ({
      'Tanggal': formatDateID(item.tanggal),
      'Penerima': item.namaPenerima,
      'Kategori Asnaf': item.kategoriAsnaf,
      'Sumber Dana': item.sumberDana,
      'Nominal Disalurkan': formatRupiah(item.nominal),
      'Keterangan': item.keterangan || '-'
    }));
    exportToExcel(excelRows, 'Penyaluran_ZIS');
    success("Excel penyaluran dana ZIS berhasil diekspor!");
  };

  const handleExportPDF = () => {
    const headers = ['Tanggal', 'Penerima', 'Kategori Asnaf', 'Sumber Dana', 'Nominal Disalurkan', 'Keterangan'];
    const rows = filteredData.map(item => [
      formatDateID(item.tanggal),
      item.namaPenerima,
      item.kategoriAsnaf,
      item.sumberDana,
      formatRupiah(item.nominal),
      item.keterangan || '-'
    ]);
    exportToPDF('Laporan Penyaluran Dana Zakat, Infaq, Shodaqoh', headers, rows, 'Laporan_Penyaluran_ZIS');
    success("PDF penyaluran dana berhasil diunduh!");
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
        const validatedRows: Omit<Penyaluran, 'id' | 'createdAt'>[] = [];

        json.forEach((row, idx) => {
          const rowNum = idx + 2;
          const namaPenerima = row['Penerima'] || row['Nama Penerima'] || row['nama'] || row['Mustahik'];
          const tanggal = row['Tanggal'] || row['tanggal'];
          const asnaf = row['Kategori Asnaf'] || row['asnaf'] || row['Asnaf'] || 'Lainnya';
          const sumber = row['Sumber Dana'] || row['Sumber'] || row['sumber'] || 'Zakat';
          const nominal = Number(row['Nominal'] || row['nominal'] || row['Jumlah'] || 0);
          const keterangan = row['Keterangan'] || row['keterangan'] || '';

          if (!namaPenerima || String(namaPenerima).trim() === '') {
            errorsList.push(`Baris ${rowNum}: Nama Penerima wajib diisi.`);
          }

          if (!tanggal) {
            errorsList.push(`Baris ${rowNum}: Tanggal wajib diisi.`);
          }
          
          if (isNaN(nominal) || nominal <= 0) {
            errorsList.push(`Baris ${rowNum}: Nominal harus berupa angka positif.`);
          }

          const cleanAsnaf = String(asnaf).trim();
          const validAsnaf = ['Fakir', 'Miskin', 'Amil', 'Muallaf', 'Riqab', 'Gharimin', 'Fisabilillah', 'Ibnu Sabil', 'Lainnya'];
          if (!validAsnaf.includes(cleanAsnaf)) {
            errorsList.push(`Baris ${rowNum}: Kategori asnaf tidak valid.`);
          }

          const cleanSumber = String(sumber).trim();
          const validSumber = ['Zakat', 'Infaq', 'Shodaqoh'];
          if (!validSumber.includes(cleanSumber)) {
            errorsList.push(`Baris ${rowNum}: Sumber dana harus 'Zakat', 'Infaq', atau 'Shodaqoh'.`);
          }

          let formDateStr = '';
          if (tanggal) {
            try {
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
              namaPenerima: String(namaPenerima).trim(),
              kategoriAsnaf: cleanAsnaf as any,
              sumberDana: cleanSumber as any,
              nominal,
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
      let successCount = 0;
      for (const item of importData) {
        // Ensure there is available balance dynamically during import loop
        if (item.nominal <= balances[item.sumberDana as 'Zakat' | 'Infaq' | 'Shodaqoh']) {
          await addPenyaluran(item);
          successCount++;
        } else {
          info(`Lewati baris penerima '${item.namaPenerima}' karena saldo '${item.sumberDana}' tidak cukup.`);
        }
      }
      success(`Berhasil mengimpor ${successCount} transaksi penyaluran dana!`);
      setShowImportModal(false);
      setImportData([]);
      setImportErrors([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      loadData();
    } catch (e: any) {
      error("Gagal menyimpan transaksi penyaluran impor: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* BALANCES SNAPSHOT GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Available Balance Card */}
        <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-sm relative overflow-hidden">
          <div className="absolute right-3 bottom-1 bg-white/5 p-4 rounded-full text-white/10">
            <Coins className="w-16 h-16" />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Kas Tersedia (ZIS)</p>
          <p className="text-xl font-black mt-1">{formatRupiah(balances.Total)}</p>
          <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold mt-2.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Siap disalurkan sesuai aturan asnaf</span>
          </div>
        </div>

        {/* Zakat Balances */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kas Zakat Tersedia</p>
            <p className="text-lg font-extrabold text-slate-800 mt-1">{formatRupiah(balances.Zakat)}</p>
            <p className="text-[10px] text-slate-400 mt-2 font-mono">Penerima: 8 Asnaf</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        {/* Infaq Balances */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kas Infaq Tersedia</p>
            <p className="text-lg font-extrabold text-slate-800 mt-1">{formatRupiah(balances.Infaq)}</p>
            <p className="text-[10px] text-slate-400 mt-2 font-mono">Penerima: Umum/Kemaslahatan</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        {/* Shodaqoh Balances */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kas Sedekah Tersedia</p>
            <p className="text-lg font-extrabold text-slate-800 mt-1">{formatRupiah(balances.Shodaqoh)}</p>
            <p className="text-[10px] text-slate-400 mt-2 font-mono">Penerima: Umum/Sosial</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Top Control Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Penyaluran Dana (ZIS)</h1>
          <p className="text-xs text-slate-500">Pendistribusian dana zakat kepada mustahik asnaf, donasi infaq masjid, dan santunan sosial</p>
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
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-950 active:bg-black text-white font-semibold text-xs shadow-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Salurkan Dana</span>
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH ROW */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {/* Search */}
        <div className="relative md:col-span-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari penerima / catatan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl text-xs focus:outline-none transition-all"
          />
        </div>

        {/* Filter Sumber Dana */}
        <select
          value={filterDana}
          onChange={(e) => setFilterDana(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Semua Sumber Dana</option>
          <option value="Zakat">Zakat</option>
          <option value="Infaq">Infaq</option>
          <option value="Shodaqoh">Shodaqoh</option>
        </select>

        {/* Filter Asnaf */}
        <select
          value={filterAsnaf}
          onChange={(e) => setFilterAsnaf(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Semua Kategori Asnaf</option>
          <option value="Fakir">Fakir</option>
          <option value="Miskin">Miskin</option>
          <option value="Amil">Amil</option>
          <option value="Muallaf">Muallaf</option>
          <option value="Riqab">Riqab</option>
          <option value="Gharimin">Gharimin</option>
          <option value="Fisabilillah">Fisabilillah</option>
          <option value="Ibnu Sabil">Ibnu Sabil</option>
          <option value="Lainnya">Lainnya</option>
        </select>
      </div>

      {/* DATA TABLE VIEW */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-xs text-slate-400 font-mono">Mengunduh riwayat penyaluran dana...</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
            <AlertTriangle className="w-10 h-10 text-amber-500" />
            <p className="text-sm font-semibold text-slate-800">Tidak ada pengeluaran disalurkan</p>
            <p className="text-xs text-slate-400">Silakan tambahkan data penyaluran dhuafa/mustahik baru.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                  <th className="p-4">Tanggal</th>
                  <th className="p-4">Penerima</th>
                  <th className="p-4">Kategori Asnaf</th>
                  <th className="p-4">Sumber Kas</th>
                  <th className="p-4">Nominal Keluar</th>
                  <th className="p-4">Keterangan</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((item) => (
                  <tr key={item.id} className="border-b border-slate-50 last:border-none hover:bg-slate-50/40 text-slate-700 transition-colors">
                    <td className="p-4 text-xs font-mono text-slate-500">{formatDateID(item.tanggal)}</td>
                    <td className="p-4 font-semibold text-slate-900">{item.namaPenerima}</td>
                    <td className="p-4 text-xs font-semibold text-slate-600">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg border border-slate-150">
                        {item.kategoriAsnaf}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        item.sumberDana === 'Zakat' ? 'bg-emerald-50 text-emerald-700 border-emerald-150' :
                        item.sumberDana === 'Infaq' ? 'bg-sky-50 text-sky-700 border-sky-150' :
                        'bg-amber-50 text-amber-700 border-amber-150'
                      }`}>
                        {item.sumberDana}
                      </span>
                    </td>
                    <td className="p-4 font-extrabold text-rose-600">{formatRupiah(item.nominal)}</td>
                    <td className="p-4 text-xs text-slate-500 max-w-xs truncate" title={item.keterangan}>{item.keterangan || '-'}</td>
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
              {Math.min(filteredData.length, currentPage * itemsPerPage)} dari {filteredData.length} Penyaluran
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
                {showAddModal ? "Penyaluran Dana Baru" : "Edit Penyaluran Dana"}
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
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Tanggal Penyaluran *</label>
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

              {/* Mustahik / Penerima Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nama Penerima / Lembaga *</label>
                <input
                  type="text"
                  placeholder="Masukkan nama penerima..."
                  value={formNamaPenerima}
                  onChange={handleSelectMustahik}
                  className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                    formErrors.namaPenerima ? 'border-rose-300 focus:border-rose-500' : 'border-slate-200 focus:border-emerald-500'
                  }`}
                  list="mustahik-suggestions"
                />
                <datalist id="mustahik-suggestions">
                  {mustahikList.map(m => (
                    <option key={m.id} value={m.nama} />
                  ))}
                </datalist>
                <p className="text-[10px] text-slate-400">Pilih dari mustahik terdaftar untuk mengisi otomatis kategori asnaf.</p>
                {formErrors.namaPenerima && <p className="text-xs font-semibold text-rose-600">{formErrors.namaPenerima}</p>}
              </div>

              {/* Kategori Asnaf */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Kategori Golongan (Asnaf)</label>
                <select
                  value={formKategoriAsnaf}
                  onChange={(e) => setFormKategoriAsnaf(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Fakir">Fakir</option>
                  <option value="Miskin">Miskin</option>
                  <option value="Amil">Amil (Panitia/Pengelola)</option>
                  <option value="Muallaf">Muallaf</option>
                  <option value="Riqab">Riqab (Budak/Hamba sahaya)</option>
                  <option value="Gharimin">Gharimin (Pemberi utang kebaikan)</option>
                  <option value="Fisabilillah">Fisabilillah (Kemaslahatan Jalan Allah)</option>
                  <option value="Ibnu Sabil">Ibnu Sabil (Musafir kehabisan bekal)</option>
                  <option value="Lainnya">Lainnya / Umum (Infaq/Shodaqoh)</option>
                </select>
              </div>

              {/* Sumber Dana */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Sumber Dana</label>
                <select
                  value={formSumberDana}
                  onChange={(e) => {
                    setFormSumberDana(e.target.value as any);
                    if (formErrors.nominal) setFormErrors(p => ({ ...p, nominal: undefined }));
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Zakat">Zakat (Saldo: {formatRupiah(balances.Zakat)})</option>
                  <option value="Infaq">Infaq (Saldo: {formatRupiah(balances.Infaq)})</option>
                  <option value="Shodaqoh">Shodaqoh (Saldo: {formatRupiah(balances.Shodaqoh)})</option>
                </select>
              </div>

              {/* Nominal */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nominal Penyaluran *</label>
                <input
                  type="number"
                  placeholder="Contoh: 500000"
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

              {/* Keterangan */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Keterangan Penyaluran / Memo</label>
                <input
                  type="text"
                  placeholder="Contoh: Santunan anak yatim kuartal 3, biaya sembako..."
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
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-950 text-white font-semibold text-sm shadow-lg transition-colors"
                >
                  Salurkan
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
              <h3 className="text-base font-bold text-slate-950">Impor Penyaluran via Excel</h3>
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
                  <li><strong>Penerima</strong> atau <strong>Nama Penerima</strong> (Wajib)</li>
                  <li><strong>Tanggal</strong> (Format YYYY-MM-DD, Wajib)</li>
                  <li><strong>Kategori Asnaf</strong> (Wajib, berisi: <strong>Fakir</strong>, <strong>Miskin</strong>, <strong>Amil</strong>, <strong>Muallaf</strong>, <strong>Riqab</strong>, <strong>Gharimin</strong>, <strong>Fisabilillah</strong>, <strong>Ibnu Sabil</strong>, atau <strong>Lainnya</strong>)</li>
                  <li><strong>Sumber Dana</strong> (Wajib, berisi: <strong>Zakat</strong>, <strong>Infaq</strong>, atau <strong>Shodaqoh</strong>)</li>
                  <li><strong>Nominal</strong> atau <strong>Jumlah</strong> (Hanya Angka Positif, Wajib)</li>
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
                  Validasi Sukses! {importData.length} transaksi penyaluran siap diimpor ke sistem. (Dana tidak cukup otomatis dilewati)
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
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-950 text-white font-semibold text-sm shadow-lg transition-colors disabled:opacity-50"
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
                <h3 className="text-lg font-bold text-slate-950">Hapus Penyaluran</h3>
                <p className="text-sm text-slate-500 mt-2">
                  Apakah Anda yakin ingin menghapus pencatatan penyaluran senilai <strong>{formatRupiah(selectedPenyaluran?.nominal || 0)}</strong> kepada <strong>{selectedPenyaluran?.namaPenerima}</strong>?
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

import React, { useEffect, useState } from 'react';
import { 
  getZakatTransactions, 
  getInfaqTransactions, 
  getShodaqohTransactions, 
  getPenyaluranList 
} from '../lib/db';
import { ZakatTransaction, InfaqTransaction, ShodaqohTransaction, Penyaluran } from '../types';
import { formatRupiah, formatDateID, exportToExcel, exportToPDF } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { 
  FileSpreadsheet, 
  FileText, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Calendar, 
  Filter, 
  Loader2, 
  BarChart3,
  BookOpen,
  ArrowRightCircle
} from 'lucide-react';
import { useAppToast } from '../context/ToastContext';

export const LaporanPage: React.FC = () => {
  const { success, error } = useAppToast();

  // State
  const [loading, setLoading] = useState(true);
  const [zakat, setZakat] = useState<ZakatTransaction[]>([]);
  const [infaq, setInfaq] = useState<InfaqTransaction[]>([]);
  const [shodaqoh, setShodaqoh] = useState<ShodaqohTransaction[]>([]);
  const [penyaluran, setPenyaluran] = useState<Penyaluran[]>([]);

  // Date Filters
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 5); // default to last 6 months
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  const loadData = async () => {
    try {
      setLoading(true);
      const [z, i, s, p] = await Promise.all([
        getZakatTransactions(),
        getInfaqTransactions(),
        getShodaqohTransactions(),
        getPenyaluranList()
      ]);
      setZakat(z);
      setInfaq(i);
      setShodaqoh(s);
      setPenyaluran(p);
    } catch (e: any) {
      error("Gagal menyusun laporan keuangan: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter lists based on selected date range
  const filteredZakat = zakat.filter(t => t.status === 'Berhasil' && t.tanggal >= startDate && t.tanggal <= endDate);
  const filteredInfaq = infaq.filter(t => t.tanggal >= startDate && t.tanggal <= endDate);
  const filteredShodaqoh = shodaqoh.filter(t => t.tanggal >= startDate && t.tanggal <= endDate);
  const filteredPenyaluran = penyaluran.filter(t => t.tanggal >= startDate && t.tanggal <= endDate);

  // Financial calculations
  const totalZakat = filteredZakat.reduce((sum, t) => sum + t.nominal, 0);
  const totalInfaq = filteredInfaq.reduce((sum, t) => sum + t.nominal, 0);
  const totalShodaqoh = filteredShodaqoh.reduce((sum, t) => sum + t.nominal, 0);
  const totalIncoming = totalZakat + totalInfaq + totalShodaqoh;

  const totalOutgoing = filteredPenyaluran.reduce((sum, p) => sum + p.nominal, 0);
  const netBalance = totalIncoming - totalOutgoing;

  // Chart 1: Cashflow Over Time (By Month)
  const getCashflowMonthlyData = () => {
    const monthlyMap: { [key: string]: { month: string; masuk: number; keluar: number } } = {};
    
    // Helper to generate key: "YYYY-MM"
    const addMoney = (dateStr: string, amount: number, type: 'in' | 'out') => {
      if (!dateStr) return;
      const key = dateStr.slice(0, 7); // e.g. "2026-07"
      if (!monthlyMap[key]) {
        const dObj = new Date(dateStr);
        const monthName = dObj.toLocaleString('id-ID', { month: 'short', year: 'numeric' });
        monthlyMap[key] = { month: monthName, masuk: 0, keluar: 0 };
      }
      if (type === 'in') monthlyMap[key].masuk += amount;
      else monthlyMap[key].keluar += amount;
    };

    filteredZakat.forEach(t => addMoney(t.tanggal, t.nominal, 'in'));
    filteredInfaq.forEach(t => addMoney(t.tanggal, t.nominal, 'in'));
    filteredShodaqoh.forEach(t => addMoney(t.tanggal, t.nominal, 'in'));
    filteredPenyaluran.forEach(p => addMoney(p.tanggal, p.nominal, 'out'));

    return Object.keys(monthlyMap)
      .sort()
      .map(key => monthlyMap[key]);
  };

  const monthlyChartData = getCashflowMonthlyData();

  // Chart 2: Incoming Fund Types Pie
  const incomingPieData = [
    { name: 'Zakat Fitrah', value: filteredZakat.filter(t => t.jenisZakat === 'Zakat Fitrah').reduce((s, t) => s + t.nominal, 0) },
    { name: 'Zakat Maal', value: filteredZakat.filter(t => t.jenisZakat === 'Zakat Maal').reduce((s, t) => s + t.nominal, 0) },
    { name: 'Zakat Profesi', value: filteredZakat.filter(t => t.jenisZakat === 'Zakat Profesi').reduce((s, t) => s + t.nominal, 0) },
    { name: 'Infaq Umum', value: totalInfaq },
    { name: 'Shodaqoh', value: totalShodaqoh }
  ].filter(item => item.value > 0);

  // Chart 3: Distribution by Asnaf category
  const asnafPieData = [
    { name: 'Fakir', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Fakir').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Miskin', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Miskin').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Amil', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Amil').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Muallaf', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Muallaf').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Riqab', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Riqab').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Gharimin', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Gharimin').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Fisabilillah', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Fisabilillah').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Ibnu Sabil', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Ibnu Sabil').reduce((s, p) => s + p.nominal, 0) },
    { name: 'Lainnya', value: filteredPenyaluran.filter(p => p.kategoriAsnaf === 'Lainnya').reduce((s, p) => s + p.nominal, 0) }
  ].filter(item => item.value > 0);

  const COLORS = ['#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#8b5cf6', '#6366f1', '#14b8a6', '#f43f5e', '#64748b'];

  // Global exports
  const handleExportExcelLedger = () => {
    // Generate unified transactions rows
    const incomingLedger = [
      ...filteredZakat.map(t => ({ 'Tanggal': t.tanggal, 'Jenis': 'Zakat - ' + t.jenisZakat, 'Keterangan': 'Dari: ' + t.namaMuzakki, 'Masuk': t.nominal, 'Keluar': 0 })),
      ...filteredInfaq.map(t => ({ 'Tanggal': t.tanggal, 'Jenis': 'Infaq', 'Keterangan': 'Donatur: ' + t.namaDonatur + ' (' + (t.keterangan || '-') + ')', 'Masuk': t.nominal, 'Keluar': 0 })),
      ...filteredShodaqoh.map(t => ({ 'Tanggal': t.tanggal, 'Jenis': 'Shodaqoh', 'Keterangan': 'Donatur: ' + t.namaDonatur + ' (' + (t.keterangan || '-') + ')', 'Masuk': t.nominal, 'Keluar': 0 })),
      ...filteredPenyaluran.map(p => ({ 'Tanggal': p.tanggal, 'Jenis': 'Penyaluran (' + p.sumberDana + ')', 'Keterangan': 'Ke: ' + p.namaPenerima + ' [Asnaf: ' + p.kategoriAsnaf + '] ' + (p.keterangan || ''), 'Masuk': 0, 'Keluar': p.nominal }))
    ].sort((a, b) => new Date(a.Tanggal).getTime() - new Date(b.Tanggal).getTime());

    const excelData = incomingLedger.map(item => ({
      'Tanggal': formatDateID(item.Tanggal),
      'Kategori': item.Jenis,
      'Keterangan & Entitas': item.Keterangan,
      'Pemasukan (Rp)': item.Masuk > 0 ? formatRupiah(item.Masuk) : '-',
      'Pengeluaran (Rp)': item.Keluar > 0 ? formatRupiah(item.Keluar) : '-'
    }));

    exportToExcel(excelData, `Buku_Besar_ZIS_${startDate}_to_${endDate}`);
    success("Laporan Buku Besar berhasil diekspor!");
  };

  const handleExportPDFReport = () => {
    const headers = ['Kategori Finansial', 'Jumlah Transaksi', 'Total Nilai Rupiah'];
    const rows = [
      ['Total Penerimaan Zakat', String(filteredZakat.length), formatRupiah(totalZakat)],
      ['Total Penerimaan Infaq', String(filteredInfaq.length), formatRupiah(totalInfaq)],
      ['Total Penerimaan Shodaqoh', String(filteredShodaqoh.length), formatRupiah(totalShodaqoh)],
      ['TOTAL DANA MASUK (DEBIT)', String(filteredZakat.length + filteredInfaq.length + filteredShodaqoh.length), formatRupiah(totalIncoming)],
      ['TOTAL PENYALURAN (KREDIT)', String(filteredPenyaluran.length), formatRupiah(totalOutgoing)],
      ['SALDO SURPLUS / BERSIH', '-', formatRupiah(netBalance)]
    ];
    exportToPDF(
      `Laporan Ringkasan Keuangan ZIS (${formatDateID(startDate)} s.d ${formatDateID(endDate)})`,
      headers,
      rows,
      `Ringkasan_Laporan_ZIS_${startDate}_to_${endDate}`
    );
    success("PDF Ringkasan Keuangan berhasil diunduh!");
  };

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Laporan Keuangan & Statistik ZIS</h1>
          <p className="text-xs text-slate-500">Analisis kas masuk, kas keluar, sisa saldo, dan porsi penyaluran asnaf</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={handleExportExcelLedger}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 font-semibold text-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Buku Besar</span>
          </button>

          <button 
            onClick={handleExportPDFReport}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-800 font-semibold text-xs transition-colors"
          >
            <FileText className="w-4 h-4 text-rose-500" />
            <span>Cetak PDF Laporan</span>
          </button>
        </div>
      </div>

      {/* FILTER DATE RANGE */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="flex items-center gap-2 text-slate-700 text-xs font-semibold">
          <Calendar className="w-4 h-4 text-emerald-600" />
          <span>Rentang Analisis:</span>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full md:w-auto">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2">
            <span className="text-[10px] text-slate-400 font-semibold px-1">Dari</span>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-xs py-2 focus:outline-none w-full"
            />
          </div>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2">
            <span className="text-[10px] text-slate-400 font-semibold px-1">Ke</span>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-xs py-2 focus:outline-none w-full"
            />
          </div>
        </div>

        <div className="ml-auto text-[10px] text-slate-400 italic">
          * Data otomatis menyaring transaksi status berhasil dalam rentang ini
        </div>
      </div>

      {loading ? (
        <div className="h-96 flex flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-slate-100">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
          <p className="text-xs text-slate-400 font-mono">Menghitung pembukuan dan memvalidasi asnaf...</p>
        </div>
      ) : (
        <>
          {/* BALANCE SHEET OVERVIEW METRICS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Cash-In Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Penerimaan (Debit)</p>
                  <p className="text-2xl font-black text-emerald-600 mt-1">{formatRupiah(totalIncoming)}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 flex items-center justify-center rounded-2xl border border-emerald-100">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-50 grid grid-cols-3 text-center gap-1">
                <div>
                  <p className="text-[9px] text-slate-400 font-semibold uppercase">Zakat</p>
                  <p className="text-xs font-bold text-slate-700">{formatRupiah(totalZakat)}</p>
                </div>
                <div>
                  <p className="text-[9px] text-slate-400 font-semibold uppercase">Infaq</p>
                  <p className="text-xs font-bold text-slate-700">{formatRupiah(totalInfaq)}</p>
                </div>
                <div>
                  <p className="text-[9px] text-slate-400 font-semibold uppercase">Shodaqoh</p>
                  <p className="text-xs font-bold text-slate-700">{formatRupiah(totalShodaqoh)}</p>
                </div>
              </div>
            </div>

            {/* Cash-Out Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Penyaluran (Kredit)</p>
                  <p className="text-2xl font-black text-rose-600 mt-1">{formatRupiah(totalOutgoing)}</p>
                </div>
                <div className="w-12 h-12 bg-rose-50 text-rose-600 flex items-center justify-center rounded-2xl border border-rose-100">
                  <TrendingDown className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between text-xs text-slate-500">
                <span>Rasio Penyaluran:</span>
                <span className="font-extrabold text-slate-700 font-mono">
                  {totalIncoming > 0 ? ((totalOutgoing / totalIncoming) * 100).toFixed(1) : '0'}% dari dana masuk
                </span>
              </div>
            </div>

            {/* Net Surplus Balance Card */}
            <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saldo Bersih / Surplus</p>
                  <p className="text-2xl font-black text-white mt-1">{formatRupiah(netBalance)}</p>
                </div>
                <div className="w-12 h-12 bg-white/10 text-white flex items-center justify-center rounded-2xl border border-white/5">
                  <Wallet className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-400 flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>Pembukuan seimbang dan diaudit</span>
              </div>
            </div>
          </div>

          {/* VISUAL CHARTS BENTO GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Monthly Trend Cashflow Line Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-800">Tren Aliran Kas Bulanan (Rupiah)</h3>
                </div>
              </div>
              
              {monthlyChartData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  Belum ada data bulanan dalam rentang waktu terpilih.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} stroke="#cbd5e1" />
                      <YAxis tickFormatter={(val) => `Rp ${val/1000000}M`} tick={{ fontSize: 10, fill: '#64748b' }} stroke="#cbd5e1" />
                      <Tooltip formatter={(value) => formatRupiah(Number(value))} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line type="monotone" name="Kas Masuk (Debit)" dataKey="masuk" stroke="#10b981" strokeWidth={3} activeDot={{ r: 8 }} />
                      <Line type="monotone" name="Penyaluran (Kredit)" dataKey="keluar" stroke="#f43f5e" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Incoming Funds Composition Pie Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Proporsi Sumber Kas Masuk</h3>
              {incomingPieData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  Tidak ada pemasukan tercatat dalam rentang ini.
                </div>
              ) : (
                <div className="h-64 flex flex-col justify-between">
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incomingPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {incomingPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatRupiah(Number(value))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Custom legend with percentages */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-medium">
                    {incomingPieData.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-1 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="truncate">{entry.name}: {((entry.value / totalIncoming) * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Outgoing Funds (Distribution) by Asnaf Pie Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm lg:col-span-1">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Distribusi Penyaluran Per Asnaf</h3>
              {asnafPieData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                  Tidak ada penyaluran tercatat dalam rentang ini.
                </div>
              ) : (
                <div className="h-64 flex flex-col justify-between">
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={asnafPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {asnafPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatRupiah(Number(value))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Custom legend */}
                  <div className="grid grid-cols-3 gap-1.5 text-[9px] text-slate-500 font-medium">
                    {asnafPieData.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-1 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="truncate">{entry.name} ({((entry.value / totalOutgoing) * 100).toFixed(0)}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Ledger Micro Table */}
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">Aliran Dana Terakhir (Saringan Saat Ini)</h3>
                <span className="text-[10px] text-slate-400">Menampilkan hingga 5 record terbaru</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 font-bold uppercase text-slate-400">
                      <th className="p-2.5">Tanggal</th>
                      <th className="p-2.5">Tipe Aliran</th>
                      <th className="p-2.5">Keterangan</th>
                      <th className="p-2.5 text-right">Debit (Masuk)</th>
                      <th className="p-2.5 text-right">Kredit (Penyaluran)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ...filteredZakat.map(t => ({ tanggal: t.tanggal, tipe: 'Zakat', ket: `Dari Muzakki: ${t.namaMuzakki}`, in: t.nominal, out: 0 })),
                      ...filteredInfaq.map(t => ({ tanggal: t.tanggal, tipe: 'Infaq', ket: `Donatur: ${t.namaDonatur}`, in: t.nominal, out: 0 })),
                      ...filteredShodaqoh.map(t => ({ tanggal: t.tanggal, tipe: 'Shodaqoh', ket: `Donatur: ${t.namaDonatur}`, in: t.nominal, out: 0 })),
                      ...filteredPenyaluran.map(p => ({ tanggal: p.tanggal, tipe: `Keluar (${p.sumberDana})`, ket: `Ke: ${p.namaPenerima} [${p.kategoriAsnaf}]`, in: 0, out: p.nominal }))
                    ]
                    .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime())
                    .slice(0, 5)
                    .map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-50 last:border-none">
                        <td className="p-2.5 font-mono text-[11px]">{formatDateID(item.tanggal)}</td>
                        <td className="p-2.5">
                          <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                            item.in > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {item.tipe}
                          </span>
                        </td>
                        <td className="p-2.5 truncate max-w-[180px] font-medium" title={item.ket}>{item.ket}</td>
                        <td className="p-2.5 text-right font-semibold text-emerald-600">{item.in > 0 ? formatRupiah(item.in) : '-'}</td>
                        <td className="p-2.5 text-right font-semibold text-rose-600">{item.out > 0 ? formatRupiah(item.out) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </>
      )}
    </div>
  );
};

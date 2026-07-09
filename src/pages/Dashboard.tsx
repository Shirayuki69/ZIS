import React, { useEffect, useState } from 'react';
import { 
  getMuzakkiList, 
  getMustahikList, 
  getZakatTransactions, 
  getInfaqTransactions, 
  getShodaqohTransactions, 
  getPenyaluranList,
  seedDemoDataIfEmpty
} from '../lib/db';
import { formatRupiah, formatDateID } from '../lib/utils';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Users, 
  UserCheck, 
  DollarSign, 
  Heart, 
  Gift, 
  ArrowUpRight, 
  ArrowDownRight,
  DatabaseZap,
  Loader2
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';
import { motion } from 'motion/react';
import { useAppToast } from '../context/ToastContext';

export const Dashboard: React.FC = () => {
  const { success, info } = useAppToast();
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Raw Data
  const [stats, setStats] = useState({
    totalDanaMasuk: 0,
    totalDanaKeluar: 0,
    saldo: 0,
    totalZakat: 0,
    totalInfaq: 0,
    totalShodaqoh: 0,
    jumlahMuzakki: 0,
    jumlahMustahik: 0,
  });

  const [recentMasuk, setRecentMasuk] = useState<any[]>([]);
  const [recentKeluar, setRecentKeluar] = useState<any[]>([]);
  const [monthlyChartData, setMonthlyChartData] = useState<any[]>([]);

  const fetchAllStats = async () => {
    try {
      setLoading(true);
      // Auto-seed if first time
      const didSeed = await seedDemoDataIfEmpty();
      if (didSeed) {
        info("Database kosong dideteksi. Data simulasi ZIS berhasil dimuat otomatis!");
      }

      const [
        muzakki, 
        mustahik, 
        zakatTrans, 
        infaqTrans, 
        shodaqohTrans, 
        penyaluran
      ] = await Promise.all([
        getMuzakkiList(),
        getMustahikList(),
        getZakatTransactions(),
        getInfaqTransactions(),
        getShodaqohTransactions(),
        getPenyaluranList()
      ]);

      // Calculate totals
      const totalZakat = zakatTrans
        .filter(t => t.status === 'Berhasil')
        .reduce((sum, t) => sum + t.nominal, 0);

      const totalInfaq = infaqTrans.reduce((sum, t) => sum + t.nominal, 0);
      const totalShodaqoh = shodaqohTrans.reduce((sum, t) => sum + t.nominal, 0);

      const totalDanaMasuk = totalZakat + totalInfaq + totalShodaqoh;
      const totalDanaKeluar = penyaluran.reduce((sum, p) => sum + p.nominal, 0);
      const saldo = totalDanaMasuk - totalDanaKeluar;

      setStats({
        totalDanaMasuk,
        totalDanaKeluar,
        saldo,
        totalZakat,
        totalInfaq,
        totalShodaqoh,
        jumlahMuzakki: muzakki.length,
        jumlahMustahik: mustahik.length,
      });

      // Construct Recent Transactions (Combined Income)
      const combinedMasuk = [
        ...zakatTrans.map(t => ({ ...t, tipe: 'Zakat', label: t.namaMuzakki, isZakat: true })),
        ...infaqTrans.map(t => ({ ...t, tipe: 'Infaq', label: t.namaDonatur })),
        ...shodaqohTrans.map(t => ({ ...t, tipe: 'Shodaqoh', label: t.namaDonatur }))
      ]
      .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime())
      .slice(0, 5);

      setRecentMasuk(combinedMasuk);
      setRecentKeluar(penyaluran.slice(0, 5));

      // Construct Monthly Chart Data (Last 6 Months)
      const monthsMap: { [key: string]: { nama: string; zakat: number; infaq: number; shodaqoh: number; penyaluran: number; masuk: number } } = {};
      
      const formatMonthYear = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
      };

      // Initialize past 5 months + current month
      const today = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const mKey = formatMonthYear(d.toISOString().slice(0,10));
        monthsMap[mKey] = { nama: mKey, zakat: 0, infaq: 0, shodaqoh: 0, penyaluran: 0, masuk: 0 };
      }

      // Populate income
      zakatTrans.filter(t => t.status === 'Berhasil').forEach(t => {
        const key = formatMonthYear(t.tanggal);
        if (monthsMap[key]) {
          monthsMap[key].zakat += t.nominal;
          monthsMap[key].masuk += t.nominal;
        }
      });
      infaqTrans.forEach(t => {
        const key = formatMonthYear(t.tanggal);
        if (monthsMap[key]) {
          monthsMap[key].infaq += t.nominal;
          monthsMap[key].masuk += t.nominal;
        }
      });
      shodaqohTrans.forEach(t => {
        const key = formatMonthYear(t.tanggal);
        if (monthsMap[key]) {
          monthsMap[key].shodaqoh += t.nominal;
          monthsMap[key].masuk += t.nominal;
        }
      });

      // Populate distributions
      penyaluran.forEach(p => {
        const key = formatMonthYear(p.tanggal);
        if (monthsMap[key]) {
          monthsMap[key].penyaluran += p.nominal;
        }
      });

      setMonthlyChartData(Object.values(monthsMap));

    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllStats();
  }, []);

  const handleManualSeed = async () => {
    setSeeding(true);
    try {
      const didSeed = await seedDemoDataIfEmpty();
      if (didSeed) {
        success("Berhasil memuat data simulasi!");
        fetchAllStats();
      } else {
        info("Database sudah memiliki data. Tidak perlu seeder.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
        <p className="text-sm font-medium text-slate-500 font-mono">Memuat statistik dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-slate-900 to-slate-850 rounded-3xl text-white shadow-xl border border-slate-800">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">Assalamu'alaikum, Pengurus</h1>
          <p className="text-sm text-slate-400 mt-1 max-w-xl">
            Selamat datang di Portal ZIS. Seluruh ringkasan penerimaan zakat, infaq, shodaqoh dan laporan penyaluran terupdate secara real-time.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleManualSeed}
            disabled={seeding}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-200 hover:text-white font-medium text-xs border border-slate-700 transition-all disabled:opacity-50"
          >
            {seeding ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <DatabaseZap className="w-4.5 h-4.5 text-emerald-400" />}
            <span>Muat Data Demo</span>
          </button>
        </div>
      </div>

      {/* CORE FINANCIAL STATISTICS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Total Dana Masuk */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-start justify-between"
        >
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Dana Masuk</span>
            <h3 className="text-2xl font-bold tracking-tight text-slate-900">{formatRupiah(stats.totalDanaMasuk)}</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3.5 h-3.5" /> Akumulatif Penerimaan
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <ArrowUpRight className="w-6 h-6" />
          </div>
        </motion.div>

        {/* Total Dana Keluar */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-start justify-between"
        >
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Dana Keluar</span>
            <h3 className="text-2xl font-bold tracking-tight text-slate-900">{formatRupiah(stats.totalDanaKeluar)}</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
              <TrendingDown className="w-3.5 h-3.5" /> Total Penyaluran Asnaf
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
            <ArrowDownRight className="w-6 h-6" />
          </div>
        </motion.div>

        {/* Saldo Akhir */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-start justify-between sm:col-span-2 lg:col-span-1"
        >
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Saldo Kas Masjid (ZIS)</span>
            <h3 className="text-2xl font-bold tracking-tight text-slate-900">{formatRupiah(stats.saldo)}</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
              <Wallet className="w-3.5 h-3.5" /> Dana Siap Disalurkan
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
            <Wallet className="w-6 h-6" />
          </div>
        </motion.div>
      </div>

      {/* DETAILED CATEGORY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-100 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Zakat Terkumpul</span>
          <p className="text-base font-bold text-slate-800">{formatRupiah(stats.totalZakat)}</p>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
            <DollarSign className="w-3.5 h-3.5" />
            <span>Zakat Fitrah & Maal</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-100 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Infaq Terkumpul</span>
          <p className="text-base font-bold text-slate-800">{formatRupiah(stats.totalInfaq)}</p>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
            <Heart className="w-3.5 h-3.5" />
            <span>Donasi Sukarela</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-100 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Shodaqoh Terkumpul</span>
          <p className="text-base font-bold text-slate-800">{formatRupiah(stats.totalShodaqoh)}</p>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
            <Gift className="w-3.5 h-3.5" />
            <span>Shodaqoh Umum</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-100 space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Muzakki & Mustahik</span>
          <p className="text-base font-bold text-slate-800">{stats.jumlahMuzakki} / {stats.jumlahMustahik}</p>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
            <Users className="w-3.5 h-3.5" />
            <span>Total Terdaftar</span>
          </div>
        </div>
      </div>

      {/* CHARTS GRID SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cash Flow Over Time Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Grafik Penerimaan Bulanan (ZIS)</h3>
            <p className="text-xs text-slate-400">Akumulasi infaq, shodaqoh, dan zakat berhasil yang terkumpul</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="nama" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  formatter={(value: any) => [formatRupiah(Number(value)), 'Total Masuk']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                />
                <Area type="monotone" dataKey="masuk" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Income vs Disbursement Bar Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Pemasukan vs Penyaluran Bulanan</h3>
            <p className="text-xs text-slate-400">Komparasi dana masuk dan penyaluran asnaf dhuafa</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="nama" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  formatter={(value: any, name: any) => [formatRupiah(Number(value)), name === 'masuk' ? 'Pemasukan' : 'Penyaluran']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)' }}
                />
                <Legend formatter={(value) => value === 'masuk' ? 'Pemasukan' : 'Penyaluran'} />
                <Bar dataKey="masuk" fill="#10b981" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar dataKey="penyaluran" fill="#f43f5e" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* RECENT RECORDS SECTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latest Incoming Transactions */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Transaksi Penerimaan Terbaru</h3>
              <p className="text-xs text-slate-400">Pemasukan Zakat, Infaq, dan Shodaqoh terakhir</p>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">Penerimaan</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold text-xs">
                  <th className="pb-3 font-medium">Tanggal</th>
                  <th className="pb-3 font-medium">Nama / Donatur</th>
                  <th className="pb-3 font-medium text-center">Jenis</th>
                  <th className="pb-3 font-medium text-right">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {recentMasuk.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400 text-xs">Belum ada transaksi pemasukan</td>
                  </tr>
                ) : (
                  recentMasuk.map((t, i) => (
                    <tr key={i} className="border-b border-slate-50 last:border-none text-slate-700 hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 text-xs text-slate-400 font-mono">{formatDateID(t.tanggal)}</td>
                      <td className="py-3 font-medium text-slate-800">{t.label || 'Hamba Allah'}</td>
                      <td className="py-3 text-center">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          t.tipe === 'Zakat' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                          t.tipe === 'Infaq' ? 'bg-sky-50 text-sky-700 border border-sky-100' :
                          'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}>
                          {t.tipe}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-800">{formatRupiah(t.nominal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Latest Distributions */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Penyaluran Dana Terbaru</h3>
              <p className="text-xs text-slate-400">Penyaluran ke mustahik dan dhuafa terakhir</p>
            </div>
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">Penyaluran</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold text-xs">
                  <th className="pb-3 font-medium">Tanggal</th>
                  <th className="pb-3 font-medium">Penerima Manfaat</th>
                  <th className="pb-3 font-medium text-center">Asnaf</th>
                  <th className="pb-3 font-medium text-right">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {recentKeluar.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400 text-xs">Belum ada transaksi penyaluran</td>
                  </tr>
                ) : (
                  recentKeluar.map((p, i) => (
                    <tr key={i} className="border-b border-slate-50 last:border-none text-slate-700 hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 text-xs text-slate-400 font-mono">{formatDateID(p.tanggal)}</td>
                      <td className="py-3 font-medium text-slate-800">{p.namaPenerima}</td>
                      <td className="py-3 text-center">
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                          {p.kategoriAsnaf}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold text-rose-600">{formatRupiah(p.nominal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

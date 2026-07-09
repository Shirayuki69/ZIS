import React, { useState, useEffect } from 'react';
import { 
  getMuzakkiList, 
  addZakatTransaction 
} from '../lib/db';
import { Muzakki } from '../types';
import { formatRupiah } from '../lib/utils';
import { 
  Calculator, 
  User, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  Coins, 
  Layers, 
  Briefcase, 
  Wheat,
  ArrowRight,
  Plus,
  Bookmark,
  Info,
  X
} from 'lucide-react';
import { useAppToast } from '../context/ToastContext';

type ZakatType = 'fitrah' | 'emas_perak' | 'maal' | 'profesi';

export const LaporanPagePlaceholder: React.FC = () => {
  return null;
};

export const KalkulatorPage: React.FC = () => {
  const { success, error } = useAppToast();
  const [activeTab, setActiveTab] = useState<ZakatType>('fitrah');
  const [muzakkiList, setMuzakkiList] = useState<Muzakki[]>([]);
  const [showSaveModal, setShowSaveModal] = useState(false);

  // Global Price Settings
  const [hargaBeras, setHargaBeras] = useState<number>(15000); // Rp/kg
  const [hargaEmas, setHargaEmas] = useState<number>(1350000); // Rp/gr
  const [hargaPerak, setHargaPerak] = useState<number>(15000); // Rp/gr

  // 1. Zakat Fitrah State
  const [fitrahJiwa, setFitrahJiwa] = useState<number>(1);
  const [fitrahTipe, setFitrahTipe] = useState<'beras' | 'uang'>('uang');

  // 2. Zakat Emas & Perak State
  const [emasBerat, setEmasBerat] = useState<string>('');
  const [perakBerat, setPerakBerat] = useState<string>('');

  // 3. Zakat Maal State
  const [maalTabungan, setMaalTabungan] = useState<string>('');
  const [maalInvestasi, setMaalInvestasi] = useState<string>('');
  const [maalPiutang, setMaalPiutang] = useState<string>('');
  const [maalHutang, setMaalHutang] = useState<string>('');

  // 4. Zakat Profesi State
  const [profesiGaji, setProfesiGaji] = useState<string>('');
  const [profesiSampingan, setProfesiSampingan] = useState<string>('');
  const [profesiHutang, setProfesiHutang] = useState<string>('');
  const [profesiPeriode, setProfesiPeriode] = useState<'bulan' | 'tahun'>('bulan');

  // Save Transaction Form State
  const [selectedMuzakki, setSelectedMuzakki] = useState<string>('');
  const [saveZakatType, setSaveZakatType] = useState<'Zakat Fitrah' | 'Zakat Maal' | 'Zakat Profesi' | 'Lainnya'>('Zakat Fitrah');
  const [saveNominal, setSaveNominal] = useState<number>(0);
  const [saveMetode, setSaveMetode] = useState<'Tunai' | 'Transfer Bank' | 'E-Wallet' | 'Lainnya'>('Tunai');
  const [saveKeterangan, setSaveKeterangan] = useState<string>('');

  useEffect(() => {
    const fetchMuzakki = async () => {
      try {
        const list = await getMuzakkiList();
        setMuzakkiList(list);
      } catch (err) {
        console.error('Gagal mengambil daftar muzakki', err);
      }
    };
    fetchMuzakki();
  }, []);

  // --- CALCULATIONS ---

  // 1. Fitrah Calculation
  // Standard Fitrah: 2.5 kg rice per person or money equivalent
  const hitungFitrah = () => {
    const berasKg = fitrahJiwa * 2.5;
    const nilaiUang = fitrahJiwa * 2.5 * hargaBeras;
    return {
      berasKg,
      nilaiUang,
      wajib: fitrahJiwa > 0,
      totalBayar: fitrahTipe === 'beras' ? `${berasKg} kg Beras` : formatRupiah(nilaiUang),
      nominalAngka: fitrahTipe === 'beras' ? nilaiUang : nilaiUang
    };
  };

  // 2. Emas & Perak Calculation
  // Nisab Emas: 85 gr. Nisab Perak: 595 gr. Rate: 2.5%
  const hitungEmasPerak = () => {
    const g = Number(emasBerat) || 0;
    const s = Number(perakBerat) || 0;

    const nisabEmasGrams = 85;
    const nisabPerakGrams = 595;

    const nisabEmasRupiah = nisabEmasGrams * hargaEmas;
    const nisabPerakRupiah = nisabPerakGrams * hargaPerak;

    const nilaiEmas = g * hargaEmas;
    const nilaiPerak = s * hargaPerak;

    const wajibZakatEmas = g >= nisabEmasGrams;
    const wajibZakatPerak = s >= nisabPerakGrams;

    const zakatEmas = wajibZakatEmas ? nilaiEmas * 0.025 : 0;
    const zakatPerak = wajibZakatPerak ? nilaiPerak * 0.025 : 0;

    return {
      nilaiEmas,
      nilaiPerak,
      nisabEmasRupiah,
      nisabPerakRupiah,
      wajibEmas: wajibZakatEmas,
      wajibPerak: wajibZakatPerak,
      zakatEmas,
      zakatPerak,
      totalZakat: zakatEmas + zakatPerak
    };
  };

  // 3. Zakat Maal (Savings / Wealth)
  // Nisab Maal: Equivalent to 85 grams of gold. Rate: 2.5%. Haul: 1 Year.
  const hitungMaal = () => {
    const tabungan = Number(maalTabungan) || 0;
    const investasi = Number(maalInvestasi) || 0;
    const piutang = Number(maalPiutang) || 0;
    const hutang = Number(maalHutang) || 0;

    const totalHarta = tabungan + investasi + piutang - hutang;
    const nisabRupiah = 85 * hargaEmas;
    const wajib = totalHarta >= nisabRupiah;
    const zakat = wajib ? totalHarta * 0.025 : 0;

    return {
      totalHarta,
      nisabRupiah,
      wajib,
      zakat
    };
  };

  // 4. Zakat Profesi
  // Fatwa MUI: Nisab equivalent to 85g gold annually. Monthly Nisab = Annual Nisab / 12. Rate: 2.5%
  const hitungProfesi = () => {
    const gaji = Number(profesiGaji) || 0;
    const sampingan = Number(profesiSampingan) || 0;
    const hutang = Number(profesiHutang) || 0;

    const totalPendapatan = gaji + sampingan - hutang;
    const nisabTahunanEmas = 85;
    const nisabTahunanRupiah = nisabTahunanEmas * hargaEmas;
    
    // Monthly Nisab
    const nisabBulananRupiah = nisabTahunanRupiah / 12;

    const nisabDipakai = profesiPeriode === 'bulan' ? nisabBulananRupiah : nisabTahunanRupiah;
    const wajib = totalPendapatan >= nisabDipakai;
    const zakat = wajib ? totalPendapatan * 0.025 : 0;

    return {
      totalPendapatan,
      nisabDipakai,
      wajib,
      zakat
    };
  };

  // Prepare saving modal based on current tab's calculations
  const prepareSave = () => {
    if (activeTab === 'fitrah') {
      const res = hitungFitrah();
      setSaveZakatType('Zakat Fitrah');
      setSaveNominal(res.nilaiUang); // Always save money value for simplified bookkeeping
      setSaveKeterangan(`Zakat Fitrah untuk ${fitrahJiwa} Jiwa (@Rp ${formatRupiah(hargaBeras * 2.5)})`);
    } else if (activeTab === 'emas_perak') {
      const res = hitungEmasPerak();
      setSaveZakatType('Zakat Maal');
      setSaveNominal(res.totalZakat);
      setSaveKeterangan(`Zakat Emas (${emasBerat || '0'}g) & Perak (${perakBerat || '0'}g)`);
    } else if (activeTab === 'maal') {
      const res = hitungMaal();
      setSaveZakatType('Zakat Maal');
      setSaveNominal(res.zakat);
      setSaveKeterangan(`Zakat Maal (Tabungan/Investasi)`);
    } else if (activeTab === 'profesi') {
      const res = hitungProfesi();
      setSaveZakatType('Zakat Profesi');
      setSaveNominal(res.zakat);
      setSaveKeterangan(`Zakat Profesi (${profesiPeriode === 'bulan' ? 'Bulanan' : 'Tahunan'})`);
    }
    setShowSaveModal(true);
  };

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMuzakki) {
      error("Silakan masukkan atau pilih nama pembayar zakat (Muzakki)!");
      return;
    }
    if (saveNominal <= 0) {
      error("Nominal zakat harus lebih dari Rp 0!");
      return;
    }

    try {
      await addZakatTransaction({
        tanggal: new Date().toISOString().slice(0, 10),
        namaMuzakki: selectedMuzakki.trim(),
        jenisZakat: saveZakatType,
        nominal: saveNominal,
        metodePembayaran: saveMetode,
        status: 'Berhasil',
        keterangan: saveKeterangan
      });
      success("Hasil kalkulator Zakat berhasil disimpan ke daftar Transaksi!");
      setShowSaveModal(false);
      setSelectedMuzakki('');
      setSaveKeterangan('');
    } catch (err: any) {
      error("Gagal menyimpan transaksi: " + err.message);
    }
  };

  // Helper render badges
  const renderObligationStatus = (wajib: boolean, msgWajib: string, msgTidakWajib: string) => {
    if (wajib) {
      return (
        <div className="flex items-start gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-800">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm">Wajib Membayar Zakat</h4>
            <p className="text-xs mt-0.5 text-emerald-700 leading-relaxed">{msgWajib}</p>
          </div>
        </div>
      );
    } else {
      return (
        <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-2xl border border-amber-100 text-amber-800">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm">Belum Wajib Membayar Zakat</h4>
            <p className="text-xs mt-0.5 text-amber-700 leading-relaxed">{msgTidakWajib}</p>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* BANNER HEADER */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Kalkulator Zakat Syariah</h1>
          <p className="text-xs text-slate-500">Hitung kewajiban zakat Anda secara akurat sesuai hisab dan ketentuan fiqih Islam</p>
        </div>
        <div className="flex items-center gap-2 p-2 bg-emerald-50/50 rounded-xl border border-emerald-100/50 text-xs text-emerald-800 font-semibold">
          <Wheat className="w-4 h-4 text-emerald-600 animate-pulse" />
          <span>Baitul Maal - Panduan Nisab Terkini</span>
        </div>
      </div>

      {/* GLOBAL CONFIGURATION / PRICE RATES */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-slate-500" />
          <span>Pengaturan Harga Komoditas Acuan Saat Ini</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">Harga Beras Pasar (per Kg) *</label>
            <div className="flex items-center mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
              <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
              <input 
                type="number" 
                value={hargaBeras} 
                onChange={(e) => setHargaBeras(Math.max(0, Number(e.target.value) || 0))}
                className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Acuan Zakat Fitrah (biasanya beras medium/premium)</span>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">Harga Emas Murni (per Gram) *</label>
            <div className="flex items-center mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
              <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
              <input 
                type="number" 
                value={hargaEmas} 
                onChange={(e) => setHargaEmas(Math.max(0, Number(e.target.value) || 0))}
                className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Acuan Nisab Emas, Maal, & Profesi (85 gram Emas)</span>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase">Harga Perak (per Gram) *</label>
            <div className="flex items-center mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
              <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
              <input 
                type="number" 
                value={hargaPerak} 
                onChange={(e) => setHargaPerak(Math.max(0, Number(e.target.value) || 0))}
                className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Acuan Nisab Perak (595 gram Perak)</span>
          </div>
        </div>
      </div>

      {/* CALCULATOR TABS & BODY BENTO GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* TAB BUTTONS LIST */}
        <div className="space-y-2 lg:col-span-1">
          <button
            onClick={() => setActiveTab('fitrah')}
            className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 transition-all ${
              activeTab === 'fitrah' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-100' 
                : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Wheat className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">Zakat Fitrah</p>
              <p className={`text-[10px] truncate ${activeTab === 'fitrah' ? 'text-emerald-100' : 'text-slate-400'}`}>Makanan Pokok / Jiwa</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('emas_perak')}
            className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 transition-all ${
              activeTab === 'emas_perak' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-100' 
                : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Coins className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">Zakat Emas & Perak</p>
              <p className={`text-[10px] truncate ${activeTab === 'emas_perak' ? 'text-emerald-100' : 'text-slate-400'}`}>Logam Mulia Simpanan</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('maal')}
            className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 transition-all ${
              activeTab === 'maal' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-100' 
                : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Layers className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">Zakat Maal (Harta)</p>
              <p className={`text-[10px] truncate ${activeTab === 'maal' ? 'text-emerald-100' : 'text-slate-400'}`}>Tabungan & Investasi</p>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('profesi')}
            className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 transition-all ${
              activeTab === 'profesi' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-100' 
                : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate">Zakat Profesi</p>
              <p className={`text-[10px] truncate ${activeTab === 'profesi' ? 'text-emerald-100' : 'text-slate-400'}`}>Pendapatan & Gaji Bulanan</p>
            </div>
          </button>
        </div>

        {/* TAB CORE CONTENT PANEL */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            
            {/* TAB CONTENT: 1. ZAKAT FITRAH */}
            {activeTab === 'fitrah' && (
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-2 pb-4 border-b border-slate-50">
                  <Wheat className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900">Kalkulator Zakat Fitrah</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Jumlah Jiwa (Anggota Keluarga) *</label>
                      <input 
                        type="number" 
                        min="1"
                        value={fitrahJiwa}
                        onChange={(e) => setFitrahJiwa(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-semibold"
                        placeholder="Contoh: 4"
                      />
                      <p className="text-[10px] text-slate-400">Termasuk diri Anda sendiri dan seluruh tanggungan keluarga.</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Bentuk Pembayaran Zakat</label>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => setFitrahTipe('uang')}
                          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                            fitrahTipe === 'uang' 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Uang Tunai (Rupiah)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFitrahTipe('beras')}
                          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                            fitrahTipe === 'beras' 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Makanan Pokok (Beras)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Calculations Display */}
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Ringkasan Kewajiban</span>
                      
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Kadar per Jiwa:</span>
                        <span className="font-bold text-slate-800">2.5 Kg Beras / Rp {formatRupiah(2.5 * hargaBeras)}</span>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500">Jumlah Tanggungan:</span>
                        <span className="font-bold text-slate-800">{fitrahJiwa} Jiwa</span>
                      </div>

                      <div className="border-t border-slate-200 pt-3 flex justify-between items-end">
                        <span className="text-xs font-bold text-slate-600 uppercase">Total Zakat Fitrah:</span>
                        <span className="text-xl font-black text-emerald-600 leading-none">
                          {hitungFitrah().totalBayar}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={prepareSave}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-100 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Sebagai Transaksi</span>
                    </button>
                  </div>
                </div>

                {/* Islamic Rulings Section */}
                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 text-xs space-y-2.5 text-slate-600 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <HelpCircle className="w-4.5 h-4.5 text-emerald-600" />
                    <span>Ketentuan Fiqih Zakat Fitrah</span>
                  </div>
                  <p>
                    Zakat Fitrah adalah zakat jiwa yang wajib dibayarkan oleh setiap muslim sebelum shalat Idul Fitri. Kadar zakat fitrah adalah 1 Sha’ makanan pokok (kurma, gandum, beras). Di Indonesia, Badan Amil Zakat Nasional (BAZNAS) menetapkan 1 Sha' setara dengan <strong>2.5 Kilogram (atau 3.5 Liter)</strong> beras per jiwa.
                  </p>
                  <p className="italic font-mono text-[10px] text-slate-500">
                    "Rasulullah SAW mewajibkan zakat fitrah satu sha’ kurma atau satu sha’ gandum atas umat muslim; baik hamba sahaya maupun merdeka, laki-laki maupun perempuan, kecil maupun besar. Beliau memerintahkannya agar ditunaikan sebelum orang-orang keluar untuk shalat." (HR. Bukhari & Muslim)
                  </p>
                </div>
              </div>
            )}

            {/* TAB CONTENT: 2. ZAKAT EMAS & PERAK */}
            {activeTab === 'emas_perak' && (
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-2 pb-4 border-b border-slate-50">
                  <Coins className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900">Kalkulator Zakat Emas & Perak</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Berat Logam Emas (Gram)</label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <input 
                          type="number" 
                          placeholder="Contoh: 90"
                          value={emasBerat}
                          onChange={(e) => setEmasBerat(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                        <span className="text-xs font-bold text-slate-400 ml-1.5">Gram</span>
                      </div>
                      <p className="text-[10px] text-slate-400">Total emas batangan/perhiasan investasi yang disimpan selama setahun (Haul).</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Berat Logam Perak (Gram)</label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <input 
                          type="number" 
                          placeholder="Contoh: 600"
                          value={perakBerat}
                          onChange={(e) => setPerakBerat(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                        <span className="text-xs font-bold text-slate-400 ml-1.5">Gram</span>
                      </div>
                      <p className="text-[10px] text-slate-400">Total logam perak murni yang dimiliki.</p>
                    </div>
                  </div>

                  {/* Calculations Display */}
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3.5">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Status & Nisab</span>
                      
                      {/* Emas Badge */}
                      <div className="pb-3 border-b border-slate-200 space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-semibold">Nisab Emas (85g):</span>
                          <span className="font-bold text-slate-800">Rp {formatRupiah(85 * hargaEmas)}</span>
                        </div>
                        {renderObligationStatus(
                          hitungEmasPerak().wajibEmas, 
                          `Emas Anda (${emasBerat || '0'} gr) mencapai nisab 85 gr. Wajib mengeluarkan zakat 2.5% = ${formatRupiah(hitungEmasPerak().zakatEmas)}`,
                          `Emas Anda (${emasBerat || '0'} gr) di bawah nisab 85 gr.`
                        )}
                      </div>

                      {/* Perak Badge */}
                      <div className="pb-3 border-b border-slate-200 space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-semibold">Nisab Perak (595g):</span>
                          <span className="font-bold text-slate-800">Rp {formatRupiah(595 * hargaPerak)}</span>
                        </div>
                        {renderObligationStatus(
                          hitungEmasPerak().wajibPerak, 
                          `Perak Anda (${perakBerat || '0'} gr) mencapai nisab 595 gr. Wajib mengeluarkan zakat 2.5% = ${formatRupiah(hitungEmasPerak().zakatPerak)}`,
                          `Perak Anda (${perakBerat || '0'} gr) di bawah nisab 595 gr.`
                        )}
                      </div>

                      <div className="flex justify-between items-end">
                        <span className="text-xs font-bold text-slate-600 uppercase">Total Zakat Logam:</span>
                        <span className="text-xl font-black text-emerald-600 leading-none">
                          {formatRupiah(hitungEmasPerak().totalZakat)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={prepareSave}
                      disabled={hitungEmasPerak().totalZakat <= 0}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-100 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Sebagai Transaksi</span>
                    </button>
                  </div>
                </div>

                {/* Islamic Rulings Section */}
                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 text-xs space-y-2.5 text-slate-600 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <HelpCircle className="w-4.5 h-4.5 text-emerald-600" />
                    <span>Ketentuan Fiqih Zakat Emas & Perak</span>
                  </div>
                  <p>
                    Emas dan perak wajib dizakati apabila telah mencapai nisab dan haul (disimpan selama 1 tahun hijriyah/qomariyah). 
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-500">
                    <li>Nisab emas adalah <strong>85 gram</strong> emas murni (24 karat), dengan kadar zakat sebesar <strong>2.5%</strong>.</li>
                    <li>Nisab perak adalah <strong>595 gram</strong> perak murni, dengan kadar zakat sebesar <strong>2.5%</strong>.</li>
                  </ul>
                  <p className="italic font-mono text-[10px] text-slate-500">
                    "Dan orang-orang yang menyimpan emas dan perak dan tidak menafkahkannya pada jalan Allah, maka beritahukanlah kepada mereka, (bahwa mereka akan mendapat) siksa yang pedih." (QS. At-Tawbah: 34)
                  </p>
                </div>
              </div>
            )}

            {/* TAB CONTENT: 3. ZAKAT MAAL (WEALTH) */}
            {activeTab === 'maal' && (
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-2 pb-4 border-b border-slate-50">
                  <Layers className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900">Kalkulator Zakat Maal (Harta / Tabungan)</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Uang Tunai / Tabungan / Deposito (Rp)</label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 100000000"
                          value={maalTabungan}
                          onChange={(e) => setMaalTabungan(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Total uang tunai, saldo rekening bank, atau deposito berjangka.</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Investasi (Saham / Reksa Dana / Logam Mulia) (Rp)</label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 50000000"
                          value={maalInvestasi}
                          onChange={(e) => setMaalInvestasi(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Nilai pasar instrumen investasi, properti non-tempat tinggal yang disewakan.</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Piutang yang Lancar (Rp)</label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 10000000"
                          value={maalPiutang}
                          onChange={(e) => setMaalPiutang(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Uang Anda yang dipinjam orang lain dan diyakini akan dikembalikan.</p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Hutang Jatuh Tempo (Rp) *</label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 5000000"
                          value={maalHutang}
                          onChange={(e) => setMaalHutang(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold text-rose-600"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Hutang pribadi atau angsuran bisnis yang wajib jatuh tempo dalam kurun haul.</p>
                    </div>
                  </div>

                  {/* Calculations Display */}
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3.5">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Ringkasan Hisab Maal</span>
                      
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-semibold">Total Harta Bersih:</span>
                        <span className="font-bold text-slate-800">{formatRupiah(hitungMaal().totalHarta)}</span>
                      </div>

                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-semibold">Nisab Emas 85g:</span>
                        <span className="font-bold text-slate-800">{formatRupiah(hitungMaal().nisabRupiah)}</span>
                      </div>

                      {renderObligationStatus(
                        hitungMaal().wajib,
                        `Harta bersih Anda (${formatRupiah(hitungMaal().totalHarta)}) berada di atas nisab Rp ${formatRupiah(hitungMaal().nisabRupiah)}. Anda wajib menyetor zakat maal sebesar 2.5%.`,
                        `Harta bersih Anda (${formatRupiah(hitungMaal().totalHarta)}) belum mencapai batas minimal nisab Rp ${formatRupiah(hitungMaal().nisabRupiah)}.`
                      )}

                      <div className="border-t border-slate-200 pt-3 flex justify-between items-end">
                        <span className="text-xs font-bold text-slate-600 uppercase">Total Zakat Maal:</span>
                        <span className="text-xl font-black text-emerald-600 leading-none">
                          {formatRupiah(hitungMaal().zakat)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={prepareSave}
                      disabled={hitungMaal().zakat <= 0}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-100 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Sebagai Transaksi</span>
                    </button>
                  </div>
                </div>

                {/* Islamic Rulings Section */}
                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 text-xs space-y-2.5 text-slate-600 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <HelpCircle className="w-4.5 h-4.5 text-emerald-600" />
                    <span>Ketentuan Fiqih Zakat Maal (Kekayaan)</span>
                  </div>
                  <p>
                    Zakat Maal (Zakat Harta Simpanan) meliputi harta tunai, saldo rekening, investasi saham, surat berharga, emas simpanan, logam mulia, piutang lancar dikurangi dengan hutang jangka pendek yang jatuh tempo saat haul (1 tahun hijriah).
                  </p>
                  <p>
                    Nisab zakat maal adalah senilai dengan harga <strong>85 gram emas murni</strong>. Apabila harta bersih Anda mencapai nisab dan bertahan selama 1 tahun, maka zakat yang dikeluarkan adalah sebesar <strong>2.5%</strong>.
                  </p>
                  <p className="italic font-mono text-[10px] text-slate-500">
                    "Ambillah zakat dari sebagian harta mereka, dengan zakat itu kamu membersihkan dan mensucikan mereka..." (QS. At-Tawbah: 103)
                  </p>
                </div>
              </div>
            )}

            {/* TAB CONTENT: 4. ZAKAT PROFESI */}
            {activeTab === 'profesi' && (
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-2 pb-4 border-b border-slate-50">
                  <Briefcase className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900">Kalkulator Zakat Profesi (Pendapatan)</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Periode Perhitungan</label>
                      <div className="grid grid-cols-2 gap-2 mt-1">
                        <button
                          type="button"
                          onClick={() => setProfesiPeriode('bulan')}
                          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                            profesiPeriode === 'bulan' 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Per Bulan
                        </button>
                        <button
                          type="button"
                          onClick={() => setProfesiPeriode('tahun')}
                          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                            profesiPeriode === 'tahun' 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          Per Tahun
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                        {profesiPeriode === 'bulan' ? 'Gaji / Pendapatan Tetap Bulanan (Rp)' : 'Gaji / Pendapatan Tetap Tahunan (Rp)'}
                      </label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 10000000"
                          value={profesiGaji}
                          onChange={(e) => setProfesiGaji(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                        {profesiPeriode === 'bulan' ? 'Pendapatan Tambahan / Bonus Bulanan (Rp)' : 'Pendapatan Tambahan / Bonus Tahunan (Rp)'}
                      </label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 2000000"
                          value={profesiSampingan}
                          onChange={(e) => setProfesiSampingan(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                        {profesiPeriode === 'bulan' ? 'Cicilan / Hutang Primer Jatuh Tempo Bulanan (Rp)' : 'Cicilan / Hutang Primer Jatuh Tempo Tahunan (Rp)'}
                      </label>
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:border-emerald-500 focus-within:bg-white transition-all">
                        <span className="text-xs font-bold text-slate-400 mr-1.5">Rp</span>
                        <input 
                          type="number" 
                          placeholder="Contoh: 1500000"
                          value={profesiHutang}
                          onChange={(e) => setProfesiHutang(e.target.value)}
                          className="bg-transparent text-xs py-2.5 focus:outline-none w-full font-semibold text-rose-600"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Pengurang pendapatan untuk kewajiban primer mendesak.</p>
                    </div>
                  </div>

                  {/* Calculations Display */}
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-3.5">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Ringkasan Kewajiban Profesi</span>
                      
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-semibold">Total Pendapatan Bersih:</span>
                        <span className="font-bold text-slate-800">{formatRupiah(hitungProfesi().totalPendapatan)}</span>
                      </div>

                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-semibold">Batas Nisab ({profesiPeriode === 'bulan' ? 'Bulan' : 'Tahun'}):</span>
                        <span className="font-bold text-slate-800">{formatRupiah(hitungProfesi().nisabDipakai)}</span>
                      </div>

                      {renderObligationStatus(
                        hitungProfesi().wajib,
                        `Pendapatan Anda (${formatRupiah(hitungProfesi().totalPendapatan)}) berada di atas standar nisab Rp ${formatRupiah(hitungProfesi().nisabDipakai)}. Wajib menyetor zakat profesi sebesar 2.5%.`,
                        `Pendapatan Anda (${formatRupiah(hitungProfesi().totalPendapatan)}) berada di bawah standar nisab Rp ${formatRupiah(hitungProfesi().nisabDipakai)}.`
                      )}

                      <div className="border-t border-slate-200 pt-3 flex justify-between items-end">
                        <span className="text-xs font-bold text-slate-600 uppercase">Zakat due ({profesiPeriode}):</span>
                        <span className="text-xl font-black text-emerald-600 leading-none">
                          {formatRupiah(hitungProfesi().zakat)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={prepareSave}
                      disabled={hitungProfesi().zakat <= 0}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-100 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Sebagai Transaksi</span>
                    </button>
                  </div>
                </div>

                {/* Islamic Rulings Section */}
                <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 text-xs space-y-2.5 text-slate-600 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    <HelpCircle className="w-4.5 h-4.5 text-emerald-600" />
                    <span>Ketentuan Fiqih Zakat Profesi (Fatwa MUI)</span>
                  </div>
                  <p>
                    Zakat Profesi atau zakat pendapatan adalah zakat yang dikeluarkan dari hasil profesi (seperti gaji PNS, karyawan swasta, dokter, arsitek, software engineer, konsultan, dll). Berdasarkan Fatwa MUI No. 3 Tahun 2003, zakat ini dapat dikeluarkan bulanan demi meringankan beban muzakki.
                  </p>
                  <p>
                    Nisab zakat profesi mengacu pada nisab zakat tanaman/biji-bijian sebesar 522 Kg beras, atau mengacu pada emas senilai <strong>85 gram emas per tahun (atau sekitar 7,08 gram emas per bulan)</strong>. Kadar zakat profesi adalah sebesar <strong>2.5%</strong>.
                  </p>
                  <p className="italic font-mono text-[10px] text-slate-500">
                    "Wahai orang-orang yang beriman! Nafkahkanlah sebagian dari hasil usahamu yang baik-baik..." (QS. Al-Baqarah: 267)
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* SAVE TO TRANSACTION MODAL */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            onClick={() => setShowSaveModal(false)} 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-950 flex items-center gap-1.5">
                <Bookmark className="w-5 h-5 text-emerald-600" />
                <span>Simpan Transaksi Pembayaran</span>
              </h3>
              <button 
                onClick={() => setShowSaveModal(false)}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} className="space-y-4 mt-4">
              
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 text-xs">
                <span className="font-bold">Info Kalkulasi:</span>
                <p className="mt-1">Kategori: <strong>{saveZakatType}</strong></p>
                <p>Nominal Terhitung: <strong className="text-sm font-black text-emerald-700">{formatRupiah(saveNominal)}</strong></p>
              </div>

              {/* Muzakki Name (select or input) */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Nama Muzakki (Wajib) *</label>
                <input
                  type="text"
                  placeholder="Masukkan nama muzakki..."
                  value={selectedMuzakki}
                  onChange={(e) => setSelectedMuzakki(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-semibold"
                  list="muzakki-options"
                />
                <datalist id="muzakki-options">
                  {muzakkiList.map(m => (
                    <option key={m.id} value={m.nama} />
                  ))}
                </datalist>
                <p className="text-[10px] text-slate-400">Pilih dari daftar muzakki terdaftar atau ketik nama baru.</p>
              </div>

              {/* Metode Pembayaran */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Metode Pembayaran</label>
                <select
                  value={saveMetode}
                  onChange={(e) => setSaveMetode(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-semibold text-slate-700"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="E-Wallet">E-Wallet</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Keterangan / Memo */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Keterangan / Memo</label>
                <textarea
                  value={saveKeterangan}
                  onChange={(e) => setSaveKeterangan(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 focus:bg-white transition-all text-slate-600"
                  rows={2}
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-sm transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-100 transition-colors"
                >
                  Konfirmasi Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

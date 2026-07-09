export interface Muzakki {
  id: string;
  nama: string;
  nik?: string;
  alamat: string;
  nomorHp: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  jenisZakat: 'Zakat Fitrah' | 'Zakat Maal' | 'Zakat Profesi' | 'Lainnya';
  catatan?: string;
  createdAt: string;
}

export interface Mustahik {
  id: string;
  nama: string;
  kategoriAsnaf: 'Fakir' | 'Miskin' | 'Amil' | 'Muallaf' | 'Riqab' | 'Gharimin' | 'Fisabilillah' | 'Ibnu Sabil';
  alamat: string;
  nomorHp: string;
  status: 'Aktif' | 'Tidak Aktif';
  catatan?: string;
  createdAt: string;
}

export interface ZakatTransaction {
  id: string; // Document ID
  nomorTransaksi: string; // e.g., TX-ZKT-20260708-001
  tanggal: string; // YYYY-MM-DD
  namaMuzakki: string;
  jenisZakat: 'Zakat Fitrah' | 'Zakat Maal' | 'Zakat Profesi' | 'Lainnya';
  nominal: number;
  metodePembayaran: 'Tunai' | 'Transfer Bank' | 'E-Wallet' | 'Lainnya';
  status: 'Berhasil' | 'Pending' | 'Dibatalkan';
  keterangan?: string;
  createdAt: string;
}

export interface InfaqTransaction {
  id: string;
  nomorTransaksi: string; // e.g., TX-IFQ-20260708-001
  tanggal: string;
  namaDonatur: string;
  nominal: number;
  metodePembayaran: 'Tunai' | 'Transfer Bank' | 'E-Wallet' | 'Lainnya';
  keterangan?: string;
  createdAt: string;
}

export interface ShodaqohTransaction {
  id: string;
  nomorTransaksi: string; // e.g., TX-SDQ-20260708-001
  tanggal: string;
  namaDonatur: string;
  nominal: number;
  metodePembayaran: 'Tunai' | 'Transfer Bank' | 'E-Wallet' | 'Lainnya';
  keterangan?: string;
  createdAt: string;
}

export interface Penyaluran {
  id: string;
  tanggal: string; // YYYY-MM-DD
  namaPenerima: string;
  kategoriAsnaf: 'Fakir' | 'Miskin' | 'Amil' | 'Muallaf' | 'Riqab' | 'Gharimin' | 'Fisabilillah' | 'Ibnu Sabil' | 'Lainnya';
  sumberDana: 'Zakat' | 'Infaq' | 'Shodaqoh';
  nominal: number;
  keterangan?: string;
  createdAt: string;
}

export interface DashboardStats {
  totalDanaMasuk: number;
  totalDanaKeluar: number;
  saldo: number;
  totalZakat: number;
  totalInfaq: number;
  totalShodaqoh: number;
  jumlahMuzakki: number;
  jumlahMustahik: number;
}

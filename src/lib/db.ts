import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Muzakki, Mustahik, ZakatTransaction, InfaqTransaction, ShodaqohTransaction, Penyaluran } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// General sequence or random helper to generate transaction numbers
function padZero(num: number, size: number): string {
  let s = num + "";
  while (s.length < size) s = "0" + s;
  return s;
}

export async function generateTransactionNumber(prefix: string): Promise<string> {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let colName = '';
  if (prefix === 'TX-ZKT') colName = 'zakat';
  else if (prefix === 'TX-IFQ') colName = 'infaq';
  else if (prefix === 'TX-SDQ') colName = 'shodaqoh';
  
  let count = 1;
  try {
    const q = query(collection(db, colName));
    const snap = await getDocs(q);
    const todayTrans = snap.docs.filter(doc => {
      const data = doc.data();
      return data.nomorTransaksi && data.nomorTransaksi.includes(dateStr);
    });
    count = todayTrans.length + 1;
  } catch (e) {
    count = Math.floor(Math.random() * 900) + 100;
  }
  
  return `${prefix}-${dateStr}-${padZero(count, 3)}`;
}

// === MUZAKKI CRUD ===
export async function getMuzakkiList(): Promise<Muzakki[]> {
  const path = 'muzakki';
  try {
    const colRef = collection(db, path);
    const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc')));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Muzakki));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addMuzakki(data: Omit<Muzakki, 'id' | 'createdAt'>): Promise<string> {
  const path = 'muzakki';
  try {
    const colRef = collection(db, path);
    const docRef = await addDoc(colRef, {
      ...data,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateMuzakki(id: string, data: Partial<Omit<Muzakki, 'id'>>): Promise<void> {
  const path = `muzakki/${id}`;
  try {
    const docRef = doc(db, 'muzakki', id);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMuzakki(id: string): Promise<void> {
  const path = `muzakki/${id}`;
  try {
    const docRef = doc(db, 'muzakki', id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === MUSTAHIK CRUD ===
export async function getMustahikList(): Promise<Mustahik[]> {
  const path = 'mustahik';
  try {
    const colRef = collection(db, path);
    const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc')));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mustahik));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addMustahik(data: Omit<Mustahik, 'id' | 'createdAt'>): Promise<string> {
  const path = 'mustahik';
  try {
    const colRef = collection(db, path);
    const docRef = await addDoc(colRef, {
      ...data,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateMustahik(id: string, data: Partial<Omit<Mustahik, 'id'>>): Promise<void> {
  const path = `mustahik/${id}`;
  try {
    const docRef = doc(db, 'mustahik', id);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMustahik(id: string): Promise<void> {
  const path = `mustahik/${id}`;
  try {
    const docRef = doc(db, 'mustahik', id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === ZAKAT TRANSACTIONS CRUD ===
export async function getZakatTransactions(): Promise<ZakatTransaction[]> {
  const path = 'zakat';
  try {
    const colRef = collection(db, path);
    const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc')));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ZakatTransaction));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addZakatTransaction(data: Omit<ZakatTransaction, 'id' | 'nomorTransaksi' | 'createdAt'>): Promise<string> {
  const path = 'zakat';
  try {
    const colRef = collection(db, path);
    const nomorTransaksi = await generateTransactionNumber('TX-ZKT');
    const docRef = await addDoc(colRef, {
      ...data,
      nomorTransaksi,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateZakatTransaction(id: string, data: Partial<Omit<ZakatTransaction, 'id'>>): Promise<void> {
  const path = `zakat/${id}`;
  try {
    const docRef = doc(db, 'zakat', id);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteZakatTransaction(id: string): Promise<void> {
  const path = `zakat/${id}`;
  try {
    const docRef = doc(db, 'zakat', id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === INFAQ TRANSACTIONS CRUD ===
export async function getInfaqTransactions(): Promise<InfaqTransaction[]> {
  const path = 'infaq';
  try {
    const colRef = collection(db, path);
    const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc')));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as InfaqTransaction));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addInfaqTransaction(data: Omit<InfaqTransaction, 'id' | 'nomorTransaksi' | 'createdAt'>): Promise<string> {
  const path = 'infaq';
  try {
    const colRef = collection(db, path);
    const nomorTransaksi = await generateTransactionNumber('TX-IFQ');
    const docRef = await addDoc(colRef, {
      ...data,
      nomorTransaksi,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateInfaqTransaction(id: string, data: Partial<Omit<InfaqTransaction, 'id'>>): Promise<void> {
  const path = `infaq/${id}`;
  try {
    const docRef = doc(db, 'infaq', id);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInfaqTransaction(id: string): Promise<void> {
  const path = `infaq/${id}`;
  try {
    const docRef = doc(db, 'infaq', id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === SHODAQOH TRANSACTIONS CRUD ===
export async function getShodaqohTransactions(): Promise<ShodaqohTransaction[]> {
  const path = 'shodaqoh';
  try {
    const colRef = collection(db, path);
    const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc')));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShodaqohTransaction));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addShodaqohTransaction(data: Omit<ShodaqohTransaction, 'id' | 'nomorTransaksi' | 'createdAt'>): Promise<string> {
  const path = 'shodaqoh';
  try {
    const colRef = collection(db, path);
    const nomorTransaksi = await generateTransactionNumber('TX-SDQ');
    const docRef = await addDoc(colRef, {
      ...data,
      nomorTransaksi,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updateShodaqohTransaction(id: string, data: Partial<Omit<ShodaqohTransaction, 'id'>>): Promise<void> {
  const path = `shodaqoh/${id}`;
  try {
    const docRef = doc(db, 'shodaqoh', id);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShodaqohTransaction(id: string): Promise<void> {
  const path = `shodaqoh/${id}`;
  try {
    const docRef = doc(db, 'shodaqoh', id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === PENYALURAN CRUD ===
export async function getPenyaluranList(): Promise<Penyaluran[]> {
  const path = 'penyaluran';
  try {
    const colRef = collection(db, path);
    const snap = await getDocs(query(colRef, orderBy('createdAt', 'desc')));
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Penyaluran));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addPenyaluran(data: Omit<Penyaluran, 'id' | 'createdAt'>): Promise<string> {
  const path = 'penyaluran';
  try {
    const colRef = collection(db, path);
    const docRef = await addDoc(colRef, {
      ...data,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return '';
  }
}

export async function updatePenyaluran(id: string, data: Partial<Omit<Penyaluran, 'id'>>): Promise<void> {
  const path = `penyaluran/${id}`;
  try {
    const docRef = doc(db, 'penyaluran', id);
    await updateDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePenyaluran(id: string): Promise<void> {
  const path = `penyaluran/${id}`;
  try {
    const docRef = doc(db, 'penyaluran', id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// === SEED DEMO DATA IF EMPTY ===
export async function seedDemoDataIfEmpty(): Promise<boolean> {
  try {
    const muzakkiSnap = await getDocs(collection(db, 'muzakki'));
    if (!muzakkiSnap.empty) return false; // Already has data
    
    console.log('Seeding demo ZIS data...');
    
    // 1. Seed Muzakki
    const muzakkiList: Omit<Muzakki, 'id' | 'createdAt'>[] = [
      { nama: 'Haji Ahmad Subarjo', nik: '3201021204780002', alamat: 'Jl. Merdeka No. 12, Jakarta', nomorHp: '081234567890', jenisKelamin: 'Laki-laki', jenisZakat: 'Zakat Maal', catatan: 'Zakat perdagangan toko grosir' },
      { nama: 'Siti Aminah', nik: '3201025508820001', alamat: 'Gg. Masjid No. 5, Bogor', nomorHp: '085712345678', jenisKelamin: 'Perempuan', jenisZakat: 'Zakat Fitrah', catatan: 'Zakat fitrah untuk 4 anggota keluarga' },
      { nama: 'Rian Hidayat', nik: '3201021903900003', alamat: 'Perum Hijau Indah B-10, Depok', nomorHp: '081987654321', jenisKelamin: 'Laki-laki', jenisZakat: 'Zakat Profesi', catatan: 'Zakat bulanan profesi software engineer' },
      { nama: 'Budi Santoso', nik: '3201032105850004', alamat: 'Jl. Sudirman Kav 21, Tangerang', nomorHp: '081122334455', jenisKelamin: 'Laki-laki', jenisZakat: 'Zakat Maal', catatan: 'Zakat tabungan emas tahunan' }
    ];
    
    for (const m of muzakkiList) {
      await addMuzakki(m);
    }

    // 2. Seed Mustahik
    const mustahikList: Omit<Mustahik, 'id' | 'createdAt'>[] = [
      { nama: 'Pak Joko (Dhuafa)', kategoriAsnaf: 'Fakir', alamat: 'Kp. Pemulung RT 04/RW 02, Jakarta', nomorHp: '089988776655', status: 'Aktif', catatan: 'Lansia sebatang kara, butuh bantuan rutin sembako' },
      { nama: 'Ibu Sumiyati', kategoriAsnaf: 'Miskin', alamat: 'Koleang RT 01, Bogor', nomorHp: '081344556677', status: 'Aktif', catatan: 'Janda dengan 3 anak sekolah' },
      { nama: 'Ustadz Mansyur', kategoriAsnaf: 'Fisabilillah', alamat: 'Gg. Musholla No. 9, Jakarta', nomorHp: '085211223344', status: 'Aktif', catatan: 'Guru ngaji TPA Al-Ikhlas' },
      { nama: 'Fajar Shodiq', kategoriAsnaf: 'Ibnu Sabil', alamat: 'Terminal Baranangsiang (Asal Kebumen)', nomorHp: '081255667788', status: 'Tidak Aktif', catatan: 'Musafir kehabisan ongkos pulang' }
    ];
    
    for (const mst of mustahikList) {
      await addMustahik(mst);
    }

    // 3. Seed Transactions
    const now = new Date();
    const months = [-3, -2, -1, 0]; // Generate data over last few months
    
    for (const offset of months) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 15);
      const dateStr = d.toISOString().slice(0, 10);
      
      // Zakat Transactions
      await addZakatTransaction({
        tanggal: dateStr,
        namaMuzakki: 'Haji Ahmad Subarjo',
        jenisZakat: 'Zakat Maal',
        nominal: 2500000 + (offset * 200000),
        metodePembayaran: 'Transfer Bank',
        status: 'Berhasil',
        keterangan: `Zakat Maal bulan ${offset + 4}`
      });
      await addZakatTransaction({
        tanggal: dateStr,
        namaMuzakki: 'Rian Hidayat',
        jenisZakat: 'Zakat Profesi',
        nominal: 450000,
        metodePembayaran: 'E-Wallet',
        status: 'Berhasil',
        keterangan: 'Zakat profesi bulanan'
      });
      
      // Infaq Transactions
      await addInfaqTransaction({
        tanggal: dateStr,
        namaDonatur: 'Hamba Allah',
        nominal: 500000 + (Math.abs(offset) * 100000),
        metodePembayaran: 'Tunai',
        keterangan: 'Infaq jumat berkah'
      });
      
      // Shodaqoh Transactions
      await addShodaqohTransaction({
        tanggal: dateStr,
        namaDonatur: 'Keluarga Budi',
        nominal: 250000,
        metodePembayaran: 'Tunai',
        keterangan: 'Shodaqoh anak yatim'
      });

      // Penyaluran (Dana Keluar)
      await addPenyaluran({
        tanggal: dateStr,
        namaPenerima: 'Pak Joko (Dhuafa)',
        kategoriAsnaf: 'Fakir',
        sumberDana: 'Zakat',
        nominal: 1200000 + (offset * 50000),
        keterangan: 'Penyaluran bulanan biaya hidup fakir dhuafa'
      });
      await addPenyaluran({
        tanggal: dateStr,
        namaPenerima: 'Ustadz Mansyur',
        kategoriAsnaf: 'Fisabilillah',
        sumberDana: 'Infaq',
        nominal: 750000,
        keterangan: 'Insentif guru ngaji TPA Al-Ikhlas'
      });
    }

    console.log('Demo data successfully seeded!');
    return true;
  } catch (error) {
    console.error('Failed to seed demo data:', error);
    // Throw error so it gets caught properly by the app / system
    handleFirestoreError(error, OperationType.WRITE, 'seeding');
    return false;
  }
}

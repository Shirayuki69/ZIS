import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppToast } from '../context/ToastContext';
import { 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  Receipt, 
  Heart, 
  Gift, 
  Send, 
  BarChart3, 
  LogOut, 
  Menu, 
  X,
  MapPin,
  HeartHandshake,
  Calculator
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { success, error } = useAppToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Data Muzakki', path: '/muzakki', icon: Users },
    { name: 'Data Mustahik', path: '/mustahik', icon: UserCheck },
    { name: 'Transaksi Zakat', path: '/zakat', icon: Receipt },
    { name: 'Transaksi Infaq', path: '/infaq', icon: Heart },
    { name: 'Transaksi Shodaqoh', path: '/shodaqoh', icon: Gift },
    { name: 'Penyaluran Dana', path: '/penyaluran', icon: Send },
    { name: 'Laporan & Statistik', path: '/laporan', icon: BarChart3 },
    { name: 'Kalkulator Zakat', path: '/kalkulator', icon: Calculator },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      success("Logout berhasil! Anda telah keluar dari sistem.");
      navigate('/login');
    } catch (e: any) {
      error("Gagal melakukan logout.");
    }
  };

  const currentActiveName = menuItems.find(item => item.path === location.pathname)?.name || 'Sistem ZIS';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col md:flex-row font-sans">
      
      {/* MOBILE HEADER */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-slate-950 text-white shadow-md z-40">
        <div className="flex items-center gap-2">
          <HeartHandshake className="w-6 h-6 text-emerald-400" />
          <span className="font-semibold tracking-tight text-sm">Sistem ZIS</span>
        </div>
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1 rounded-lg hover:bg-slate-800 transition-colors"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* SIDEBAR FOR DESKTOP AND MOBILE OVERLAY */}
      <AnimatePresence>
        {(mobileOpen || !mobileOpen) && (
          <aside 
            className={`
              fixed md:static top-0 left-0 bottom-0 z-50
              w-64 bg-slate-950 text-slate-200 border-r border-slate-900
              flex flex-col flex-shrink-0 transition-transform duration-300 ease-in-out
              ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
              md:flex
            `}
          >
            {/* Sidebar Title */}
            <div className="p-6 border-b border-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-bold tracking-tight text-white leading-tight text-base">ZIS Portal</h1>
                  <span className="text-xs text-slate-500 font-mono">Baitul Maal</span>
                </div>
              </div>
              <button 
                onClick={() => setMobileOpen(false)}
                className="md:hidden p-1 rounded-lg hover:bg-slate-900 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1.5 custom-scrollbar">
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                const IconComponent = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={`
                      relative flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group
                      ${isActive 
                        ? 'text-white bg-emerald-600 shadow-lg shadow-emerald-950/40 border border-emerald-500/20 font-semibold' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }
                    `}
                  >
                    <IconComponent className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400 transition-colors'}`} />
                    <span>{item.name}</span>
                    {isActive && (
                      <motion.div 
                        layoutId="activeIndicator"
                        className="absolute right-2 w-1.5 h-1.5 rounded-full bg-white"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Active User profile & Logout */}
            <div className="p-4 border-t border-slate-900 bg-slate-950/50 space-y-2">
              <div className="px-3 py-2.5 rounded-xl bg-slate-900/60 border border-slate-900 flex flex-col">
                <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Pengurus Aktif</span>
                <span className="text-sm font-medium text-white truncate max-w-full" title={user?.email || ''}>
                  {user?.email || 'pengurus@gmail.com'}
                </span>
              </div>
              
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-all border border-transparent"
              >
                <LogOut className="w-5 h-5" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        )}
      </AnimatePresence>

      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <div 
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* MAIN LAYOUT */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP NAVBAR FOR DESKTOP */}
        <header className="hidden md:flex items-center justify-between px-8 py-5 bg-white border-b border-slate-100 shadow-sm z-10">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{currentActiveName}</h2>
            <p className="text-xs text-slate-500">Sistem Informasi Pengelolaan Zakat, Infaq, dan Shodaqoh Terintegrasi</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-800">Masjid Baitul Maal</p>
              <p className="text-xs text-slate-400">Pusat ZIS Indonesia</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center border border-emerald-200">
              P
            </div>
          </div>
        </header>

        {/* WORKSPACE AREA */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* LOGOUT CONFIRMATION MODAL */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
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
                  <LogOut className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-950">Konfirmasi Keluar</h3>
                <p className="text-sm text-slate-500 mt-2">
                  Apakah Anda yakin ingin keluar dari Sistem Manajemen ZIS? Anda harus login kembali untuk mengakses data.
                </p>
                
                <div className="flex gap-3 w-full mt-6">
                  <button
                    onClick={() => setShowLogoutConfirm(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium text-sm transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleLogout}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-sm shadow-lg shadow-rose-200 transition-colors"
                  >
                    Ya, Keluar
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

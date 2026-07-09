import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Layout } from './components/Layout';

// Pages
import { LoginPage } from './pages/LoginPage';
import { Dashboard } from './pages/Dashboard';
import { MuzakkiPage } from './pages/MuzakkiPage';
import { MustahikPage } from './pages/MustahikPage';
import { ZakatPage } from './pages/ZakatPage';
import { InfaqPage } from './pages/InfaqPage';
import { ShodaqohPage } from './pages/ShodaqohPage';
import { PenyaluranPage } from './pages/PenyaluranPage';
import { LaporanPage } from './pages/LaporanPage';
import { KalkulatorPage } from './pages/KalkulatorPage';
import { Loader2 } from 'lucide-react';

// Protected Route Guard Wrapper
interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
        <p className="text-xs text-slate-400 font-mono">Memvalidasi sesi pengurus...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public route */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected routes */}
            <Route 
              path="/" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/muzakki" 
              element={
                <ProtectedRoute>
                  <MuzakkiPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/mustahik" 
              element={
                <ProtectedRoute>
                  <MustahikPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/zakat" 
              element={
                <ProtectedRoute>
                  <ZakatPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/infaq" 
              element={
                <ProtectedRoute>
                  <InfaqPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/shodaqoh" 
              element={
                <ProtectedRoute>
                  <ShodaqohPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/penyaluran" 
              element={
                <ProtectedRoute>
                  <PenyaluranPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/laporan" 
              element={
                <ProtectedRoute>
                  <LaporanPage />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/kalkulator" 
              element={
                <ProtectedRoute>
                  <KalkulatorPage />
                </ProtectedRoute>
              } 
            />

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}

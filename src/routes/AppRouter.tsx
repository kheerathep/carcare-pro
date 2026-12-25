import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

// Pages
import Login from '../pages/login';
import LoginPin from '../pages/loginPin';
import Register from '../pages/Register';
import PinSetup from '../pages/PinSetup';
import ForgotPin from '../pages/ForgotPin';
import Dashboard from '../pages/Dashboard';
import DashboardLayout from '../components/layout/DashboardLayout';
import ForgotPassword from '../pages/ForgotPassword';
import ResetPassword from '../pages/ResetPassword';
import CarDetails from '../pages/CarDetails';
import MyCars from '../pages/Mycars';
import Repairs from '../pages/Repairs';
import Settings from '../pages/Settings';
import Notifications from '../pages/Notifications';
import Analytics from '../pages/Analytics';
import Appointments from '../pages/Appointments';

const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-[#0b1120] text-slate-600 dark:text-slate-300">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600 dark:border-slate-800 dark:border-t-primary-500" />
    <p className="text-sm font-medium">กำลังเตรียมข้อมูล CarCare Pro...</p>
  </div>
);

const GuestGuard = () => {
  const { session, isLoading, isPinVerified, isRecoverySession } = useAuthStore();
  if (isLoading) return <LoadingScreen />;

  if (session && !isRecoverySession) {
    if (isPinVerified) return <Navigate to="/dashboard" replace />;
    return <Navigate to="/login-pin" replace />;
  }
  return <Outlet />;
};

const AuthGuard = () => {
  const { session, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;

  return <Outlet />;
};

const PinGuard = () => {
  const { isPinVerified, isRecoverySession } = useAuthStore();

  if (isRecoverySession) {
    return <Navigate to="/reset-password" replace />;
  }

  if (!isPinVerified) {
    return <Navigate to="/login-pin" replace />;
  }

  return <Outlet />;
};

export default function AppRouter() {
  const { initializeAuth } = useAuthStore();

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Accessible regardless of auth state so recovery email links always work */}
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Guest routes */}
        <Route element={<GuestGuard />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        {/* Authenticated routes */}
        <Route element={<AuthGuard />}>
          <Route path="/login-pin" element={<LoginPin />} />
          <Route path="/pin-setup" element={<PinSetup />} />
          <Route path="/forgot-pin" element={<ForgotPin />} />

          {/* PIN-verified app shell */}
          <Route element={<PinGuard />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/my-cars" element={<MyCars />} />
              <Route path="/my-cars/:carId" element={<CarDetails />} />
              <Route path="/repairs" element={<Repairs />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileBottomNav from './MobileBottomNav';

export default function DashboardLayout() {
  const userId = useAuthStore((state) => state.session?.user?.id);
  const fetchNotifications = useNotificationStore((state) => state.fetchNotifications);
  const unsubscribeFromNotifications = useNotificationStore(
    (state) => state.unsubscribeFromNotifications,
  );

  useEffect(() => {
    if (!userId) {
      unsubscribeFromNotifications();
      return;
    }

    void fetchNotifications(userId);
    return () => {
      unsubscribeFromNotifications();
    };
  }, [userId, fetchNotifications, unsubscribeFromNotifications]);

  return (
    <div className="bg-[#f8fafc] dark:bg-[#0b1120] text-slate-900 dark:text-slate-50 font-sans h-screen flex overflow-hidden transition-colors duration-300">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-72 bg-gradient-to-b from-primary-500/[0.04] dark:from-primary-500/[0.07] to-transparent pointer-events-none z-0" />

        <Header />

        <div className="flex-1 overflow-y-auto px-4 pt-5 pb-24 sm:px-6 sm:pt-6 md:pb-8 lg:px-8 scroll-smooth relative z-10 custom-scrollbar">
          <Outlet />
        </div>

        <MobileBottomNav />
      </main>
    </div>
  );
}

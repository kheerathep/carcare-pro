import {
  BarChart3,
  Bell,
  CalendarDays,
  CarFront,
  LayoutDashboard,
  LogOut,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import Logo from '../ui/Logo';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { getUserDisplayName } from '../../utils/formatters';

const primaryLinks = [
  { to: '/dashboard', label: 'แดชบอร์ด', icon: LayoutDashboard },
  { to: '/my-cars', label: 'รถของฉัน', icon: CarFront },
  { to: '/repairs', label: 'บันทึกการซ่อม', icon: Wrench },
  { to: '/appointments', label: 'ตารางนัดหมาย', icon: CalendarDays },
  { to: '/analytics', label: 'สถิติและวิเคราะห์', icon: BarChart3 },
];

const secondaryLinks = [
  { to: '/notifications', label: 'การแจ้งเตือน', icon: Bell, showBadge: true },
  { to: '/settings', label: 'ตั้งค่าระบบ', icon: Settings, showBadge: false },
];

export default function Sidebar() {
  const { isSidebarOpen, setSidebarOpen } = useAppStore();
  const signOut = useAuthStore((state) => state.signOut);
  const session = useAuthStore((state) => state.session);
  const unreadCount = useNotificationStore((state) => state.unreadCount);

  const user = session?.user;
  const userEmail = user?.email || '';
  const displayName = getUserDisplayName(user);
  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null;

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-primary-600 text-white shadow-md shadow-primary-500/25 font-semibold text-sm transition-all'
      : 'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white font-medium text-sm transition-colors';

  return (
    <>
      {isSidebarOpen ? (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed md:sticky top-0 left-0 h-full w-64 bg-white dark:bg-[#0f172a] border-r border-slate-200/80 dark:border-slate-800 flex-shrink-0 flex flex-col transition-transform duration-300 z-50 shadow-2xl md:shadow-none ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/70">
          <div className="flex items-center gap-3">
            <Logo size={38} className="shrink-0 drop-shadow-sm" />
            <div>
              <h1 className="text-slate-900 dark:text-white text-base font-bold leading-tight tracking-tight">
                CarCare Pro
              </h1>
              <p className="text-slate-400 dark:text-slate-500 text-[11px] font-medium">
                ดูแลรถครบในที่เดียว
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="ปิดเมนู"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3.5 py-5 flex flex-col gap-1 overflow-y-auto custom-scrollbar">
          <p className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            เมนูหลัก
          </p>
          {primaryLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={navItemClass}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="flex items-center gap-3">
                <Icon size={18} />
                <span>{label}</span>
              </span>
            </NavLink>
          ))}

          <div className="my-4 border-t border-slate-100 dark:border-slate-800/80" />

          <p className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            ระบบ
          </p>
          {secondaryLinks.map(({ to, label, icon: Icon, showBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={navItemClass}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    <span>{label}</span>
                  </span>
                  {showBadge && unreadCount > 0 ? (
                    <span
                      className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                        isActive
                          ? 'bg-white text-primary-600'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/50">
          <div className="flex items-center gap-3 px-3 py-2.5 mb-2 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
            <div className="h-9 w-9 rounded-full overflow-hidden bg-gradient-to-tr from-primary-600 to-sky-400 flex items-center justify-center text-xs font-bold text-white uppercase shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="โปรไฟล์" className="h-full w-full object-cover" />
              ) : (
                displayName.slice(0, 2)
              )}
            </div>
            <div className="overflow-hidden min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {userEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 font-semibold text-sm transition-colors"
          >
            <LogOut size={16} />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>
    </>
  );
}

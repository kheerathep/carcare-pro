import { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle,
  Info,
  Menu,
  Moon,
  Sun,
  Wrench,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { formatRelativeTime, getUserDisplayName } from '../../utils/formatters';

function getPageTitle(pathname: string) {
  if (pathname.startsWith('/my-cars/')) return 'รายละเอียดรถยนต์';

  switch (pathname) {
    case '/my-cars':
      return 'รถของฉัน';
    case '/repairs':
      return 'บันทึกการซ่อม';
    case '/appointments':
      return 'ตารางนัดหมาย';
    case '/analytics':
      return 'สถิติและวิเคราะห์';
    case '/notifications':
      return 'ศูนย์การแจ้งเตือน';
    case '/settings':
      return 'ตั้งค่าระบบ';
    case '/dashboard':
    default:
      return 'ภาพรวมแดชบอร์ด';
  }
}

export default function Header() {
  const { theme, toggleTheme, toggleSidebar } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const session = useAuthStore((state) => state.session);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore();

  const recentNotifications = notifications.slice(0, 5);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const user = session?.user;
  const displayName = getUserDisplayName(user);
  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null;
  const pageTitle = getPageTitle(location.pathname);

  return (
    <header className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-[#0f172a]/85 backdrop-blur-lg sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="เปิดเมนู"
          className="md:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu size={22} />
        </button>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
          {pageTitle}
        </h2>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="สลับโหมดหน้าจอ"
          title={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดกลางคืน'}
          className="p-2.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <div className="relative" ref={notificationRef}>
          <button
            type="button"
            onClick={() => setIsNotificationOpen((prev) => !prev)}
            aria-label="การแจ้งเตือน"
            className={`relative p-2.5 rounded-xl transition-colors ${
              isNotificationOpen
                ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bell size={19} />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-[#0f172a]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>

          {isNotificationOpen ? (
            <div className="absolute right-0 mt-2.5 w-[310px] sm:w-[370px] bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-slate-900/10 dark:shadow-black/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden z-50 animate-[fadeIn_0.15s_ease-out]">
              <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">การแจ้งเตือน</h3>
                  {unreadCount > 0 ? (
                    <span className="bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-bold px-2 py-0.5 rounded-full">
                      {unreadCount} ใหม่
                    </span>
                  ) : null}
                </div>
                {unreadCount > 0 && user?.id ? (
                  <button
                    type="button"
                    onClick={() => void markAllAsRead(user.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
                  >
                    <CheckCheck size={14} />
                    อ่านทั้งหมด
                  </button>
                ) : null}
              </div>

              <div className="max-h-[340px] overflow-y-auto custom-scrollbar divide-y divide-slate-100 dark:divide-slate-800/70">
                {recentNotifications.length > 0 ? (
                  recentNotifications.map((notif) => {
                    let Icon = Info;
                    let iconColor = 'text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400';

                    if (notif.type === 'urgent') {
                      Icon = AlertTriangle;
                      iconColor = 'text-rose-600 bg-rose-50 dark:bg-rose-500/15 dark:text-rose-400';
                    } else if (notif.type === 'warning') {
                      Icon = AlertTriangle;
                      iconColor = 'text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400';
                    } else if (notif.type === 'maintenance') {
                      Icon = Wrench;
                      iconColor = 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400';
                    } else if (notif.type === 'system') {
                      Icon = CheckCircle;
                      iconColor = 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300';
                    }

                    return (
                      <button
                        type="button"
                        key={notif.id}
                        onClick={() => {
                          if (!notif.is_read) void markAsRead(notif.id);
                          navigate(notif.related_car_id ? `/my-cars/${notif.related_car_id}` : '/notifications');
                          setIsNotificationOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3.5 flex gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                          notif.is_read ? 'opacity-65' : 'bg-primary-50/30 dark:bg-primary-500/[0.04]'
                        }`}
                      >
                        <div className={`h-9 w-9 flex items-center justify-center shrink-0 rounded-xl ${iconColor}`}>
                          <Icon size={17} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {notif.title}
                            </p>
                            {!notif.is_read ? (
                              <span className="w-2 h-2 rounded-full bg-primary-600 shrink-0 mt-1.5" />
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>
                          <p className="text-[11px] mt-1.5 text-slate-400 dark:text-slate-500">
                            {formatRelativeTime(notif.created_at)}
                          </p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
                    ยังไม่มีการแจ้งเตือน
                  </div>
                )}
              </div>

              <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    navigate('/notifications');
                    setIsNotificationOpen(false);
                  }}
                  className="w-full py-2 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10 rounded-xl transition-colors"
                >
                  ดูการแจ้งเตือนทั้งหมด
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="flex items-center gap-2.5 pl-2.5 sm:pl-3.5 ml-1 border-l border-slate-200 dark:border-slate-800 hover:opacity-85 transition-opacity"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-slate-900 dark:text-white leading-tight max-w-[140px] truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">เจ้าของรถ</p>
          </div>
          <div className="h-9 w-9 rounded-full overflow-hidden bg-gradient-to-tr from-primary-600 to-sky-400 ring-2 ring-slate-200/80 dark:ring-slate-700 flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="โปรไฟล์" className="h-full w-full object-cover" />
            ) : (
              displayName.slice(0, 2)
            )}
          </div>
        </button>
      </div>
    </header>
  );
}

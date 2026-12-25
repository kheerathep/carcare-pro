import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BellOff,
  CarFront,
  CheckCheck,
  CheckCircle,
  Info,
  Trash2,
  Wrench,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import { formatRelativeTime } from '../utils/formatters';

type TabType = 'all' | 'unread' | 'maintenance' | 'system';

export default function Notifications() {
  const navigate = useNavigate();
  const userId = useAuthStore((state) => state.session?.user?.id);
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotificationStore();

  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  const filtered = notifications.filter((notif) => {
    if (activeTab === 'unread') return !notif.is_read;
    if (activeTab === 'maintenance') return notif.type === 'maintenance';
    if (activeTab === 'system') return notif.type === 'system' || notif.type === 'info';
    return true;
  });

  const handleMarkAll = async () => {
    if (!userId || unreadCount === 0) return;
    await markAllAsRead(userId);
    toast.success('ทำเครื่องหมายว่าอ่านแล้วทั้งหมด');
  };

  const handleDeleteAll = async () => {
    if (!userId) return;
    await deleteAllNotifications(userId);
    setIsConfirmClearOpen(false);
    toast.success('ลบการแจ้งเตือนทั้งหมดแล้ว');
  };

  const tabs: { id: TabType; label: string; badge?: number }[] = [
    { id: 'all', label: 'ทั้งหมด' },
    { id: 'unread', label: 'ยังไม่ได้อ่าน', badge: unreadCount },
    { id: 'maintenance', label: 'การบำรุงรักษา' },
    { id: 'system', label: 'ระบบ' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            ศูนย์การแจ้งเตือน
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            ติดตามข่าวสาร นัดหมาย และการแจ้งเตือนสำคัญแบบเรียลไทม์
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleMarkAll()}
            disabled={unreadCount === 0}
            className="h-10 px-4 rounded-xl bg-primary-50 hover:bg-primary-100 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <CheckCheck size={16} />
            อ่านทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => setIsConfirmClearOpen(true)}
            disabled={notifications.length === 0}
            className="h-10 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Trash2 size={16} />
            ลบทั้งหมด
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 p-1.5 bg-slate-200/60 dark:bg-slate-900 rounded-2xl w-fit max-w-full overflow-x-auto custom-scrollbar border border-slate-200/60 dark:border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-all ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge && tab.badge > 0 ? (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                {tab.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="ไม่มีการแจ้งเตือนในหมวดนี้"
          description="เมื่อมีนัดหมายหรือเรื่องสำคัญเกี่ยวกับรถของคุณ ระบบจะแจ้งเตือนที่นี่ทันที"
          actionLabel={activeTab !== 'all' ? 'ดูการแจ้งเตือนทั้งหมด' : undefined}
          onAction={activeTab !== 'all' ? () => setActiveTab('all') : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((notif) => {
            let Icon = Info;
            let iconBg = 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400';
            let borderAccent = 'border-l-blue-500';

            if (notif.type === 'urgent') {
              Icon = AlertTriangle;
              iconBg = 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400';
              borderAccent = 'border-l-rose-500';
            } else if (notif.type === 'warning') {
              Icon = AlertCircle;
              iconBg = 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400';
              borderAccent = 'border-l-amber-500';
            } else if (notif.type === 'maintenance') {
              Icon = Wrench;
              iconBg = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400';
              borderAccent = 'border-l-emerald-500';
            } else if (notif.type === 'system') {
              Icon = CheckCircle;
              iconBg = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
              borderAccent = 'border-l-slate-400';
            }

            return (
              <div
                key={notif.id}
                onClick={() => {
                  if (!notif.is_read) void markAsRead(notif.id);
                }}
                className={`p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 border-l-4 ${borderAccent} shadow-sm flex gap-3.5 cursor-pointer hover:shadow-md transition-all ${
                  notif.is_read ? 'opacity-70' : ''
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}
                >
                  <Icon size={20} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {notif.title}
                    </h3>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(notif.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {notif.message}
                  </p>

                  {notif.cars ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/my-cars/${notif.cars!.id}`);
                      }}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <CarFront size={13} />
                      {notif.cars.brand} {notif.cars.model} ({notif.cars.plate_number})
                    </button>
                  ) : null}
                </div>

                <div className="flex flex-col items-end justify-between shrink-0">
                  {!notif.is_read ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary-600" />
                  ) : (
                    <span className="w-2.5 h-2.5" />
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteNotification(notif.id);
                    }}
                    aria-label="ลบการแจ้งเตือน"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={isConfirmClearOpen}
        onClose={() => setIsConfirmClearOpen(false)}
        onConfirm={() => void handleDeleteAll()}
        title="ลบการแจ้งเตือนทั้งหมด"
        description="คุณต้องการลบการแจ้งเตือนทั้งหมดในบัญชีนี้ใช่หรือไม่?"
      />
    </div>
  );
}

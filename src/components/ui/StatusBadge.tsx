import type { AppointmentStatus, RepairStatus } from '../../types/database';

type BadgeVariant = 'success' | 'warning' | 'info' | 'danger' | 'neutral';

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  info: 'bg-primary-50 text-primary-700 ring-primary-200/80 dark:bg-primary-500/15 dark:text-primary-300 dark:ring-primary-500/30',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

const dotClasses: Record<BadgeVariant, string> = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  info: 'bg-primary-500',
  danger: 'bg-rose-500',
  neutral: 'bg-slate-400',
};

export function StatusBadge({
  label,
  variant = 'neutral',
  showDot = true,
}: {
  label: string;
  variant?: BadgeVariant;
  showDot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${variantClasses[variant]}`}
    >
      {showDot ? <span className={`w-1.5 h-1.5 rounded-full ${dotClasses[variant]}`} /> : null}
      {label}
    </span>
  );
}

export function RepairStatusBadge({ status }: { status: RepairStatus }) {
  switch (status) {
    case 'completed':
      return <StatusBadge label="เสร็จสิ้น" variant="success" />;
    case 'in_progress':
      return <StatusBadge label="กำลังซ่อม" variant="warning" />;
    default:
      return <StatusBadge label="รอดำเนินการ" variant="info" />;
  }
}

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  switch (status) {
    case 'completed':
      return <StatusBadge label="เสร็จแล้ว" variant="success" />;
    case 'cancelled':
      return <StatusBadge label="ยกเลิก" variant="danger" />;
    default:
      return <StatusBadge label="นัดหมายไว้" variant="info" />;
  }
}

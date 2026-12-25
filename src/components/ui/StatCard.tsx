import type { LucideIcon } from 'lucide-react';

type StatTone = 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';

const toneClasses: Record<StatTone, string> = {
  blue: 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  helper?: string;
  tone?: StatTone;
  badge?: string;
  badgePositive?: boolean;
}

export default function StatCard({
  icon: Icon,
  label,
  value,
  helper,
  tone = 'blue',
  badge,
  badgePositive,
}: StatCardProps) {
  return (
    <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${toneClasses[tone]}`}>
          <Icon size={21} />
        </div>
        {badge ? (
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
              badgePositive === true
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                : badgePositive === false
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {badge}
          </span>
        ) : null}
      </div>
      <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-4">{label}</p>
      <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white tracking-tight mt-0.5 truncate">
        {value}
      </p>
      {helper ? (
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 truncate">{helper}</p>
      ) : null}
    </div>
  );
}

import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Gauge,
  Palette,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { Car } from '../../types/database';
import {
  DEFAULT_CAR_IMAGE,
  formatCurrency,
  formatMileage,
  formatThaiDate,
  getDaysUntil,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';

interface CarHeroCardProps {
  car: Car;
  totalRepairCost: number;
  repairCount: number;
  upcomingApptCount: number;
  onBack: () => void;
  onAddRepair: () => void;
  onEditTax: () => void;
}

function getExpiryMeta(dateStr?: string | null) {
  const days = getDaysUntil(dateStr);
  if (days === null || !dateStr) {
    return { text: 'ยังไม่ระบุ', badge: null, tone: 'neutral' as const };
  }
  if (days < 0) {
    return {
      text: formatThaiDate(dateStr),
      badge: `เลยกำหนด ${Math.abs(days)} วัน`,
      tone: 'danger' as const,
    };
  }
  if (days <= 30) {
    return {
      text: formatThaiDate(dateStr),
      badge: `อีก ${days} วัน`,
      tone: 'warning' as const,
    };
  }
  return {
    text: formatThaiDate(dateStr),
    badge: `อีก ${days} วัน`,
    tone: 'success' as const,
  };
}

export default function CarHeroCard({
  car,
  totalRepairCost,
  repairCount,
  upcomingApptCount,
  onBack,
  onAddRepair,
  onEditTax,
}: CarHeroCardProps) {
  const needsCheckup = (car.mileage ?? 0) >= 80000;
  const taxMeta = getExpiryMeta(car.tax_expiry_date);
  const insMeta = getExpiryMeta(car.insurance_expiry_date);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-300 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft size={16} />
          กลับไปหน้ารถของฉัน
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEditTax}
            className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <ShieldCheck size={16} className="text-emerald-500" />
            ภาษี / ประกัน
          </button>
          <button
            type="button"
            onClick={onAddRepair}
            className="h-10 px-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-md shadow-primary-500/20 transition-all active:scale-95"
          >
            <Wrench size={16} />
            บันทึกซ่อมคันนี้
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr]">
          {/* Photo */}
          <div className="aspect-[16/10] lg:aspect-auto lg:min-h-[260px] relative bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <img
              src={car.image_url || DEFAULT_CAR_IMAGE}
              alt={`${car.brand} ${car.model}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
              <div className="px-3.5 py-2 rounded-2xl bg-slate-950/75 backdrop-blur-sm text-white">
                <p className="text-[10px] uppercase tracking-wider text-white/70">ทะเบียนรถ</p>
                <p className="text-lg font-bold tracking-wide">{car.plate_number}</p>
              </div>
              <StatusBadge
                label={needsCheckup ? 'ควรเช็กระยะ' : 'สถานะปกติ'}
                variant={needsCheckup ? 'warning' : 'success'}
              />
            </div>
          </div>

          {/* Info & Quick Metrics */}
          <div className="p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                {car.brand} {car.model}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2.5 text-sm text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Gauge size={16} className="text-primary-500" />
                  ไมล์ {formatMileage(car.mileage)}
                </span>
                {car.year ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock size={16} className="text-violet-500" />
                    ปี {car.year}
                  </span>
                ) : null}
                {car.color ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Palette size={16} className="text-amber-500" />
                    สี{car.color}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">ค่าซ่อมสะสม</p>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  {formatCurrency(totalRepairCost)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">ประวัติซ่อม</p>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {repairCount} ครั้ง
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 border border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">นัดหมายรออยู่</p>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {upcomingApptCount} รายการ
                </p>
              </div>
            </div>

            {/* Tax & Insurance Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: 'วันหมดอายุภาษี / พ.ร.บ.', meta: taxMeta },
                {
                  label: car.insurance_company ? `ประกันภัย (${car.insurance_company})` : 'วันหมดอายุประกันภัย',
                  meta: insMeta,
                },
              ].map(({ label, meta }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onEditTax}
                  className="text-left p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-500/40 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {label}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {meta.text}
                    </p>
                  </div>
                  {meta.tone === 'danger' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 text-[11px] font-bold shrink-0">
                      <ShieldAlert size={12} />
                      {meta.badge}
                    </span>
                  ) : meta.tone === 'warning' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 text-[11px] font-bold shrink-0">
                      <AlertTriangle size={12} />
                      {meta.badge}
                    </span>
                  ) : meta.tone === 'success' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 text-[11px] font-bold shrink-0">
                      <CheckCircle2 size={12} />
                      {meta.badge}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

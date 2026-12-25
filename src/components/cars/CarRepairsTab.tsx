import { Calendar, MapPin, Plus, Store, Wrench } from 'lucide-react';
import type { Appointment, Repair } from '../../types/database';
import {
  formatCurrency,
  formatMileage,
  formatThaiDate,
  getRepairCategoryMeta,
  parseRepairFields,
} from '../../utils/formatters';
import EmptyState from '../ui/EmptyState';
import { AppointmentStatusBadge, RepairStatusBadge } from '../ui/StatusBadge';

interface CarRepairsTabProps {
  repairs: Repair[];
  appointments: Appointment[];
  onAddRepair: () => void;
}

export default function CarRepairsTab({
  repairs,
  appointments,
  onAddRepair,
}: CarRepairsTabProps) {
  const upcoming = appointments.filter((a) => a.status === 'scheduled');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6">
      {/* Repair Timeline */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            ประวัติการซ่อมบำรุง ({repairs.length})
          </h3>
          <button
            type="button"
            onClick={onAddRepair}
            className="h-9 px-3.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            เพิ่มรายการ
          </button>
        </div>

        {repairs.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="ยังไม่มีประวัติการซ่อม"
            description="เริ่มบันทึกค่าใช้จ่ายและการซ่อมบำรุงเพื่อติดตามสภาพรถคันนี้"
            actionLabel="บันทึกการซ่อมครั้งแรก"
            onAction={onAddRepair}
          />
        ) : (
          <div className="space-y-3">
            {repairs.map((repair) => {
              const parsed = parseRepairFields(repair);
              const meta = getRepairCategoryMeta(parsed.category);
              const CatIcon = meta.icon;

              return (
                <div
                  key={repair.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.bgClass} ${meta.textClass}`}
                      >
                        <CatIcon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {repair.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {meta.label} • {formatThaiDate(repair.repair_date)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {formatCurrency(repair.cost)}
                      </p>
                      <RepairStatusBadge status={repair.status} />
                    </div>
                  </div>

                  {(parsed.shopName || parsed.mileage || parsed.detail) ? (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {parsed.shopName ? (
                          <span className="inline-flex items-center gap-1">
                            <Store size={13} className="text-slate-400" />
                            {parsed.shopName}
                          </span>
                        ) : null}
                        {parsed.mileage ? (
                          <span>ไมล์ {formatMileage(parsed.mileage)}</span>
                        ) : null}
                      </div>
                      {parsed.detail ? (
                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                          {parsed.detail}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Appointments Sidebar */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          นัดหมายของรถคันนี้ ({upcoming.length})
        </h3>
        {upcoming.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-dashed border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
            ยังไม่มีนัดหมายที่กำลังจะถึงสำหรับรถคันนี้
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((appt) => (
              <div
                key={appt.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{appt.title}</p>
                  <AppointmentStatusBadge status={appt.status} />
                </div>
                <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <p className="inline-flex items-center gap-1.5">
                    <Calendar size={13} />
                    {formatThaiDate(appt.appointment_date)}
                  </p>
                  {appt.location ? (
                    <p className="flex items-center gap-1.5">
                      <MapPin size={13} />
                      {appt.location}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

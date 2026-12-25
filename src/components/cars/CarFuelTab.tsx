import { useMemo, useState } from 'react';
import { Droplets, Fuel, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCreateFuelLog, useDeleteFuelLog, useUpdateCar } from '../../hooks/useCarCareData';
import type { Car, FuelLog } from '../../types/database';
import { formatCurrency, formatMileage, formatThaiDate, getTodayDateInput } from '../../utils/formatters';
import ConfirmDialog from '../ui/ConfirmDialog';
import EmptyState from '../ui/EmptyState';
import Modal from '../ui/Modal';

interface CarFuelTabProps {
  car: Car;
  fuelLogs: FuelLog[];
}

export default function CarFuelTab({ car, fuelLogs }: CarFuelTabProps) {
  const createFuelLog = useCreateFuelLog();
  const deleteFuelLog = useDeleteFuelLog();
  const updateCar = useUpdateCar();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    log_date: getTodayDateInput(),
    mileage: car.mileage ? String(car.mileage) : '',
    volume_liters: '',
    total_cost: '',
  });

  const metrics = useMemo(() => {
    const totalSpent = fuelLogs.reduce((s, l) => s + Number(l.total_cost || 0), 0);
    const totalLiters = fuelLogs.reduce((s, l) => s + Number(l.volume_liters || 0), 0);
    const sorted = [...fuelLogs].sort((a, b) => a.mileage - b.mileage);
    let avgKmPerLiter: number | null = null;
    let avgBahtPerKm: number | null = null;

    if (sorted.length >= 2) {
      const distance = sorted[sorted.length - 1].mileage - sorted[0].mileage;
      const litersAfterFirst = sorted.slice(1).reduce((s, l) => s + Number(l.volume_liters || 0), 0);
      const costAfterFirst = sorted.slice(1).reduce((s, l) => s + Number(l.total_cost || 0), 0);
      if (distance > 0 && litersAfterFirst > 0) avgKmPerLiter = distance / litersAfterFirst;
      if (distance > 0 && costAfterFirst > 0) avgBahtPerKm = costAfterFirst / distance;
    }

    return { totalSpent, totalLiters, avgKmPerLiter, avgBahtPerKm };
  }, [fuelLogs]);

  const openModal = () => {
    setForm({
      log_date: getTodayDateInput(),
      mileage: car.mileage ? String(car.mileage) : '',
      volume_liters: '',
      total_cost: '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mileage = Number(form.mileage);
    const liters = Number(form.volume_liters);
    const cost = Number(form.total_cost);
    if (!mileage || !liters || !cost) {
      toast.error('กรุณากรอกข้อมูลการเติมน้ำมันให้ครบถ้วน');
      return;
    }

    try {
      await createFuelLog.mutateAsync({
        car_id: car.id,
        log_date: new Date(form.log_date).toISOString(),
        mileage,
        volume_liters: liters,
        total_cost: cost,
      });

      if (mileage > (car.mileage ?? 0)) {
        await updateCar.mutateAsync({ carId: car.id, payload: { mileage } });
      }

      toast.success('บันทึกการเติมน้ำมันเรียบร้อย');
      setIsModalOpen(false);
    } catch {
      toast.error('ไม่สามารถบันทึกค่าน้ำมันได้');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteFuelLog.mutateAsync({ fuelLogId: deleteId, carId: car.id });
      toast.success('ลบรายการเติมน้ำมันแล้ว');
      setDeleteId(null);
    } catch {
      toast.error('ไม่สามารถลบรายการได้');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          บันทึกการเติมน้ำมัน ({fuelLogs.length})
        </h3>
        <button
          type="button"
          onClick={openModal}
          className="h-9 px-3.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus size={14} />
          บันทึกเติมน้ำมัน
        </button>
      </div>

      {/* Fuel KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">ค่าน้ำมันรวม</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {formatCurrency(metrics.totalSpent)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">ปริมาณรวม</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {metrics.totalLiters.toFixed(1)} ลิตร
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">อัตราสิ้นเปลืองเฉลี่ย</p>
          <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {metrics.avgKmPerLiter ? `${metrics.avgKmPerLiter.toFixed(1)} กม./ล.` : '-'}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">ค่าใช้จ่ายต่อ กม.</p>
          <p className="text-lg font-bold text-primary-600 dark:text-primary-400 mt-0.5">
            {metrics.avgBahtPerKm ? `฿${metrics.avgBahtPerKm.toFixed(2)}` : '-'}
          </p>
        </div>
      </div>

      {fuelLogs.length === 0 ? (
        <EmptyState
          icon={Fuel}
          title="ยังไม่มีบันทึกการเติมน้ำมัน"
          description="บันทึกอย่างน้อย 2 ครั้งเพื่อให้ระบบช่วยคำนวณอัตราสิ้นเปลืองอัตโนมัติ"
          actionLabel="บันทึกเติมน้ำมันครั้งแรก"
          onAction={openModal}
        />
      ) : (
        <div className="space-y-2.5">
          {fuelLogs.map((log) => {
            const pricePerLiter =
              log.volume_liters > 0 ? log.total_cost / log.volume_liters : 0;
            return (
              <div
                key={log.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Droplets size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {formatThaiDate(log.log_date)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ไมล์ {formatMileage(log.mileage)} • {Number(log.volume_liters).toFixed(2)} ลิตร
                      {pricePerLiter > 0 ? ` (฿${pricePerLiter.toFixed(2)}/ล.)` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatCurrency(log.total_cost)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDeleteId(log.id)}
                    aria-label="ลบรายการ"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="บันทึกการเติมน้ำมัน"
        subtitle="หากเลขไมล์ใหม่สูงกว่า ระบบจะอัปเดตเลขไมล์รถให้อัตโนมัติ"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="fuel-log-form"
              disabled={createFuelLog.isPending}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-md shadow-primary-500/20 disabled:opacity-50"
            >
              {createFuelLog.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
          </div>
        }
      >
        <form id="fuel-log-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                วันที่เติม *
              </label>
              <input
                type="date"
                required
                value={form.log_date}
                onChange={(e) => setForm((f) => ({ ...f, log_date: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                เลขไมล์ (กม.) *
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.mileage}
                onChange={(e) => setForm((f) => ({ ...f, mileage: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                จำนวนลิตร *
              </label>
              <input
                type="number"
                step="0.01"
                required
                min="0"
                placeholder="เช่น 35.5"
                value={form.volume_liters}
                onChange={(e) => setForm((f) => ({ ...f, volume_liters: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ยอดเงินรวม (บาท) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                min="0"
                placeholder="เช่น 1200"
                value={form.total_cost}
                onChange={(e) => setForm((f) => ({ ...f, total_cost: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="ลบรายการเติมน้ำมัน"
        description="คุณต้องการลบรายการเติมน้ำมันนี้ใช่หรือไม่?"
        isLoading={deleteFuelLog.isPending}
      />
    </div>
  );
}

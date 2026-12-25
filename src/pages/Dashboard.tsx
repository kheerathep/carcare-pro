import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Calendar,
  CalendarPlus,
  CarFront,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import StatCard from '../components/ui/StatCard';
import { AppointmentStatusBadge, RepairStatusBadge } from '../components/ui/StatusBadge';
import {
  useCreateAppointment,
  useDashboardData,
  useDeleteAppointment,
} from '../hooks/useCarCareData';
import { useAuthStore } from '../store/useAuthStore';
import type { AppointmentStatus, Car } from '../types/database';
import {
  DEFAULT_CAR_IMAGE,
  formatCurrency,
  formatMileage,
  formatThaiDate,
  getDaysUntil,
  getRepairCategoryMeta,
  getTodayDateInput,
  getUserDisplayName,
  parseRepairFields,
} from '../utils/formatters';

interface ExpiryAlert {
  car: Car;
  type: 'tax' | 'insurance';
  daysLeft: number;
  date: string;
}

export default function Dashboard() {
  const user = useAuthStore((state) => state.session?.user);
  const navigate = useNavigate();
  const displayName = getUserDisplayName(user);

  const { data, isLoading } = useDashboardData();
  const createAppointmentMutation = useCreateAppointment();
  const deleteAppointmentMutation = useDeleteAppointment();

  const cars = useMemo(() => data?.cars ?? [], [data?.cars]);
  const repairs = useMemo(() => data?.repairs ?? [], [data?.repairs]);
  const appointments = useMemo(() => data?.appointments ?? [], [data?.appointments]);

  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [deleteApptId, setDeleteApptId] = useState<string | null>(null);
  const [form, setForm] = useState({
    car_id: '',
    title: '',
    appointment_date: getTodayDateInput(),
    appointment_time: '09:00',
    location: '',
    status: 'scheduled' as AppointmentStatus,
  });

  const stats = useMemo(() => {
    const totalCost = repairs.reduce((sum, item) => sum + Number(item.cost || 0), 0);
    const activeRepairs = repairs.filter((r) => r.status !== 'completed').length;
    const upcomingCount = appointments.filter((a) => a.status === 'scheduled').length;
    return { totalCost, activeRepairs, upcomingCount };
  }, [repairs, appointments]);

  const expirationAlerts = useMemo<ExpiryAlert[]>(() => {
    const alerts: ExpiryAlert[] = [];
    cars.forEach((car) => {
      const taxDays = getDaysUntil(car.tax_expiry_date);
      if (taxDays !== null && taxDays <= 30 && car.tax_expiry_date) {
        alerts.push({ car, type: 'tax', daysLeft: taxDays, date: car.tax_expiry_date });
      }
      const insDays = getDaysUntil(car.insurance_expiry_date);
      if (insDays !== null && insDays <= 30 && car.insurance_expiry_date) {
        alerts.push({ car, type: 'insurance', daysLeft: insDays, date: car.insurance_expiry_date });
      }
    });
    return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [cars]);

  const upcomingAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'scheduled').slice(0, 5),
    [appointments],
  );
  const recentRepairs = useMemo(() => repairs.slice(0, 5), [repairs]);

  const openAppointmentModal = () => {
    if (!cars.length) {
      toast.error('เพิ่มรถยนต์อย่างน้อย 1 คันก่อนสร้างนัดหมาย');
      navigate('/my-cars');
      return;
    }
    setForm({
      car_id: cars[0].id,
      title: '',
      appointment_date: getTodayDateInput(),
      appointment_time: '09:00',
      location: '',
      status: 'scheduled',
    });
    setIsAppointmentModalOpen(true);
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.car_id || !form.title.trim() || !form.appointment_date) {
      toast.error('กรุณากรอกข้อมูลที่จำเป็นให้ครบ');
      return;
    }

    try {
      const dateTime = `${form.appointment_date}T${form.appointment_time || '09:00'}:00`;
      await createAppointmentMutation.mutateAsync({
        car_id: form.car_id,
        title: form.title.trim(),
        appointment_date: dateTime,
        location: form.location.trim() || null,
        status: form.status,
      });
      toast.success('สร้างนัดหมายเรียบร้อยแล้ว');
      setIsAppointmentModalOpen(false);
    } catch {
      toast.error('สร้างนัดหมายไม่สำเร็จ กรุณาลองใหม่');
    }
  };

  const handleConfirmDeleteAppointment = async () => {
    if (!deleteApptId) return;
    try {
      await deleteAppointmentMutation.mutateAsync(deleteApptId);
      toast.success('ลบนัดหมายเรียบร้อยแล้ว');
      setDeleteApptId(null);
    } catch {
      toast.error('ไม่สามารถลบนัดหมายได้');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-24 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-[fadeIn_0.3s_ease-out]">
      {/* Greeting Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-700 text-white p-6 sm:p-8 shadow-xl shadow-primary-900/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-8 -bottom-14 w-44 h-44 rounded-full bg-sky-400/20 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-primary-100 text-xs sm:text-sm font-medium">สวัสดีวันนี้นะครับ 👋</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              คุณ{displayName}
            </h1>
            <p className="text-primary-100/90 text-sm mt-1.5 max-w-xl">
              {cars.length === 0
                ? 'เริ่มต้นด้วยการเพิ่มรถยนต์คันแรกของคุณ เพื่อติดตามการซ่อมและวันหมดอายุภาษีได้ง่ายขึ้น'
                : `คุณมีรถที่ดูแลอยู่ ${cars.length} คัน${
                    expirationAlerts.length > 0
                      ? ` และมี ${expirationAlerts.length} รายการใกล้หมดอายุ`
                      : ' ทุกอย่างอยู่ในสภาพพร้อมใช้งาน'
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/repairs', { state: { openCreateModal: true } })}
              className="h-11 px-5 rounded-2xl bg-white text-primary-700 hover:bg-primary-50 font-semibold text-sm inline-flex items-center gap-2 shadow-sm transition-all active:scale-95"
            >
              <Plus size={18} />
              <span>บันทึกการซ่อม</span>
            </button>
            <button
              type="button"
              onClick={openAppointmentModal}
              className="h-11 px-5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm font-semibold text-sm inline-flex items-center gap-2 transition-all active:scale-95"
            >
              <CalendarPlus size={18} />
              <span>นัดหมายใหม่</span>
            </button>
          </div>
        </div>
      </section>

      {/* Expiry Alert Banner */}
      {expirationAlerts.length > 0 ? (
        <section className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-500/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300 font-bold text-sm">
            <ShieldAlert size={19} className="shrink-0" />
            <span>แจ้งเตือนภาษี / ประกันภัย ({expirationAlerts.length} รายการ)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {expirationAlerts.slice(0, 4).map((alert) => {
              const expired = alert.daysLeft < 0;
              return (
                <button
                  key={`${alert.car.id}-${alert.type}`}
                  type="button"
                  onClick={() => navigate(`/my-cars/${alert.car.id}`)}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-amber-200/70 dark:border-amber-500/20 hover:border-amber-400 text-left transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        expired
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
                          : 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'
                      }`}
                    >
                      <AlertTriangle size={17} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {alert.type === 'tax' ? 'ภาษี/พ.ร.บ.' : 'ประกันภัย'} — {alert.car.brand}{' '}
                        {alert.car.model}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ทะเบียน {alert.car.plate_number} • ครบกำหนด {formatThaiDate(alert.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      expired
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {expired ? `เลย ${Math.abs(alert.daysLeft)} วัน` : `อีก ${alert.daysLeft} วัน`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <StatCard
          icon={CarFront}
          label="รถทั้งหมด"
          value={`${cars.length} คัน`}
          helper="จัดการข้อมูลในโรงรถ"
          tone="blue"
        />
        <StatCard
          icon={Banknote}
          label="ค่าซ่อมบำรุงรวม"
          value={formatCurrency(stats.totalCost)}
          helper={`จาก ${repairs.length} รายการบันทึก`}
          tone="emerald"
        />
        <StatCard
          icon={Calendar}
          label="นัดหมายที่กำลังจะถึง"
          value={`${stats.upcomingCount} รายการ`}
          helper="สถานะนัดหมายไว้"
          tone="violet"
        />
        <StatCard
          icon={Clock}
          label="รอ/กำลังดำเนินการ"
          value={`${stats.activeRepairs} รายการ`}
          helper="รายการซ่อมที่ยังไม่ปิดงาน"
          tone="amber"
        />
      </section>

      {/* My Garage Preview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">โรงรถของฉัน</h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              กดเลือกรถเพื่อดูประวัติซ่อม ค่าน้ำมัน และเอกสารประจำรถ
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/my-cars')}
            className="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1"
          >
            ดูทั้งหมด
            <ChevronRight size={16} />
          </button>
        </div>

        {cars.length === 0 ? (
          <EmptyState
            icon={CarFront}
            title="ยังไม่มีรถยนต์ในระบบ"
            description="เพิ่มรถยนต์คันแรกของคุณเพื่อเริ่มบันทึกประวัติการดูแลและตั้งแจ้งเตือน"
            actionLabel="เพิ่มรถยนต์คันแรก"
            onAction={() => navigate('/my-cars')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cars.slice(0, 3).map((car) => (
              <button
                key={car.id}
                type="button"
                onClick={() => navigate(`/my-cars/${car.id}`)}
                className="group text-left bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md hover:border-primary-300 dark:hover:border-primary-500/40 transition-all"
              >
                <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                  <img
                    src={car.image_url || DEFAULT_CAR_IMAGE}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/70 text-white text-xs font-semibold backdrop-blur-sm">
                    {car.plate_number}
                  </span>
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 dark:text-white truncate">
                      {car.brand} {car.model}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {car.year ? `ปี ${car.year} • ` : ''}ไมล์ {formatMileage(car.mileage)}
                    </p>
                  </div>
                  <ArrowRight
                    size={18}
                    className="text-slate-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 group-hover:translate-x-1 transition-all shrink-0"
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Two-Column Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <div className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar size={19} className="text-violet-500" />
              นัดหมายที่กำลังจะถึง
            </h2>
            <button
              type="button"
              onClick={() => navigate('/appointments')}
              className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
            >
              ดูปฏิทิน
            </button>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                ยังไม่มีนัดหมายที่กำลังจะถึง
              </p>
              <button
                type="button"
                onClick={openAppointmentModal}
                className="mt-3 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
              >
                + เพิ่มนัดหมายใหม่
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {appt.title}
                      </p>
                      <AppointmentStatusBadge status={appt.status} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {appt.cars
                        ? `${appt.cars.brand} ${appt.cars.model} (${appt.cars.plate_number})`
                        : 'ไม่ระบุรถ'}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} />
                        {formatThaiDate(appt.appointment_date)}
                      </span>
                      {appt.location ? (
                        <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                          <MapPin size={12} />
                          {appt.location}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteApptId(appt.id)}
                    aria-label="ลบนัดหมาย"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Repairs */}
        <div className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Wrench size={19} className="text-primary-500" />
              ประวัติการซ่อมล่าสุด
            </h2>
            <button
              type="button"
              onClick={() => navigate('/repairs')}
              className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
            >
              ดูทั้งหมด
            </button>
          </div>

          {recentRepairs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                ยังไม่มีประวัติการซ่อมบำรุง
              </p>
              <button
                type="button"
                onClick={() => navigate('/repairs', { state: { openCreateModal: true } })}
                className="mt-3 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
              >
                + บันทึกการซ่อมครั้งแรก
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentRepairs.map((repair) => {
                const parsed = parseRepairFields(repair);
                const catMeta = getRepairCategoryMeta(parsed.category);
                const CatIcon = catMeta.icon;

                return (
                  <div
                    key={repair.id}
                    onClick={() => navigate('/repairs')}
                    className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${catMeta.bgClass} ${catMeta.textClass}`}
                      >
                        <CatIcon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {repair.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {repair.cars ? `${repair.cars.brand} ${repair.cars.model}` : 'ไม่ระบุรถ'} •{' '}
                          {formatThaiDate(repair.repair_date)}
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
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Quick Create Appointment Modal */}
      <Modal
        isOpen={isAppointmentModalOpen}
        onClose={() => setIsAppointmentModalOpen(false)}
        title="สร้างนัดหมายใหม่"
        subtitle="นัดเข้าศูนย์ ตรวจเช็กระยะ หรือต่อภาษี"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsAppointmentModalOpen(false)}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="dashboard-appt-form"
              disabled={createAppointmentMutation.isPending}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-md shadow-primary-500/20 disabled:opacity-50"
            >
              {createAppointmentMutation.isPending ? 'กำลังบันทึก...' : 'บันทึกนัดหมาย'}
            </button>
          </div>
        }
      >
        <form id="dashboard-appt-form" onSubmit={(e) => void handleCreateAppointment(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              เลือกรถยนต์ *
            </label>
            <select
              value={form.car_id}
              onChange={(e) => setForm((f) => ({ ...f, car_id: e.target.value }))}
              required
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            >
              {cars.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.brand} {car.model} ({car.plate_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              หัวข้อนัดหมาย *
            </label>
            <input
              type="text"
              required
              placeholder="เช่น เช็กระยะ 40,000 กม., เปลี่ยนยาง"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                วันที่ *
              </label>
              <input
                type="date"
                required
                value={form.appointment_date}
                onChange={(e) => setForm((f) => ({ ...f, appointment_date: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                เวลา
              </label>
              <input
                type="time"
                value={form.appointment_time}
                onChange={(e) => setForm((f) => ({ ...f, appointment_time: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              สถานที่ / ศูนย์บริการ
            </label>
            <input
              type="text"
              placeholder="เช่น ศูนย์บริการใกล้บ้าน"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteApptId)}
        onClose={() => setDeleteApptId(null)}
        onConfirm={() => void handleConfirmDeleteAppointment()}
        title="ยืนยันการลบนัดหมาย"
        description="คุณต้องการลบรายการนัดหมายนี้ใช่หรือไม่? การลบไม่สามารถย้อนกลับได้"
        isLoading={deleteAppointmentMutation.isPending}
      />
    </div>
  );
}

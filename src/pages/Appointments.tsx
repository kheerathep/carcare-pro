import { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { th } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { AppointmentStatusBadge } from '../components/ui/StatusBadge';
import {
  useAppointments,
  useCars,
  useCreateAppointment,
  useDeleteAppointment,
  useUpdateAppointment,
} from '../hooks/useCarCareData';
import type { Appointment, AppointmentStatus } from '../types/database';
import { formatThaiDate, getTodayDateInput } from '../utils/formatters';

const WEEK_DAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export default function Appointments() {
  const navigate = useNavigate();
  const { data: cars = [] } = useCars();
  const { data: appointments = [], isLoading } = useAppointments();
  const createAppointment = useCreateAppointment();
  const updateAppointment = useUpdateAppointment();
  const deleteAppointment = useDeleteAppointment();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  const [form, setForm] = useState({
    car_id: '',
    title: '',
    appointment_date: getTodayDateInput(),
    appointment_time: '09:00',
    location: '',
    status: 'scheduled' as AppointmentStatus,
  });

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 0 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [currentDate]);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    appointments.forEach((appt) => {
      const key = appt.appointment_date.slice(0, 10);
      const list = map.get(key) || [];
      list.push(appt);
      map.set(key, list);
    });
    return map;
  }, [appointments]);

  const displayedAppointments = useMemo(() => {
    if (selectedDay) {
      const key = format(selectedDay, 'yyyy-MM-dd');
      return appointmentsByDate.get(key) || [];
    }
    return appointments.filter((a) => a.status === 'scheduled');
  }, [selectedDay, appointmentsByDate, appointments]);

  const openCreateModal = (date?: Date) => {
    if (!cars.length) {
      toast.error('กรุณาเพิ่มรถยนต์ก่อนสร้างนัดหมาย');
      navigate('/my-cars');
      return;
    }
    setEditingAppt(null);
    setForm({
      car_id: cars[0].id,
      title: '',
      appointment_date: date ? format(date, 'yyyy-MM-dd') : getTodayDateInput(),
      appointment_time: '09:00',
      location: '',
      status: 'scheduled',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (appt: Appointment) => {
    setEditingAppt(appt);
    const [datePart, timePart] = appt.appointment_date.includes('T')
      ? appt.appointment_date.split('T')
      : [appt.appointment_date.slice(0, 10), '09:00'];
    setForm({
      car_id: appt.car_id,
      title: appt.title,
      appointment_date: datePart,
      appointment_time: timePart ? timePart.slice(0, 5) : '09:00',
      location: appt.location || '',
      status: appt.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.car_id || !form.title.trim() || !form.appointment_date) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    try {
      const formattedDate = `${form.appointment_date}T${form.appointment_time || '09:00'}:00`;
      const payload = {
        car_id: form.car_id,
        title: form.title.trim(),
        appointment_date: formattedDate,
        location: form.location.trim() || null,
        status: form.status,
      };
      if (editingAppt) {
        await updateAppointment.mutateAsync({ appointmentId: editingAppt.id, payload });
        toast.success('อัปเดตนัดหมายเรียบร้อย');
      } else {
        await createAppointment.mutateAsync(payload);
        toast.success('สร้างนัดหมายเรียบร้อย');
      }
      setIsModalOpen(false);
    } catch {
      toast.error('ไม่สามารถบันทึกนัดหมายได้');
    }
  };

  const handleMarkCompleted = async (appt: Appointment) => {
    try {
      await updateAppointment.mutateAsync({
        appointmentId: appt.id,
        payload: { status: 'completed' },
      });
      toast.success('ทำเครื่องหมายเสร็จแล้ว');
    } catch {
      toast.error('อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAppointment.mutateAsync(deleteTarget.id);
      toast.success('ลบนัดหมายเรียบร้อย');
      setDeleteTarget(null);
    } catch {
      toast.error('ไม่สามารถลบนัดหมายได้');
    }
  };

  const isSaving = createAppointment.isPending || updateAppointment.isPending;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            ตารางนัดหมาย
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            คลิกวันที่บนปฏิทินเพื่อดูหรือสร้างนัดหมายประจำวัน
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(selectedDay ?? undefined)}
          className="h-10 px-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-primary-500/20"
        >
          <Plus size={17} />
          เพิ่มนัดหมาย
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-6">
        {/* Calendar Card */}
        <section className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {format(currentDate, 'MMMM yyyy', { locale: th })}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCurrentDate(new Date());
                  setSelectedDay(null);
                }}
                className="h-9 px-3 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                วันนี้
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                aria-label="เดือนก่อนหน้า"
                className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                aria-label="เดือนถัดไป"
                className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEK_DAYS.map((d) => (
              <div
                key={d}
                className="text-center text-xs font-semibold text-slate-400 dark:text-slate-500 py-1"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarDays.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const dayAppts = appointmentsByDate.get(key) || [];
              const inMonth = isSameMonth(day, currentDate);
              const isToday = isSameDay(day, new Date());
              const isSelected = selectedDay ? isSameDay(day, selectedDay) : false;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setSelectedDay((prev) => (prev && isSameDay(prev, day) ? null : day))
                  }
                  className={`min-h-[56px] sm:min-h-[76px] p-1.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/15 ring-2 ring-primary-500/20'
                      : isToday
                        ? 'border-primary-300 dark:border-primary-500/40 bg-primary-50/40 dark:bg-primary-500/[0.06]'
                        : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  } ${!inMonth ? 'opacity-40' : ''}`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center ${
                      isToday
                        ? 'bg-primary-600 text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {format(day, 'd')}
                  </span>

                  {dayAppts.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {dayAppts.slice(0, 3).map((a) => (
                        <span
                          key={a.id}
                          className={`h-1.5 flex-1 min-w-[6px] rounded-full ${
                            a.status === 'completed'
                              ? 'bg-emerald-500'
                              : a.status === 'cancelled'
                                ? 'bg-rose-400'
                                : 'bg-primary-500'
                          }`}
                        />
                      ))}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Panel: Selected Day or Upcoming */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {selectedDay
                ? `นัดหมายวันที่ ${formatThaiDate(format(selectedDay, 'yyyy-MM-dd'))}`
                : `นัดหมายที่กำลังจะถึง (${displayedAppointments.length})`}
            </h2>
            {selectedDay ? (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
              >
                ดูทั้งหมด
              </button>
            ) : null}
          </div>

          {isLoading ? (
            <div className="h-48 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          ) : displayedAppointments.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title={selectedDay ? 'ไม่มีนัดหมายในวันนี้' : 'ยังไม่มีนัดหมายที่กำลังจะถึง'}
              description="เพิ่มนัดหมายเช็กระยะ ต่อภาษี หรือเข้าศูนย์เพื่อให้ไม่พลาดวันสำคัญ"
              actionLabel="เพิ่มนัดหมาย"
              onAction={() => openCreateModal(selectedDay ?? undefined)}
            />
          ) : (
            <div className="space-y-3">
              {displayedAppointments.map((appt) => {
                const timeText = appt.appointment_date.includes('T')
                  ? appt.appointment_date.split('T')[1]?.slice(0, 5)
                  : null;
                return (
                  <div
                    key={appt.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {appt.title}
                          </h3>
                          <AppointmentStatusBadge status={appt.status} />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {appt.cars
                            ? `${appt.cars.brand} ${appt.cars.model} (${appt.cars.plate_number})`
                            : 'ไม่ระบุรถ'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <CalendarIcon size={13} />
                        {formatThaiDate(appt.appointment_date)}
                      </span>
                      {timeText ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock size={13} />
                          {timeText} น.
                        </span>
                      ) : null}
                      {appt.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} />
                          {appt.location}
                        </span>
                      ) : null}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                      {appt.status === 'scheduled' ? (
                        <button
                          type="button"
                          onClick={() => void handleMarkCompleted(appt)}
                          className="h-8 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 size={13} />
                          เสร็จแล้ว
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => openEditModal(appt)}
                        className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 ml-auto"
                      >
                        <Edit3 size={13} />
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(appt)}
                        aria-label="ลบนัดหมาย"
                        className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAppt ? 'แก้ไขนัดหมาย' : 'เพิ่มนัดหมายใหม่'}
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
              form="appt-form"
              disabled={isSaving}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกนัดหมาย'}
            </button>
          </div>
        }
      >
        <form id="appt-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              รถยนต์ *
            </label>
            <select
              required
              value={form.car_id}
              onChange={(e) => setForm((f) => ({ ...f, car_id: e.target.value }))}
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
              placeholder="เช่น เข้าศูนย์เช็กระยะ 30,000 กม."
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
              placeholder="เช่น ศูนย์บริการพระราม 9"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              สถานะ
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as AppointmentStatus }))
              }
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            >
              <option value="scheduled">นัดหมายไว้</option>
              <option value="completed">เสร็จแล้ว</option>
              <option value="cancelled">ยกเลิก</option>
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="ยืนยันการลบนัดหมาย"
        description={deleteTarget ? `ต้องการลบนัดหมาย "${deleteTarget.title}" ใช่หรือไม่?` : ''}
        isLoading={deleteAppointment.isPending}
      />
    </div>
  );
}

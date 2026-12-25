import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CarFront,
  Edit3,
  Eye,
  Gauge,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import {
  useCars,
  useCreateCar,
  useDeleteCar,
  useRepairs,
  useUpdateCar,
} from '../hooks/useCarCareData';
import { uploadToBucket } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import type { Car, Repair } from '../types/database';
import {
  DEFAULT_CAR_IMAGE,
  formatMileage,
  getDaysUntil,
} from '../utils/formatters';

type StatusFilter = 'all' | 'normal' | 'warning' | 'repairing';

type CarFormState = {
  brand: string;
  model: string;
  plate_number: string;
  year: string;
  color: string;
  mileage: string;
  image_url: string;
  tax_expiry_date: string;
  insurance_expiry_date: string;
  insurance_company: string;
};

const emptyForm: CarFormState = {
  brand: '',
  model: '',
  plate_number: '',
  year: String(new Date().getFullYear()),
  color: '',
  mileage: '',
  image_url: '',
  tax_expiry_date: '',
  insurance_expiry_date: '',
  insurance_company: '',
};

function getCarHealth(car: Car, repairs: Repair[]) {
  const isRepairing = repairs.some(
    (r) => r.car_id === car.id && (r.status === 'in_progress' || r.status === 'pending'),
  );
  if (isRepairing) {
    return { tone: 'repairing' as const, label: 'กำลังซ่อม', variant: 'info' as const };
  }
  if ((car.mileage ?? 0) >= 80000) {
    return { tone: 'warning' as const, label: 'ควรเช็กระยะ', variant: 'warning' as const };
  }
  return { tone: 'normal' as const, label: 'สถานะปกติ', variant: 'success' as const };
}

export default function MyCars() {
  const userId = useAuthStore((state) => state.session?.user?.id);
  const navigate = useNavigate();

  const { data: cars = [], isLoading } = useCars();
  const { data: repairs = [] } = useRepairs();
  const createCarMutation = useCreateCar();
  const updateCarMutation = useUpdateCar();
  const deleteCarMutation = useDeleteCar();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Car | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [form, setForm] = useState<CarFormState>(emptyForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => {
    return cars.reduce(
      (acc, car) => {
        const health = getCarHealth(car, repairs);
        acc[health.tone] += 1;
        return acc;
      },
      { normal: 0, warning: 0, repairing: 0 },
    );
  }, [cars, repairs]);

  const filteredCars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cars.filter((car) => {
      const health = getCarHealth(car, repairs);
      if (statusFilter !== 'all' && health.tone !== statusFilter) return false;
      if (!q) return true;
      return [car.brand, car.model, car.plate_number, car.color]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [cars, repairs, searchQuery, statusFilter]);

  const openCreateModal = () => {
    setEditingCar(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsModalOpen(true);
  };

  const openEditModal = (car: Car) => {
    setEditingCar(car);
    setForm({
      brand: car.brand,
      model: car.model,
      plate_number: car.plate_number,
      year: car.year ? String(car.year) : '',
      color: car.color || '',
      mileage: car.mileage ? String(car.mileage) : '',
      image_url: car.image_url || '',
      tax_expiry_date: car.tax_expiry_date || '',
      insurance_expiry_date: car.insurance_expiry_date || '',
      insurance_company: car.insurance_company || '',
    });
    setSelectedFile(null);
    setPreviewUrl(car.image_url || null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCar(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('ขนาดไฟล์ต้องไม่เกิน 10MB');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!form.brand.trim() || !form.model.trim() || !form.plate_number.trim()) {
      toast.error('กรุณากรอกยี่ห้อ รุ่น และทะเบียนรถ');
      return;
    }

    try {
      setIsUploading(true);
      let imageUrl = form.image_url || null;

      if (selectedFile) {
        imageUrl = await uploadToBucket('car-images', userId, selectedFile, {
          maxSizeMB: 0.7,
          maxWidthOrHeight: 1400,
        });
      }

      const payload = {
        brand: form.brand.trim(),
        model: form.model.trim(),
        plate_number: form.plate_number.trim(),
        year: form.year ? Number(form.year) : null,
        color: form.color.trim() || null,
        mileage: form.mileage ? Number(form.mileage) : null,
        image_url: imageUrl,
        tax_expiry_date: form.tax_expiry_date || null,
        insurance_expiry_date: form.insurance_expiry_date || null,
        insurance_company: form.insurance_company.trim() || null,
      };

      if (editingCar) {
        await updateCarMutation.mutateAsync({ carId: editingCar.id, payload });
        toast.success('อัปเดตข้อมูลรถเรียบร้อยแล้ว');
      } else {
        await createCarMutation.mutateAsync(payload);
        toast.success('เพิ่มรถยนต์ใหม่เรียบร้อยแล้ว');
      }
      closeModal();
    } catch (error) {
      console.error(error);
      toast.error('บันทึกข้อมูลรถไม่สำเร็จ');
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCarMutation.mutateAsync(deleteTarget.id);
      toast.success('ลบรถยนต์เรียบร้อยแล้ว');
      setDeleteTarget(null);
    } catch {
      toast.error('ไม่สามารถลบรถยนต์ได้');
    }
  };

  const isSaving = isUploading || createCarMutation.isPending || updateCarMutation.isPending;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            รถของฉัน ({cars.length})
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            จัดการข้อมูลรถ เลขไมล์ วันหมดอายุภาษี และประกันภัย
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-11 px-5 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-primary-500/25 transition-all active:scale-95"
        >
          <Plus size={18} />
          <span>เพิ่มรถยนต์</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหายี่ห้อ รุ่น หรือทะเบียนรถ..."
            className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0 custom-scrollbar">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${cars.length})` },
              { id: 'normal', label: `ปกติ (${counts.normal})` },
              { id: 'warning', label: `ควรเช็กระยะ (${counts.warning})` },
              { id: 'repairing', label: `กำลังซ่อม (${counts.repairing})` },
            ] as { id: StatusFilter; label: string }[]
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setStatusFilter(chip.id)}
              className={`px-3.5 h-9 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                statusFilter === chip.id
                  ? 'bg-slate-900 text-white dark:bg-primary-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-80 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          ))}
        </div>
      ) : filteredCars.length === 0 ? (
        <EmptyState
          icon={CarFront}
          title={cars.length === 0 ? 'ยังไม่มีรถยนต์ในโรงรถของคุณ' : 'ไม่พบรถยนต์ที่ค้นหา'}
          description={
            cars.length === 0
              ? 'เพิ่มข้อมูลรถคันแรกเพื่อเริ่มบันทึกการซ่อม เติมน้ำมัน และแจ้งเตือนสำคัญ'
              : 'ลองเปลี่ยนคำค้นหาหรือตัวกรองสถานะใหม่อีกครั้ง'
          }
          actionLabel={cars.length === 0 ? 'เพิ่มรถยนต์คันแรก' : undefined}
          onAction={cars.length === 0 ? openCreateModal : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCars.map((car) => {
            const health = getCarHealth(car, repairs);
            const taxDays = getDaysUntil(car.tax_expiry_date);
            const insDays = getDaysUntil(car.insurance_expiry_date);
            const hasExpiryAlert =
              (taxDays !== null && taxDays <= 30) || (insDays !== null && insDays <= 30);

            return (
              <div
                key={car.id}
                className="group bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-lg hover:border-primary-300 dark:hover:border-primary-500/40 transition-all flex flex-col"
              >
                <div
                  onClick={() => navigate(`/my-cars/${car.id}`)}
                  className="aspect-[16/10] bg-slate-100 dark:bg-slate-800 relative overflow-hidden cursor-pointer"
                >
                  <img
                    src={car.image_url || DEFAULT_CAR_IMAGE}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    <StatusBadge label={health.label} variant={health.variant} />
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <span className="px-3 py-1 rounded-xl bg-slate-950/75 text-white text-xs font-bold backdrop-blur-sm">
                      {car.plate_number}
                    </span>
                    {car.year ? (
                      <span className="px-2.5 py-1 rounded-lg bg-white/90 text-slate-900 text-xs font-semibold">
                        ปี {car.year}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                      {car.brand} {car.model}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Gauge size={14} className="text-primary-500" />
                        {formatMileage(car.mileage)}
                      </span>
                      {car.color ? <span>สี: {car.color}</span> : null}
                    </div>
                  </div>

                  {hasExpiryAlert ? (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-medium">
                      {taxDays !== null && taxDays < 0 ? (
                        <ShieldAlert size={14} className="text-rose-500 shrink-0" />
                      ) : (
                        <AlertTriangle size={14} className="shrink-0" />
                      )}
                      <span className="truncate">
                        ภาษีหรือประกันภัยใกล้หมดอายุ/หมดอายุแล้ว
                      </span>
                    </div>
                  ) : null}

                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/my-cars/${car.id}`)}
                      className="flex-1 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-primary-600 dark:hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Eye size={15} />
                      <span>ดูรายละเอียด</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(car)}
                      aria-label="แก้ไข"
                      className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(car)}
                      aria-label="ลบ"
                      className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-500/30 inline-flex items-center justify-center transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingCar ? 'แก้ไขข้อมูลรถยนต์' : 'เพิ่มรถยนต์ใหม่'}
        subtitle="กรอกรายละเอียดหลักของรถ ระบบจะช่วยบีบอัดรูปให้อัตโนมัติ"
        maxWidthClass="max-w-xl"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="car-form"
              disabled={isSaving}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-md shadow-primary-500/20 disabled:opacity-50"
            >
              {isSaving ? 'กำลังบันทึก...' : editingCar ? 'บันทึกการแก้ไข' : 'เพิ่มรถยนต์'}
            </button>
          </div>
        }
      >
        <form id="car-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {/* Image picker */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-40 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary-400 bg-slate-50 dark:bg-slate-800/60 overflow-hidden flex flex-col items-center justify-center relative group transition-colors"
          >
            {previewUrl ? (
              <>
                <img src={previewUrl} alt="ตัวอย่างรูปรถ" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-2">
                  <Camera size={16} />
                  เปลี่ยนรูปภาพ
                </div>
              </>
            ) : (
              <div className="text-center text-slate-500 dark:text-slate-400">
                <Camera size={28} className="mx-auto mb-2 text-primary-500" />
                <p className="text-sm font-semibold">คลิกเพื่ออัปโหลดรูปรถ</p>
                <p className="text-xs text-slate-400 mt-0.5">รองรับ JPG, PNG, WebP (ไม่บังคับ)</p>
              </div>
            )}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ยี่ห้อรถ *
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Toyota, Honda"
                value={form.brand}
                onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                รุ่นรถ *
              </label>
              <input
                type="text"
                required
                placeholder="เช่น Yaris Cross, Civic"
                value={form.model}
                onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ทะเบียนรถ *
              </label>
              <input
                type="text"
                required
                placeholder="เช่น 1กข 1234 กทม"
                value={form.plate_number}
                onChange={(e) => setForm((f) => ({ ...f, plate_number: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                เลขไมล์ปัจจุบัน (กม.)
              </label>
              <input
                type="number"
                min="0"
                placeholder="เช่น 45000"
                value={form.mileage}
                onChange={(e) => setForm((f) => ({ ...f, mileage: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ปีผลิต (ค.ศ.)
              </label>
              <input
                type="number"
                min="1970"
                max={new Date().getFullYear() + 1}
                placeholder="2023"
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                สีรถ
              </label>
              <input
                type="text"
                placeholder="เช่น ขาวมุก, เทา"
                value={form.color}
                onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
              ภาษีและประกันภัย (ไม่บังคับ)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  วันหมดอายุภาษี/พ.ร.บ.
                </label>
                <input
                  type="date"
                  value={form.tax_expiry_date}
                  onChange={(e) => setForm((f) => ({ ...f, tax_expiry_date: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  วันหมดอายุประกันภัย
                </label>
                <input
                  type="date"
                  value={form.insurance_expiry_date}
                  onChange={(e) => setForm((f) => ({ ...f, insurance_expiry_date: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  บริษัทประกันภัย
                </label>
                <input
                  type="text"
                  placeholder="เช่น วิริยะประกันภัย, กรุงเทพประกันภัย"
                  value={form.insurance_company}
                  onChange={(e) => setForm((f) => ({ ...f, insurance_company: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="ยืนยันการลบรถยนต์"
        description={
          deleteTarget
            ? `คุณต้องการลบ "${deleteTarget.brand} ${deleteTarget.model} (${deleteTarget.plate_number})" และข้อมูลที่เกี่ยวข้องทั้งหมดหรือไม่?`
            : ''
        }
        isLoading={deleteCarMutation.isPending}
      />
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Download,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Store,
  Trash2,
  UploadCloud,
  Wrench,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { RepairStatusBadge } from '../components/ui/StatusBadge';
import {
  useCars,
  useCreateRepair,
  useDeleteRepair,
  useRepairs,
  useUpdateCar,
  useUpdateRepair,
} from '../hooks/useCarCareData';
import { uploadToBucket } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import type { Repair, RepairCategoryId, RepairStatus } from '../types/database';
import {
  formatCurrency,
  formatMileage,
  formatThaiDate,
  getRepairCategoryMeta,
  getTodayDateInput,
  parseRepairFields,
  REPAIR_CATEGORIES,
} from '../utils/formatters';

interface RepairFormState {
  car_id: string;
  category: RepairCategoryId;
  title: string;
  shop_name: string;
  description: string;
  mileage: string;
  cost: string;
  status: RepairStatus;
  repair_date: string;
  receipt_url: string | null;
}

const createInitialForm = (carId = ''): RepairFormState => ({
  car_id: carId,
  category: 'oil',
  title: '',
  shop_name: '',
  description: '',
  mileage: '',
  cost: '',
  status: 'completed',
  repair_date: getTodayDateInput(),
  receipt_url: null,
});

export default function Repairs() {
  const userId = useAuthStore((state) => state.session?.user?.id);
  const location = useLocation();
  const navigate = useNavigate();

  const { data: cars = [] } = useCars();
  const { data: repairs = [], isLoading } = useRepairs();
  const createRepairMutation = useCreateRepair();
  const updateRepairMutation = useUpdateRepair();
  const deleteRepairMutation = useDeleteRepair();
  const updateCarMutation = useUpdateCar();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCarFilter, setSelectedCarFilter] = useState('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');

  const [modalMode, setModalMode] = useState<'create' | 'view' | 'edit' | null>(null);
  const [selectedRepair, setSelectedRepair] = useState<Repair | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Repair | null>(null);
  const [form, setForm] = useState<RepairFormState>(createInitialForm());

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openCreateModal = (carId?: string) => {
    if (!cars.length) {
      toast.error('กรุณาเพิ่มรถยนต์อย่างน้อย 1 คันก่อนบันทึกการซ่อม');
      navigate('/my-cars');
      return;
    }
    setSelectedRepair(null);
    setForm(createInitialForm(carId || cars[0].id));
    setReceiptFile(null);
    setPreviewUrl(null);
    setModalMode('create');
  };

  // Handle quick-action navigation state from Dashboard / CarDetails
  useEffect(() => {
    const state = location.state as { openCreateModal?: boolean; carId?: string } | null;
    if (!state?.openCreateModal) return;
    if (!cars.length) return;

    setSelectedRepair(null);
    setForm(createInitialForm(state.carId || cars[0].id));
    setReceiptFile(null);
    setPreviewUrl(null);
    setModalMode('create');
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, cars, navigate]);

  const openViewModal = (repair: Repair) => {
    setSelectedRepair(repair);
    setModalMode('view');
  };

  const openEditModal = (repair: Repair) => {
    const parsed = parseRepairFields(repair);
    setSelectedRepair(repair);
    setForm({
      car_id: repair.car_id,
      category: parsed.category,
      title: repair.title,
      shop_name: parsed.shopName,
      description: parsed.detail,
      mileage: parsed.mileage ? String(parsed.mileage) : '',
      cost: String(repair.cost ?? ''),
      status: repair.status,
      repair_date: repair.repair_date,
      receipt_url: repair.receipt_url || null,
    });
    setReceiptFile(null);
    setPreviewUrl(repair.receipt_url || null);
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedRepair(null);
    setReceiptFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const filteredRepairs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return repairs.filter((r) => {
      const parsed = parseRepairFields(r);
      if (selectedCarFilter !== 'all' && r.car_id !== selectedCarFilter) return false;
      if (selectedCategoryFilter !== 'all' && parsed.category !== selectedCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return [
        r.title,
        parsed.shopName,
        parsed.detail,
        r.cars?.brand,
        r.cars?.model,
        r.cars?.plate_number,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [repairs, searchQuery, selectedCarFilter, selectedCategoryFilter]);

  const filteredTotal = useMemo(
    () => filteredRepairs.reduce((sum, r) => sum + Number(r.cost || 0), 0),
    [filteredRepairs],
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('ขนาดไฟล์ต้องไม่เกิน 10MB');
      return;
    }
    setReceiptFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!form.car_id || !form.title.trim()) {
      toast.error('กรุณาเลือกรถและกรอกหัวข้อการซ่อม');
      return;
    }

    try {
      setIsUploading(true);
      let receiptUrl = form.receipt_url;

      if (receiptFile) {
        receiptUrl = await uploadToBucket('receipts', userId, receiptFile, {
          maxSizeMB: 0.7,
          maxWidthOrHeight: 1400,
        });
      }

      const mileageNum = form.mileage ? Number(form.mileage) : null;
      const payload = {
        car_id: form.car_id,
        category: form.category,
        title: form.title.trim(),
        shop_name: form.shop_name.trim() || null,
        description: form.description.trim() || null,
        mileage: mileageNum,
        cost: Number(form.cost) || 0,
        status: form.status,
        repair_date: form.repair_date,
        receipt_url: receiptUrl,
      };

      if (modalMode === 'edit' && selectedRepair) {
        await updateRepairMutation.mutateAsync({ repairId: selectedRepair.id, payload });
        toast.success('อัปเดตบันทึกการซ่อมเรียบร้อย');
      } else {
        await createRepairMutation.mutateAsync(payload);
        toast.success('บันทึกการซ่อมเรียบร้อย');
      }

      // Auto-update car mileage if higher
      const car = cars.find((c) => c.id === form.car_id);
      if (car && mileageNum && mileageNum > (car.mileage ?? 0)) {
        await updateCarMutation.mutateAsync({
          carId: car.id,
          payload: { mileage: mileageNum },
        });
      }

      closeModal();
    } catch (error) {
      console.error(error);
      toast.error('บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRepairMutation.mutateAsync(deleteTarget.id);
      toast.success('ลบบันทึกการซ่อมแล้ว');
      setDeleteTarget(null);
      if (selectedRepair?.id === deleteTarget.id) closeModal();
    } catch {
      toast.error('ไม่สามารถลบรายการได้');
    }
  };

  const handleExportCSV = () => {
    if (!filteredRepairs.length) {
      toast.error('ไม่มีข้อมูลให้ส่งออก');
      return;
    }

    const escapeCsv = (val: string | number | null | undefined) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'วันที่ซ่อม',
      'รถยนต์',
      'ทะเบียน',
      'หมวดหมู่',
      'หัวข้อบริการ',
      'ศูนย์บริการ/อู่',
      'เลขไมล์',
      'รายละเอียด',
      'ค่าใช้จ่าย (บาท)',
      'สถานะ',
    ];

    const rows = filteredRepairs.map((r) => {
      const parsed = parseRepairFields(r);
      const cat = getRepairCategoryMeta(parsed.category);
      const statusText =
        r.status === 'completed'
          ? 'เสร็จสิ้น'
          : r.status === 'in_progress'
            ? 'กำลังซ่อม'
            : 'รอดำเนินการ';
      return [
        formatThaiDate(r.repair_date),
        r.cars ? `${r.cars.brand} ${r.cars.model}` : '-',
        r.cars?.plate_number ?? '-',
        cat.label,
        r.title,
        parsed.shopName || '-',
        parsed.mileage ?? '-',
        parsed.detail || '-',
        r.cost,
        statusText,
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `carcare-repairs-${getTodayDateInput()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('ส่งออกไฟล์ CSV เรียบร้อยแล้ว');
  };

  const isSaving =
    isUploading || createRepairMutation.isPending || updateRepairMutation.isPending;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            บันทึกการซ่อมบำรุง
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {filteredRepairs.length} รายการ • ยอดรวม {formatCurrency(filteredTotal)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Download size={16} />
            ส่งออก CSV
          </button>
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="h-10 px-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-md shadow-primary-500/20 transition-all active:scale-95"
          >
            <Plus size={17} />
            บันทึกการซ่อม
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาหัวข้อซ่อม ร้าน/อู่ หรือทะเบียนรถ..."
              className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
            />
          </div>

          <select
            value={selectedCarFilter}
            onChange={(e) => setSelectedCarFilter(e.target.value)}
            className="h-11 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none shadow-sm sm:min-w-[210px]"
          >
            <option value="all">รถยนต์ทั้งหมด</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.brand} {car.model} ({car.plate_number})
              </option>
            ))}
          </select>
        </div>

        {/* Category filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3.5 h-8 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategoryFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-primary-600'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            ทุกหมวดหมู่
          </button>
          {REPAIR_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryFilter(cat.id)}
              className={`px-3.5 h-8 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategoryFilter === cat.id
                  ? 'bg-slate-900 text-white dark:bg-primary-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Repairs List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          ))}
        </div>
      ) : filteredRepairs.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title={repairs.length === 0 ? 'ยังไม่มีบันทึกการซ่อมบำรุง' : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
          description={
            repairs.length === 0
              ? 'เริ่มเก็บประวัติการเปลี่ยนน้ำมันเครื่อง ยาง เบรก และใบเสร็จไว้ในที่เดียว'
              : 'ลองล้างคำค้นหาหรือเลือกหมวดหมู่อื่น'
          }
          actionLabel={repairs.length === 0 ? 'บันทึกการซ่อมครั้งแรก' : undefined}
          onAction={repairs.length === 0 ? () => openCreateModal() : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filteredRepairs.map((repair) => {
            const parsed = parseRepairFields(repair);
            const meta = getRepairCategoryMeta(parsed.category);
            const CatIcon = meta.icon;

            return (
              <div
                key={repair.id}
                onClick={() => openViewModal(repair)}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-primary-300 dark:hover:border-primary-500/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.bgClass} ${meta.textClass}`}
                  >
                    <CatIcon size={20} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {repair.title}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {repair.cars
                        ? `${repair.cars.brand} ${repair.cars.model} (${repair.cars.plate_number})`
                        : 'ไม่ระบุรถ'}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 dark:text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={12} />
                        {formatThaiDate(repair.repair_date)}
                      </span>
                      {parsed.shopName ? (
                        <span className="inline-flex items-center gap-1">
                          <Store size={12} />
                          {parsed.shopName}
                        </span>
                      ) : null}
                      {parsed.mileage ? <span>ไมล์ {formatMileage(parsed.mileage)}</span> : null}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {formatCurrency(repair.cost)}
                  </p>
                  <div className="flex items-center gap-2">
                    <RepairStatusBadge status={repair.status} />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(repair);
                      }}
                      aria-label="แก้ไข"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(repair);
                      }}
                      aria-label="ลบ"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 size={15} />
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
        isOpen={modalMode === 'create' || modalMode === 'edit'}
        onClose={closeModal}
        title={modalMode === 'edit' ? 'แก้ไขบันทึกการซ่อม' : 'บันทึกการซ่อมใหม่'}
        subtitle="เลือกหมวดหมู่และแนบใบเสร็จเพื่อให้ค้นหาย้อนหลังได้ง่าย"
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
              form="repair-form"
              disabled={isSaving}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-md shadow-primary-500/20 disabled:opacity-50"
            >
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
            </button>
          </div>
        }
      >
        <form id="repair-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                วันที่ซ่อม *
              </label>
              <input
                type="date"
                required
                value={form.repair_date}
                onChange={(e) => setForm((f) => ({ ...f, repair_date: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
          </div>

          {/* Category Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              หมวดหมู่
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {REPAIR_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = form.category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
                    className={`p-2 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition-all ${
                      active
                        ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon size={16} />
                    <span className="truncate max-w-full">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              หัวข้อบริการ / รายการซ่อม *
            </label>
            <input
              type="text"
              required
              placeholder="เช่น เปลี่ยนน้ำมันเครื่องสังเคราะห์แท้ 100%"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                ค่าใช้จ่าย (บาท) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder="0"
                value={form.cost}
                onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                เลขไมล์ (กม.)
              </label>
              <input
                type="number"
                min="0"
                placeholder="เช่น 50000"
                value={form.mileage}
                onChange={(e) => setForm((f) => ({ ...f, mileage: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                สถานะ
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as RepairStatus }))}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="completed">เสร็จสิ้น</option>
                <option value="in_progress">กำลังซ่อม</option>
                <option value="pending">รอดำเนินการ</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              ร้าน / ศูนย์บริการ / อู่
            </label>
            <input
              type="text"
              placeholder="เช่น B-Quik, ศูนย์บริการใกล้บ้าน"
              value={form.shop_name}
              onChange={(e) => setForm((f) => ({ ...f, shop_name: e.target.value }))}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              รายละเอียดเพิ่มเติม
            </label>
            <textarea
              rows={3}
              placeholder="จดบันทึกยี่ห้ออะไหล่ ระยะรับประกัน หรือหมายเหตุอื่น ๆ"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none resize-none"
            />
          </div>

          {/* Receipt Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              รูปใบเสร็จ / หลักฐาน (ไม่บังคับ)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            {previewUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                <img src={previewUrl} alt="ตัวอย่างใบเสร็จ" className="w-full max-h-56 object-contain" />
                <button
                  type="button"
                  onClick={() => {
                    setReceiptFile(null);
                    setPreviewUrl(null);
                    setForm((f) => ({ ...f, receipt_url: null }));
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-950/70 text-white hover:bg-rose-600"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary-400 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 flex flex-col items-center gap-1.5 transition-colors"
              >
                <UploadCloud size={24} className="text-primary-500" />
                <span className="text-xs font-semibold">คลิกเพื่อแนบรูปใบเสร็จ</span>
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      <Modal
        isOpen={modalMode === 'view' && Boolean(selectedRepair)}
        onClose={closeModal}
        title="รายละเอียดการซ่อม"
        footer={
          selectedRepair ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedRepair)}
                className="h-11 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Trash2 size={16} />
                ลบ
              </button>
              <button
                type="button"
                onClick={() => openEditModal(selectedRepair)}
                className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Edit3 size={16} />
                แก้ไขรายการ
              </button>
            </div>
          ) : null
        }
      >
        {selectedRepair
          ? (() => {
              const parsed = parseRepairFields(selectedRepair);
              const meta = getRepairCategoryMeta(parsed.category);
              const CatIcon = meta.icon;
              return (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center ${meta.bgClass} ${meta.textClass}`}
                      >
                        <CatIcon size={22} />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          {selectedRepair.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{meta.label}</p>
                      </div>
                    </div>
                    <RepairStatusBadge status={selectedRepair.status} />
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">รถยนต์</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {selectedRepair.cars
                          ? `${selectedRepair.cars.brand} ${selectedRepair.cars.model} (${selectedRepair.cars.plate_number})`
                          : '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">วันที่ซ่อม</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatThaiDate(selectedRepair.repair_date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">ค่าใช้จ่าย</span>
                      <span className="font-bold text-primary-600 dark:text-primary-400">
                        {formatCurrency(selectedRepair.cost)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">ร้าน / อู่</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {parsed.shopName || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">เลขไมล์</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {parsed.mileage ? formatMileage(parsed.mileage) : '-'}
                      </span>
                    </div>
                  </div>

                  {parsed.detail ? (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        รายละเอียดเพิ่มเติม
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                        {parsed.detail}
                      </p>
                    </div>
                  ) : null}

                  {selectedRepair.receipt_url ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          รูปใบเสร็จ
                        </p>
                        <a
                          href={selectedRepair.receipt_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-primary-600 dark:text-primary-400 inline-flex items-center gap-1 hover:underline"
                        >
                          เปิดรูปเต็ม
                          <ExternalLink size={12} />
                        </a>
                      </div>
                      <img
                        src={selectedRepair.receipt_url}
                        alt="ใบเสร็จ"
                        className="w-full max-h-64 object-contain rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                      />
                    </div>
                  ) : null}
                </div>
              );
            })()
          : null}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="ยืนยันการลบบันทึก"
        description={
          deleteTarget
            ? `คุณต้องการลบรายการซ่อม "${deleteTarget.title}" ใช่หรือไม่?`
            : ''
        }
        isLoading={deleteRepairMutation.isPending}
      />
    </div>
  );
}

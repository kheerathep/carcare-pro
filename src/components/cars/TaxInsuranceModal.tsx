import { useState } from 'react';
import toast from 'react-hot-toast';
import { useUpdateCar } from '../../hooks/useCarCareData';
import type { Car } from '../../types/database';
import Modal from '../ui/Modal';

interface TaxInsuranceModalProps {
  isOpen: boolean;
  onClose: () => void;
  car: Car;
}

function TaxInsuranceForm({ car, onClose }: { car: Car; onClose: () => void }) {
  const updateCar = useUpdateCar();
  const [form, setForm] = useState({
    tax_expiry_date: car.tax_expiry_date || '',
    insurance_expiry_date: car.insurance_expiry_date || '',
    insurance_company: car.insurance_company || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateCar.mutateAsync({
        carId: car.id,
        payload: {
          tax_expiry_date: form.tax_expiry_date || null,
          insurance_expiry_date: form.insurance_expiry_date || null,
          insurance_company: form.insurance_company.trim() || null,
        },
      });
      toast.success('อัปเดตข้อมูลภาษีและประกันเรียบร้อย');
      onClose();
    } catch {
      toast.error('บันทึกข้อมูลไม่สำเร็จ');
    }
  };

  return (
    <form id="tax-ins-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
          วันหมดอายุภาษี / พ.ร.บ.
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
      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
          บริษัทประกันภัย
        </label>
        <input
          type="text"
          placeholder="เช่น วิริยะประกันภัย, เมืองไทยประกันภัย"
          value={form.insurance_company}
          onChange={(e) => setForm((f) => ({ ...f, insurance_company: e.target.value }))}
          className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
        />
      </div>
      <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          disabled={updateCar.isPending}
          className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-50"
        >
          {updateCar.isPending ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
        </button>
      </div>
    </form>
  );
}

export default function TaxInsuranceModal({ isOpen, onClose, car }: TaxInsuranceModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ภาษี พ.ร.บ. และประกันภัย"
      subtitle={`${car.brand} ${car.model} (${car.plate_number})`}
    >
      {isOpen ? (
        <TaxInsuranceForm
          key={`${car.id}-${car.tax_expiry_date ?? ''}-${car.insurance_expiry_date ?? ''}-${car.insurance_company ?? ''}`}
          car={car}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

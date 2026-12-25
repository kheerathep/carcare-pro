import { useState } from 'react';
import { CarFront, FileText, Fuel, Wrench } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import CarFuelTab from '../components/cars/CarFuelTab';
import CarGloveboxTab from '../components/cars/CarGloveboxTab';
import CarHeroCard from '../components/cars/CarHeroCard';
import CarRepairsTab from '../components/cars/CarRepairsTab';
import TaxInsuranceModal from '../components/cars/TaxInsuranceModal';
import EmptyState from '../components/ui/EmptyState';
import {
  useAppointments,
  useCarDetail,
  useCarDocuments,
  useFuelLogs,
  useRepairs,
} from '../hooks/useCarCareData';

type DetailTab = 'repairs' | 'fuel' | 'glovebox';

export default function CarDetails() {
  const { carId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<DetailTab>('repairs');
  const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);

  const { data: car, isLoading } = useCarDetail(carId);
  const { data: repairs = [] } = useRepairs(carId);
  const { data: appointments = [] } = useAppointments(carId);
  const { data: fuelLogs = [] } = useFuelLogs(carId);
  const { data: documents = [] } = useCarDocuments(carId);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-72 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        <div className="h-12 w-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        <div className="h-64 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <EmptyState
          icon={CarFront}
          title="ไม่พบข้อมูลรถยนต์คันนี้"
          description="รายการอาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง"
          actionLabel="กลับไปหน้ารถของฉัน"
          onAction={() => navigate('/my-cars')}
        />
      </div>
    );
  }

  const totalRepairCost = repairs.reduce((sum, r) => sum + Number(r.cost || 0), 0);
  const upcomingApptCount = appointments.filter((a) => a.status === 'scheduled').length;

  const handleAddRepair = () => {
    navigate('/repairs', { state: { openCreateModal: true, carId: car.id } });
  };

  const tabs: { id: DetailTab; label: string; count: number; icon: typeof Wrench }[] = [
    { id: 'repairs', label: 'ประวัติซ่อม & นัดหมาย', count: repairs.length, icon: Wrench },
    { id: 'fuel', label: 'บันทึกน้ำมัน', count: fuelLogs.length, icon: Fuel },
    { id: 'glovebox', label: 'เอกสารประจำรถ', count: documents.length, icon: FileText },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      <CarHeroCard
        car={car}
        totalRepairCost={totalRepairCost}
        repairCount={repairs.length}
        upcomingApptCount={upcomingApptCount}
        onBack={() => navigate('/my-cars')}
        onAddRepair={handleAddRepair}
        onEditTax={() => setIsTaxModalOpen(true)}
      />

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-slate-200/60 dark:bg-slate-900 rounded-2xl w-fit max-w-full overflow-x-auto custom-scrollbar border border-slate-200/60 dark:border-slate-800">
        {tabs.map(({ id, label, count, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-all ${
              activeTab === id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Icon size={16} />
            <span>{label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                activeTab === id
                  ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/20 dark:text-primary-300'
                  : 'bg-slate-300/60 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'repairs' ? (
        <CarRepairsTab
          repairs={repairs}
          appointments={appointments}
          onAddRepair={handleAddRepair}
        />
      ) : activeTab === 'fuel' ? (
        <CarFuelTab car={car} fuelLogs={fuelLogs} />
      ) : (
        <CarGloveboxTab carId={car.id} documents={documents} />
      )}

      <TaxInsuranceModal
        isOpen={isTaxModalOpen}
        onClose={() => setIsTaxModalOpen(false)}
        car={car}
      />
    </div>
  );
}

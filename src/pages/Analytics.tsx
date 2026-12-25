import { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CreditCard,
  Tag,
  Wrench,
} from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';
import StatCard from '../components/ui/StatCard';
import { useCars, useRepairs } from '../hooks/useCarCareData';
import {
  formatCurrency,
  getRepairCategoryMeta,
  parseRepairFields,
} from '../utils/formatters';

const MONTH_LABELS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export default function Analytics() {
  const { data: cars = [] } = useCars();
  const { data: repairs = [], isLoading } = useRepairs();

  const currentBE = new Date().getFullYear() + 543;
  const [selectedYear, setSelectedYear] = useState(String(currentBE));
  const [selectedCar, setSelectedCar] = useState('all');

  const targetAD = Number(selectedYear) - 543;

  const { currentYearRepairs, prevYearRepairs } = useMemo(() => {
    const curr = repairs.filter((r) => {
      const y = new Date(r.repair_date).getFullYear();
      const matchCar = selectedCar === 'all' || r.car_id === selectedCar;
      return y === targetAD && matchCar && r.status === 'completed';
    });
    const prev = repairs.filter((r) => {
      const y = new Date(r.repair_date).getFullYear();
      const matchCar = selectedCar === 'all' || r.car_id === selectedCar;
      return y === targetAD - 1 && matchCar && r.status === 'completed';
    });
    return { currentYearRepairs: curr, prevYearRepairs: prev };
  }, [repairs, targetAD, selectedCar]);

  const totalCost = useMemo(
    () => currentYearRepairs.reduce((s, r) => s + Number(r.cost || 0), 0),
    [currentYearRepairs],
  );
  const prevTotalCost = useMemo(
    () => prevYearRepairs.reduce((s, r) => s + Number(r.cost || 0), 0),
    [prevYearRepairs],
  );
  const avgPerMonth = Math.round(totalCost / 12);
  const yoyPct =
    prevTotalCost > 0 ? Math.round(((totalCost - prevTotalCost) / prevTotalCost) * 100) : null;

  // Monthly bars
  const monthlyData = useMemo(() => {
    const curr = new Array<number>(12).fill(0);
    const prev = new Array<number>(12).fill(0);
    currentYearRepairs.forEach((r) => {
      const m = new Date(r.repair_date).getMonth();
      if (m >= 0 && m < 12) curr[m] += Number(r.cost || 0);
    });
    prevYearRepairs.forEach((r) => {
      const m = new Date(r.repair_date).getMonth();
      if (m >= 0 && m < 12) prev[m] += Number(r.cost || 0);
    });
    const maxVal = Math.max(...curr, ...prev, 1);
    return MONTH_LABELS.map((label, idx) => ({
      label,
      currCost: curr[idx],
      prevCost: prev[idx],
      currPct: curr[idx] > 0 ? Math.max((curr[idx] / maxVal) * 100, 3) : 0,
      prevPct: prev[idx] > 0 ? Math.max((prev[idx] / maxVal) * 100, 3) : 0,
    }));
  }, [currentYearRepairs, prevYearRepairs]);

  // Category Donut Segments (SVG stroke-dasharray with real hex colors)
  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    currentYearRepairs.forEach((r) => {
      const { category } = parseRepairFields(r);
      totals.set(category, (totals.get(category) ?? 0) + Number(r.cost || 0));
    });
    const sorted = Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id, cost]) => {
        const meta = getRepairCategoryMeta(id);
        return {
          id,
          label: meta.label,
          color: meta.color,
          cost,
          pct: totalCost > 0 ? (cost / totalCost) * 100 : 0,
        };
      });

    const circumference = 2 * Math.PI * 64;
    const topSix = sorted.slice(0, 6);
    const segments = topSix.map((item, idx) => {
      const priorPct = topSix.slice(0, idx).reduce((sum, prev) => sum + prev.pct, 0);
      const strokeLength = (item.pct / 100) * circumference;
      const offset = -((priorPct / 100) * circumference);
      return { ...item, strokeLength, offset, circumference };
    });

    return { sorted, segments, topCategory: sorted[0]?.label ?? 'ไม่มีข้อมูล' };
  }, [currentYearRepairs, totalCost]);

  // Vehicle Expense Breakdown
  const vehicleBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; cost: number }>();
    currentYearRepairs.forEach((r) => {
      const car = cars.find((c) => c.id === r.car_id) || r.cars;
      const name = car ? `${car.brand} ${car.model} (${car.plate_number})` : 'ไม่ระบุรถ';
      const existing = map.get(r.car_id) ?? { name, cost: 0 };
      existing.cost += Number(r.cost || 0);
      map.set(r.car_id, existing);
    });
    const sorted = Array.from(map.values()).sort((a, b) => b.cost - a.cost);
    const maxCost = sorted[0]?.cost || 1;
    return sorted.slice(0, 5).map((v) => ({
      ...v,
      pct: Math.round((v.cost / maxCost) * 100),
    }));
  }, [currentYearRepairs, cars]);

  const yearOptions = [0, 1, 2, 3, 4].map((offset) => String(currentBE - offset));
  const barColors = [
    'from-primary-600 to-sky-400',
    'from-emerald-500 to-teal-400',
    'from-amber-500 to-orange-400',
    'from-violet-500 to-purple-400',
    'from-rose-500 to-pink-400',
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            สถิติและวิเคราะห์ค่าใช้จ่าย
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            สรุปจากรายการซ่อมที่มีสถานะเสร็จสิ้น
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="เลือกปี"
            className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none shadow-sm"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                ปี พ.ศ. {y}
              </option>
            ))}
          </select>

          <select
            value={selectedCar}
            onChange={(e) => setSelectedCar(e.target.value)}
            aria-label="เลือกรถยนต์"
            className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none shadow-sm min-w-[200px]"
          >
            <option value="all">รถยนต์ทั้งหมด</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.brand} {car.model} ({car.plate_number})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <StatCard
          icon={CreditCard}
          label={`ค่าใช้จ่ายรวม (${selectedYear})`}
          value={formatCurrency(totalCost)}
          tone="blue"
          badge={
            yoyPct !== null
              ? `${yoyPct > 0 ? '+' : ''}${yoyPct}% เทียบปีก่อน`
              : undefined
          }
          badgePositive={yoyPct !== null ? yoyPct <= 0 : undefined}
        />
        <StatCard
          icon={Calendar}
          label="เฉลี่ยต่อเดือน"
          value={formatCurrency(avgPerMonth)}
          helper="คำนวณตลอด 12 เดือน"
          tone="emerald"
        />
        <StatCard
          icon={Tag}
          label="หมวดค่าใช้จ่ายสูงสุด"
          value={categoryBreakdown.topCategory}
          helper={`${categoryBreakdown.sorted.length} หมวดหมู่`}
          tone="amber"
        />
        <StatCard
          icon={Wrench}
          label="จำนวนครั้งที่ซ่อม"
          value={`${currentYearRepairs.length} ครั้ง`}
          helper="เฉพาะรายการเสร็จสิ้น"
          tone="violet"
        />
      </div>

      {isLoading ? (
        <div className="h-80 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
      ) : currentYearRepairs.length === 0 && prevYearRepairs.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title={`ยังไม่มีข้อมูลค่าใช้จ่ายในปี พ.ศ. ${selectedYear}`}
          description="เมื่อคุณบันทึกรายการซ่อมและตั้งสถานะเป็น 'เสร็จสิ้น' กราฟและสรุปผลจะแสดงที่นี่โดยอัตโนมัติ"
        />
      ) : (
        <>
          {/* Monthly YoY Comparison Bar Chart */}
          <section className="bg-white dark:bg-slate-900/90 p-5 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  เปรียบเทียบค่าใช้จ่ายรายเดือน
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  นำเมาส์ชี้ที่แท่งกราฟเพื่อดูยอดเงินแต่ละเดือน
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-primary-600" />
                  ปี {selectedYear}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <span className="w-3 h-3 rounded-full bg-slate-300 dark:bg-slate-600" />
                  ปี {Number(selectedYear) - 1}
                </span>
              </div>
            </div>

            <div className="h-64 flex items-end gap-1.5 sm:gap-3 overflow-x-auto custom-scrollbar pb-2">
              {monthlyData.map((m) => (
                <div
                  key={m.label}
                  className="flex-1 min-w-[36px] h-full flex flex-col justify-end items-center gap-2 group relative"
                >
                  {/* Hover Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-2 z-20 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] whitespace-nowrap shadow-lg">
                    <p className="font-bold">{m.label}</p>
                    <p className="text-sky-300">
                      {selectedYear}: {formatCurrency(m.currCost)}
                    </p>
                    <p className="text-slate-300">
                      {Number(selectedYear) - 1}: {formatCurrency(m.prevCost)}
                    </p>
                  </div>

                  <div className="w-full flex-1 flex items-end justify-center gap-1 pt-12">
                    <div
                      className="w-2.5 sm:w-4 rounded-t-md bg-slate-200 dark:bg-slate-700 transition-all duration-500"
                      style={{ height: `${m.prevPct}%` }}
                    />
                    <div
                      className="w-2.5 sm:w-4 rounded-t-md bg-primary-600 group-hover:bg-primary-500 transition-all duration-500"
                      style={{ height: `${m.currPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Split: SVG Donut + Top Vehicles */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* SVG Donut Chart */}
            <section className="bg-white dark:bg-slate-900/90 p-5 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-6">
                สัดส่วนค่าใช้จ่ายตามหมวดหมู่
              </h2>

              {categoryBreakdown.segments.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-12">
                  ยังไม่มีข้อมูลหมวดหมู่ในปีนี้
                </p>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-8 justify-center">
                  <div className="relative w-48 h-48 shrink-0">
                    <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                      <circle
                        cx="80"
                        cy="80"
                        r="64"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="22"
                        className="text-slate-100 dark:text-slate-800"
                      />
                      {categoryBreakdown.segments.map((seg) => (
                        <circle
                          key={seg.id}
                          cx="80"
                          cy="80"
                          r="64"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="22"
                          strokeDasharray={`${seg.strokeLength} ${seg.circumference}`}
                          strokeDashoffset={seg.offset}
                          className="transition-all duration-700"
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-[11px] font-medium text-slate-400">ยอดรวม</span>
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {formatCurrency(totalCost, true)}
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-2.5">
                    {categoryBreakdown.segments.map((seg) => (
                      <div
                        key={seg.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                            {seg.label}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {Math.round(seg.pct)}%
                          </span>
                          <span className="text-xs text-slate-400 ml-1.5">
                            {formatCurrency(seg.cost)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Expense by Vehicle */}
            <section className="bg-white dark:bg-slate-900/90 p-5 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-6">
                ค่าใช้จ่ายแยกตามรถยนต์
              </h2>

              {vehicleBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-12">
                  ยังไม่มีข้อมูลค่าใช้จ่ายรถยนต์ในปีนี้
                </p>
              ) : (
                <div className="space-y-5 flex-1 flex flex-col justify-center">
                  {vehicleBreakdown.map((v, idx) => (
                    <div key={v.name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {v.name}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white shrink-0">
                          {formatCurrency(v.cost)}
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${barColors[idx % barColors.length]} transition-all duration-700`}
                          style={{ width: `${v.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

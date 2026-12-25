import { differenceInDays, formatDistanceToNow, startOfDay } from 'date-fns';
import { th } from 'date-fns/locale';
import {
  BatteryCharging,
  CarFront,
  CircleDot,
  ClipboardCheck,
  Disc3,
  Fuel,
  MoreHorizontal,
  Paintbrush,
  Settings2,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Repair, RepairCategoryId } from '../types/database';

export interface RepairCategoryMeta {
  id: RepairCategoryId;
  label: string;
  color: string;
  bgClass: string;
  textClass: string;
  icon: LucideIcon;
}

export const REPAIR_CATEGORIES: RepairCategoryMeta[] = [
  { id: 'engine', label: 'เครื่องยนต์', color: '#2563eb', bgClass: 'bg-blue-50 dark:bg-blue-500/15', textClass: 'text-blue-600 dark:text-blue-400', icon: Wrench },
  { id: 'oil', label: 'น้ำมันเครื่อง', color: '#d97706', bgClass: 'bg-amber-50 dark:bg-amber-500/15', textClass: 'text-amber-600 dark:text-amber-400', icon: Fuel },
  { id: 'tires', label: 'ยาง/ล้อ', color: '#475569', bgClass: 'bg-slate-100 dark:bg-slate-700/50', textClass: 'text-slate-700 dark:text-slate-300', icon: CircleDot },
  { id: 'brakes', label: 'ระบบเบรก', color: '#dc2626', bgClass: 'bg-red-50 dark:bg-red-500/15', textClass: 'text-red-600 dark:text-red-400', icon: Disc3 },
  { id: 'battery', label: 'แบตเตอรี่', color: '#059669', bgClass: 'bg-emerald-50 dark:bg-emerald-500/15', textClass: 'text-emerald-600 dark:text-emerald-400', icon: BatteryCharging },
  { id: 'air', label: 'แอร์รถยนต์', color: '#0891b2', bgClass: 'bg-cyan-50 dark:bg-cyan-500/15', textClass: 'text-cyan-600 dark:text-cyan-400', icon: Wind },
  { id: 'suspension', label: 'ช่วงล่าง', color: '#7c3aed', bgClass: 'bg-violet-50 dark:bg-violet-500/15', textClass: 'text-violet-600 dark:text-violet-400', icon: CarFront },
  { id: 'transmission', label: 'ระบบเกียร์', color: '#4f46e5', bgClass: 'bg-indigo-50 dark:bg-indigo-500/15', textClass: 'text-indigo-600 dark:text-indigo-400', icon: Settings2 },
  { id: 'electric', label: 'ระบบไฟฟ้า', color: '#eab308', bgClass: 'bg-yellow-50 dark:bg-yellow-500/15', textClass: 'text-yellow-700 dark:text-yellow-400', icon: Zap },
  { id: 'body', label: 'ตัวถัง/สี', color: '#db2777', bgClass: 'bg-pink-50 dark:bg-pink-500/15', textClass: 'text-pink-600 dark:text-pink-400', icon: Paintbrush },
  { id: 'checkup', label: 'ตรวจเช็กระยะ', color: '#0d9488', bgClass: 'bg-teal-50 dark:bg-teal-500/15', textClass: 'text-teal-600 dark:text-teal-400', icon: ClipboardCheck },
  { id: 'other', label: 'อื่นๆ', color: '#64748b', bgClass: 'bg-slate-100 dark:bg-slate-700/40', textClass: 'text-slate-600 dark:text-slate-400', icon: MoreHorizontal },
];

export const REPAIR_CATEGORY_MAP = new Map<string, RepairCategoryMeta>(
  REPAIR_CATEGORIES.map((c) => [c.id, c]),
);

const LEGACY_LABEL_TO_ID: Record<string, RepairCategoryId> = {
  เครื่องยนต์: 'engine',
  เบรก: 'brakes',
  ระบบเบรก: 'brakes',
  ยาง: 'tires',
  'ยาง/ล้อ': 'tires',
  น้ำมัน: 'oil',
  น้ำมันเครื่อง: 'oil',
  แบตเตอรี่: 'battery',
  แอร์: 'air',
  แอร์รถยนต์: 'air',
  'ตัวถัง/สี': 'body',
  ระบบไฟฟ้า: 'electric',
  ช่วงล่าง: 'suspension',
  เกียร์: 'transmission',
  ระบบเกียร์: 'transmission',
  ตรวจเช็ค: 'checkup',
  ตรวจเช็กระยะ: 'checkup',
  อื่นๆ: 'other',
};

export const DEFAULT_CAR_IMAGE =
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=1200';

export function getRepairCategoryMeta(categoryId?: string | null): RepairCategoryMeta {
  return (categoryId && REPAIR_CATEGORY_MAP.get(categoryId)) || REPAIR_CATEGORY_MAP.get('other')!;
}

export function formatThaiDate(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatRelativeTime(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return formatDistanceToNow(date, { addSuffix: true, locale: th });
}

export function formatCurrency(amount: number | null | undefined, compact = false): string {
  const num = Number(amount || 0);
  if (compact && Math.abs(num) >= 100000) {
    return `฿${(num / 1000).toFixed(0)}k`;
  }
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatMileage(value?: number | null): string {
  if (typeof value !== 'number' || Number.isNaN(value) || value <= 0) {
    return 'ยังไม่ระบุ';
  }
  return `${new Intl.NumberFormat('th-TH').format(value)} กม.`;
}

export function getTodayDateInput(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function getDaysUntil(dateString?: string | null): number | null {
  if (!dateString) return null;
  const target = new Date(dateString);
  if (Number.isNaN(target.getTime())) return null;
  return differenceInDays(startOfDay(target), startOfDay(new Date()));
}

export interface ParsedRepairFields {
  category: RepairCategoryId;
  shopName: string;
  mileage: number | null;
  detail: string;
}

function extractLegacyLine(description: string | null | undefined, prefix: string): string | null {
  if (!description) return null;
  const line = description
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.toLowerCase().startsWith(prefix.toLowerCase()));
  return line ? line.slice(prefix.length).trim() : null;
}

/**
 * Reads structured columns (`category`, `shop_name`, `mileage`) first,
 * falling back to parsing legacy multi-line `description` strings if present.
 */
export function parseRepairFields(repair: Pick<Repair, 'category' | 'shop_name' | 'mileage' | 'description'>): ParsedRepairFields {
  const legacyCatLabel = extractLegacyLine(repair.description, 'หมวดหมู่:');
  const resolvedCategory: RepairCategoryId =
    repair.category && REPAIR_CATEGORY_MAP.has(repair.category) && repair.category !== 'other'
      ? (repair.category as RepairCategoryId)
      : (legacyCatLabel && LEGACY_LABEL_TO_ID[legacyCatLabel]) ||
        ((repair.category && REPAIR_CATEGORY_MAP.has(repair.category) ? repair.category : 'other') as RepairCategoryId);

  const legacyShop = extractLegacyLine(repair.description, 'ร้าน/อู่:');
  const shopName = (repair.shop_name && repair.shop_name.trim()) || legacyShop || '';

  const legacyMileageStr = extractLegacyLine(repair.description, 'เลขไมล์:');
  const parsedLegacyMileage = legacyMileageStr
    ? Number(legacyMileageStr.replace(/[^\d]/g, '')) || null
    : null;
  const mileage = typeof repair.mileage === 'number' && repair.mileage > 0 ? repair.mileage : parsedLegacyMileage;

  const legacyDetail = extractLegacyLine(repair.description, 'รายละเอียด:');
  const hasLegacyPrefix =
    Boolean(legacyCatLabel) || Boolean(legacyShop) || Boolean(legacyMileageStr) || Boolean(legacyDetail);
  const detail = legacyDetail ?? (hasLegacyPrefix ? '' : repair.description?.trim() || '');

  return {
    category: resolvedCategory,
    shopName,
    mileage,
    detail,
  };
}

export function getDocumentTypeLabel(type: string): string {
  switch (type) {
    case 'registration':
      return 'เล่มทะเบียน / สำเนารถ';
    case 'insurance':
      return 'กรมธรรม์ประกันภัย';
    case 'tax':
      return 'ป้ายภาษี / พ.ร.บ.';
    case 'receipt':
      return 'ใบเสร็จ / ใบกำกับภาษี';
    default:
      return 'เอกสารทั่วไป';
  }
}

export function getUserDisplayName(user: { email?: string | null; user_metadata?: Record<string, unknown> } | null | undefined): string {
  const metaName = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  if (metaName) return metaName;
  const googleName = typeof user?.user_metadata?.name === 'string' ? user.user_metadata.name.trim() : '';
  if (googleName) return googleName;
  if (user?.email) return user.email.split('@')[0];
  return 'ผู้ใช้งาน';
}

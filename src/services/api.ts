import { supabase } from '../lib/supabase';
import type {
  Appointment,
  AppointmentStatus,
  Car,
  CarDocument,
  FuelLog,
  Repair,
  RepairStatus,
} from '../types/database';
import { compressImage } from '../utils/imageCompress';

export type StorageBucket = 'avatars' | 'car-images' | 'receipts' | 'car-documents';

export interface CarPayload {
  brand: string;
  model: string;
  plate_number: string;
  year?: number | null;
  color?: string | null;
  mileage?: number | null;
  image_url?: string | null;
  tax_expiry_date?: string | null;
  insurance_expiry_date?: string | null;
  insurance_company?: string | null;
}

export interface RepairPayload {
  car_id: string;
  title: string;
  category: string;
  shop_name?: string | null;
  description?: string | null;
  mileage?: number | null;
  repair_date: string;
  cost: number;
  status: RepairStatus;
  receipt_url?: string | null;
}

export interface AppointmentPayload {
  car_id: string;
  title: string;
  appointment_date: string;
  location?: string | null;
  mileage?: number | null;
  status: AppointmentStatus;
}

export interface FuelLogPayload {
  car_id: string;
  log_date: string;
  mileage: number;
  volume_liters: number;
  total_cost: number;
}

export interface CarDocumentPayload {
  car_id: string;
  document_name: string;
  document_type: string;
  file_url: string;
}

export async function uploadToBucket(
  bucket: StorageBucket,
  userId: string,
  file: File,
  options?: { folder?: string; upsert?: boolean; compress?: boolean; maxSizeMB?: number; maxWidthOrHeight?: number },
): Promise<string> {
  const fileToUpload =
    options?.compress !== false
      ? await compressImage(file, {
          maxSizeMB: options?.maxSizeMB ?? 0.6,
          maxWidthOrHeight: options?.maxWidthOrHeight ?? 1280,
        })
      : file;

  const originalExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeExt = originalExt.replace(/[^a-z0-9]/g, '') || 'jpg';
  const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const pathParts = [userId, options?.folder, uniqueName].filter(Boolean);
  const filePath = pathParts.join('/');

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, fileToUpload, { upsert: options?.upsert ?? false });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

// --- Cars ---
export async function fetchCars(userId: string): Promise<Car[]> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as Car[]) || [];
}

export async function fetchCarById(userId: string, carId: string): Promise<Car | null> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .eq('user_id', userId)
    .eq('id', carId)
    .maybeSingle();

  if (error) throw error;
  return (data as Car | null) || null;
}

export async function createCar(userId: string, payload: CarPayload): Promise<Car> {
  const { data, error } = await supabase
    .from('cars')
    .insert([{ ...payload, user_id: userId }])
    .select()
    .single();

  if (error) throw error;
  return data as Car;
}

export async function updateCar(userId: string, carId: string, payload: Partial<CarPayload>): Promise<Car> {
  const { data, error } = await supabase
    .from('cars')
    .update(payload)
    .eq('id', carId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as Car;
}

export async function deleteCar(userId: string, carId: string): Promise<void> {
  const { error } = await supabase.from('cars').delete().eq('id', carId).eq('user_id', userId);
  if (error) throw error;
}

// --- Repairs ---
export async function fetchRepairs(userId: string, carId?: string): Promise<Repair[]> {
  let query = supabase
    .from('repairs')
    .select('*, cars(id, brand, model, plate_number, image_url)')
    .eq('user_id', userId)
    .order('repair_date', { ascending: false });

  if (carId) query = query.eq('car_id', carId);

  const { data, error } = await query;
  if (error) throw error;
  return (data as unknown as Repair[]) || [];
}

export async function createRepair(userId: string, payload: RepairPayload): Promise<Repair> {
  const { data, error } = await supabase
    .from('repairs')
    .insert([{ ...payload, user_id: userId }])
    .select('*, cars(id, brand, model, plate_number, image_url)')
    .single();

  if (error) throw error;
  return data as unknown as Repair;
}

export async function updateRepair(
  userId: string,
  repairId: string,
  payload: Partial<RepairPayload>,
): Promise<Repair> {
  const { data, error } = await supabase
    .from('repairs')
    .update(payload)
    .eq('id', repairId)
    .eq('user_id', userId)
    .select('*, cars(id, brand, model, plate_number, image_url)')
    .single();

  if (error) throw error;
  return data as unknown as Repair;
}

export async function deleteRepair(userId: string, repairId: string): Promise<void> {
  const { error } = await supabase.from('repairs').delete().eq('id', repairId).eq('user_id', userId);
  if (error) throw error;
}

// --- Appointments ---
export async function fetchAppointments(userId: string, carId?: string): Promise<Appointment[]> {
  let query = supabase
    .from('appointments')
    .select('*, cars(id, brand, model, plate_number, image_url)')
    .eq('user_id', userId)
    .order('appointment_date', { ascending: true });

  if (carId) query = query.eq('car_id', carId);

  const { data, error } = await query;
  if (error) throw error;
  return (data as unknown as Appointment[]) || [];
}

export async function createAppointment(userId: string, payload: AppointmentPayload): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .insert([{ ...payload, user_id: userId }])
    .select('*, cars(id, brand, model, plate_number, image_url)')
    .single();

  if (error) throw error;
  return data as unknown as Appointment;
}

export async function updateAppointment(
  userId: string,
  appointmentId: string,
  payload: Partial<AppointmentPayload>,
): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .update(payload)
    .eq('id', appointmentId)
    .eq('user_id', userId)
    .select('*, cars(id, brand, model, plate_number, image_url)')
    .single();

  if (error) throw error;
  return data as unknown as Appointment;
}

export async function deleteAppointment(userId: string, appointmentId: string): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .delete()
    .eq('id', appointmentId)
    .eq('user_id', userId);
  if (error) throw error;
}

// --- Fuel Logs ---
export async function fetchFuelLogs(userId: string, carId: string): Promise<FuelLog[]> {
  const { data, error } = await supabase
    .from('fuel_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('car_id', carId)
    .order('log_date', { ascending: false });

  if (error) throw error;
  return (data as FuelLog[]) || [];
}

export async function createFuelLog(userId: string, payload: FuelLogPayload): Promise<FuelLog> {
  const { data, error } = await supabase
    .from('fuel_logs')
    .insert([{ ...payload, user_id: userId }])
    .select()
    .single();

  if (error) throw error;
  return data as FuelLog;
}

export async function deleteFuelLog(userId: string, fuelLogId: string): Promise<void> {
  const { error } = await supabase
    .from('fuel_logs')
    .delete()
    .eq('id', fuelLogId)
    .eq('user_id', userId);
  if (error) throw error;
}

// --- Car Documents ---
export async function fetchCarDocuments(userId: string, carId: string): Promise<CarDocument[]> {
  const { data, error } = await supabase
    .from('car_documents')
    .select('*')
    .eq('user_id', userId)
    .eq('car_id', carId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as CarDocument[]) || [];
}

export async function createCarDocument(userId: string, payload: CarDocumentPayload): Promise<CarDocument> {
  const { data, error } = await supabase
    .from('car_documents')
    .insert([{ ...payload, user_id: userId }])
    .select()
    .single();

  if (error) throw error;
  return data as CarDocument;
}

export async function deleteCarDocument(userId: string, docId: string): Promise<void> {
  const { error } = await supabase
    .from('car_documents')
    .delete()
    .eq('id', docId)
    .eq('user_id', userId);
  if (error) throw error;
}

// --- Dashboard Aggregate ---
export async function fetchDashboardData(userId: string) {
  const [cars, repairs, appointments] = await Promise.all([
    fetchCars(userId),
    fetchRepairs(userId),
    fetchAppointments(userId),
  ]);

  return { cars, repairs, appointments };
}

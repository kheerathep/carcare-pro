import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAppointment,
  createCar,
  createCarDocument,
  createFuelLog,
  createRepair,
  deleteAppointment,
  deleteCar,
  deleteCarDocument,
  deleteFuelLog,
  deleteRepair,
  fetchAppointments,
  fetchCarById,
  fetchCarDocuments,
  fetchCars,
  fetchDashboardData,
  fetchFuelLogs,
  fetchRepairs,
  updateAppointment,
  updateCar,
  updateRepair,
  type AppointmentPayload,
  type CarDocumentPayload,
  type CarPayload,
  type FuelLogPayload,
  type RepairPayload,
} from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export const carCareKeys = {
  all: ['carcare'] as const,
  dashboard: (userId: string) => [...carCareKeys.all, 'dashboard', userId] as const,
  cars: (userId: string) => [...carCareKeys.all, 'cars', userId] as const,
  car: (userId: string, carId: string) => [...carCareKeys.all, 'car', userId, carId] as const,
  repairs: (userId: string, carId?: string) =>
    carId
      ? ([...carCareKeys.all, 'repairs', userId, carId] as const)
      : ([...carCareKeys.all, 'repairs', userId] as const),
  appointments: (userId: string, carId?: string) =>
    carId
      ? ([...carCareKeys.all, 'appointments', userId, carId] as const)
      : ([...carCareKeys.all, 'appointments', userId] as const),
  fuelLogs: (userId: string, carId: string) => [...carCareKeys.all, 'fuelLogs', userId, carId] as const,
  documents: (userId: string, carId: string) => [...carCareKeys.all, 'documents', userId, carId] as const,
};

function useUserId() {
  return useAuthStore((state) => state.session?.user?.id ?? '');
}

// --- Queries ---
export function useCars() {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.cars(userId),
    queryFn: () => fetchCars(userId),
    enabled: Boolean(userId),
  });
}

export function useCarDetail(carId: string | undefined) {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.car(userId, carId ?? ''),
    queryFn: () => fetchCarById(userId, carId!),
    enabled: Boolean(userId && carId),
  });
}

export function useRepairs(carId?: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.repairs(userId, carId),
    queryFn: () => fetchRepairs(userId, carId),
    enabled: Boolean(userId),
  });
}

export function useAppointments(carId?: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.appointments(userId, carId),
    queryFn: () => fetchAppointments(userId, carId),
    enabled: Boolean(userId),
  });
}

export function useFuelLogs(carId: string | undefined) {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.fuelLogs(userId, carId ?? ''),
    queryFn: () => fetchFuelLogs(userId, carId!),
    enabled: Boolean(userId && carId),
  });
}

export function useCarDocuments(carId: string | undefined) {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.documents(userId, carId ?? ''),
    queryFn: () => fetchCarDocuments(userId, carId!),
    enabled: Boolean(userId && carId),
  });
}

export function useDashboardData() {
  const userId = useUserId();
  return useQuery({
    queryKey: carCareKeys.dashboard(userId),
    queryFn: () => fetchDashboardData(userId),
    enabled: Boolean(userId),
  });
}

// --- Car Mutations ---
export function useCreateCar() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CarPayload) => createCar(userId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

export function useUpdateCar() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ carId, payload }: { carId: string; payload: Partial<CarPayload> }) =>
      updateCar(userId, carId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

export function useDeleteCar() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (carId: string) => deleteCar(userId, carId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

// --- Repair Mutations ---
export function useCreateRepair() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RepairPayload) => createRepair(userId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

export function useUpdateRepair() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ repairId, payload }: { repairId: string; payload: Partial<RepairPayload> }) =>
      updateRepair(userId, repairId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

export function useDeleteRepair() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (repairId: string) => deleteRepair(userId, repairId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

// --- Appointment Mutations ---
export function useCreateAppointment() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AppointmentPayload) => createAppointment(userId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

export function useUpdateAppointment() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ appointmentId, payload }: { appointmentId: string; payload: Partial<AppointmentPayload> }) =>
      updateAppointment(userId, appointmentId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

export function useDeleteAppointment() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (appointmentId: string) => deleteAppointment(userId, appointmentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.all });
    },
  });
}

// --- Fuel Log Mutations ---
export function useCreateFuelLog() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: FuelLogPayload) => createFuelLog(userId, payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.fuelLogs(userId, variables.car_id) });
      void queryClient.invalidateQueries({ queryKey: carCareKeys.cars(userId) });
      void queryClient.invalidateQueries({ queryKey: carCareKeys.car(userId, variables.car_id) });
    },
  });
}

export function useDeleteFuelLog() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ fuelLogId }: { fuelLogId: string; carId: string }) => deleteFuelLog(userId, fuelLogId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.fuelLogs(userId, variables.carId) });
    },
  });
}

// --- Car Document Mutations ---
export function useCreateCarDocument() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CarDocumentPayload) => createCarDocument(userId, payload),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.documents(userId, variables.car_id) });
    },
  });
}

export function useDeleteCarDocument() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ docId }: { docId: string; carId: string }) => deleteCarDocument(userId, docId),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: carCareKeys.documents(userId, variables.carId) });
    },
  });
}

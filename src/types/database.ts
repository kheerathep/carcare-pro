export type UserRole = 'user' | 'admin' | 'mechanic';

export type RepairStatus = 'pending' | 'in_progress' | 'completed';

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled';

export type NotificationType = 'urgent' | 'warning' | 'info' | 'maintenance' | 'system';

export type RepairCategoryId =
  | 'engine'
  | 'brakes'
  | 'tires'
  | 'oil'
  | 'battery'
  | 'air'
  | 'body'
  | 'electric'
  | 'suspension'
  | 'transmission'
  | 'checkup'
  | 'other';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          pin_hash: string | null;
          full_name: string | null;
          phone_number: string | null;
          avatar_url: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string | null;
        };
      };
      cars: {
        Row: {
          id: string;
          user_id: string;
          brand: string;
          model: string;
          plate_number: string;
          year: number | null;
          mileage: number | null;
          color: string | null;
          image_url: string | null;
          tax_expiry_date: string | null;
          insurance_expiry_date: string | null;
          insurance_company: string | null;
          created_at: string;
        };
      };
      repairs: {
        Row: {
          id: string;
          user_id: string;
          car_id: string;
          title: string;
          description: string | null;
          category: RepairCategoryId | string;
          shop_name: string | null;
          repair_date: string;
          cost: number;
          status: RepairStatus;
          mileage: number | null;
          receipt_url: string | null;
          created_at: string;
        };
      };
      appointments: {
        Row: {
          id: string;
          user_id: string;
          car_id: string;
          title: string;
          appointment_date: string;
          location: string | null;
          status: AppointmentStatus;
          mileage: number | null;
          created_at: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          type: NotificationType;
          is_read: boolean;
          related_car_id: string | null;
          created_at: string;
        };
      };
      fuel_logs: {
        Row: {
          id: string;
          car_id: string;
          user_id: string;
          log_date: string;
          mileage: number;
          volume_liters: number;
          total_cost: number;
          created_at: string;
        };
      };
      car_documents: {
        Row: {
          id: string;
          car_id: string;
          user_id: string;
          document_name: string;
          document_type: string;
          file_url: string;
          created_at: string;
        };
      };
    };
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Car = Database['public']['Tables']['cars']['Row'];
export type CarSummary = Pick<Car, 'id' | 'brand' | 'model' | 'plate_number'> & Partial<Pick<Car, 'image_url' | 'year' | 'color'>>;
export type Repair = Database['public']['Tables']['repairs']['Row'] & { cars?: CarSummary | null };
export type Appointment = Database['public']['Tables']['appointments']['Row'] & { cars?: CarSummary | null };
export type Notification = Database['public']['Tables']['notifications']['Row'] & { cars?: CarSummary | null };
export type FuelLog = Database['public']['Tables']['fuel_logs']['Row'];
export type CarDocument = Database['public']['Tables']['car_documents']['Row'];

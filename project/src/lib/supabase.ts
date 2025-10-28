import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Vehicle {
  id: string;
  user_id: string;
  name: string;
  type: string;
  license_plate: string;
  created_at: string;
}

export interface ParkingSpot {
  id: string;
  created_by: string;
  name: string;
  location_description: string;
  hourly_rate: number;
  vehicle_types: string[];
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface ParkingSession {
  id: string;
  user_id: string;
  vehicle_id: string;
  spot_id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  alert_minutes: number;
  is_active: boolean;
  created_at: string;
}

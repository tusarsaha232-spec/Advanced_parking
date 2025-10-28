/*
  # Parking Spot Tracker Database Schema

  ## Overview
  Complete database schema for a parking spot tracking application with multi-vehicle support,
  real-time parking sessions, and alert management.

  ## 1. New Tables

  ### `vehicles`
  User's registered vehicles
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `name` (text) - Vehicle nickname/identifier
  - `type` (text) - car, bike, scooter, truck, etc.
  - `license_plate` (text, optional)
  - `created_at` (timestamptz)

  ### `parking_spots`
  Available parking spots in the system
  - `id` (uuid, primary key)
  - `created_by` (uuid, references auth.users)
  - `name` (text) - Spot name/identifier
  - `location_description` (text) - Location details
  - `hourly_rate` (decimal) - Cost per hour
  - `vehicle_types` (text[]) - Array of accepted vehicle types
  - `is_available` (boolean) - Current availability
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `parking_sessions`
  Active and historical parking sessions
  - `id` (uuid, primary key)
  - `user_id` (uuid, references auth.users)
  - `vehicle_id` (uuid, references vehicles)
  - `spot_id` (uuid, references parking_spots)
  - `start_time` (timestamptz) - When parking started
  - `end_time` (timestamptz, nullable) - When parking ended
  - `duration_minutes` (integer, nullable) - Planned duration
  - `alert_minutes` (integer) - Minutes before expiry to alert
  - `is_active` (boolean) - Current session status
  - `created_at` (timestamptz)

  ## 2. Security
  - Enable RLS on all tables
  - Users can only manage their own vehicles
  - All users can view parking spots
  - Only spot creators can modify their spots
  - Users can only manage their own parking sessions
  
  ## 3. Important Notes
  - All timestamps use timestamptz for timezone awareness
  - Vehicle types stored as array for flexible matching
  - Parking sessions track both active and historical data
  - Alert system built-in for expiring parking notifications
*/

-- Create vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  type text NOT NULL,
  license_plate text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own vehicles"
  ON vehicles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own vehicles"
  ON vehicles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vehicles"
  ON vehicles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own vehicles"
  ON vehicles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create parking_spots table
CREATE TABLE IF NOT EXISTS parking_spots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  location_description text NOT NULL,
  hourly_rate decimal(10, 2) NOT NULL DEFAULT 0,
  vehicle_types text[] NOT NULL DEFAULT '{}',
  is_available boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE parking_spots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view parking spots"
  ON parking_spots FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own parking spots"
  ON parking_spots FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own parking spots"
  ON parking_spots FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete own parking spots"
  ON parking_spots FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Create parking_sessions table
CREATE TABLE IF NOT EXISTS parking_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE CASCADE NOT NULL,
  spot_id uuid REFERENCES parking_spots(id) ON DELETE CASCADE NOT NULL,
  start_time timestamptz DEFAULT now(),
  end_time timestamptz,
  duration_minutes integer,
  alert_minutes integer DEFAULT 15,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE parking_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own parking sessions"
  ON parking_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own parking sessions"
  ON parking_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own parking sessions"
  ON parking_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own parking sessions"
  ON parking_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_parking_spots_created_by ON parking_spots(created_by);
CREATE INDEX IF NOT EXISTS idx_parking_spots_is_available ON parking_spots(is_available);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_user_id ON parking_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_is_active ON parking_sessions(is_active);
CREATE INDEX IF NOT EXISTS idx_parking_sessions_spot_id ON parking_sessions(spot_id);

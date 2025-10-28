import { useState, useEffect } from 'react';
import { Car, MapPin, Clock, TrendingUp, LogOut, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Vehicle, ParkingSpot, ParkingSession } from '../lib/supabase';
import VehicleManager from './VehicleManager';
import SpotManager from './SpotManager';
import ActiveSessions from './ActiveSessions';

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [activeView, setActiveView] = useState<'dashboard' | 'vehicles' | 'spots' | 'sessions'>('dashboard');
  const [stats, setStats] = useState({
    totalSpots: 0,
    availableSpots: 0,
    occupiedSpots: 0,
    activeSessionsCount: 0,
    vehicleCount: 0,
  });

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    const [spotsResult, sessionsResult, vehiclesResult] = await Promise.all([
      supabase.from('parking_spots').select('*'),
      supabase.from('parking_sessions').select('*').eq('is_active', true).eq('user_id', user?.id),
      supabase.from('vehicles').select('*').eq('user_id', user?.id),
    ]);

    const spots = spotsResult.data || [];
    setStats({
      totalSpots: spots.length,
      availableSpots: spots.filter((s: ParkingSpot) => s.is_available).length,
      occupiedSpots: spots.filter((s: ParkingSpot) => !s.is_available).length,
      activeSessionsCount: sessionsResult.data?.length || 0,
      vehicleCount: vehiclesResult.data?.length || 0,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50">
      <nav className="bg-white shadow-lg border-b-4 border-yellow-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-br from-yellow-400 to-amber-500 p-2 rounded-xl">
                <Car className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-800">Park Smart</span>
            </div>

            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">{user?.email}</span>
              <button
                onClick={() => signOut()}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all text-gray-700"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="flex space-x-2 bg-white rounded-2xl p-2 shadow-lg inline-flex">
            <button
              onClick={() => setActiveView('dashboard')}
              className={`px-6 py-2 rounded-xl font-medium transition-all ${
                activeView === 'dashboard'
                  ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveView('vehicles')}
              className={`px-6 py-2 rounded-xl font-medium transition-all ${
                activeView === 'vehicles'
                  ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              My Vehicles
            </button>
            <button
              onClick={() => setActiveView('spots')}
              className={`px-6 py-2 rounded-xl font-medium transition-all ${
                activeView === 'spots'
                  ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Parking Spots
            </button>
            <button
              onClick={() => setActiveView('sessions')}
              className={`px-6 py-2 rounded-xl font-medium transition-all ${
                activeView === 'sessions'
                  ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Active Parking
            </button>
          </div>
        </div>

        {activeView === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                icon={<MapPin className="w-8 h-8" />}
                title="Total Spots"
                value={stats.totalSpots}
                color="from-blue-400 to-blue-600"
              />
              <StatCard
                icon={<TrendingUp className="w-8 h-8" />}
                title="Available"
                value={stats.availableSpots}
                color="from-green-400 to-green-600"
              />
              <StatCard
                icon={<Clock className="w-8 h-8" />}
                title="Occupied"
                value={stats.occupiedSpots}
                color="from-red-400 to-red-600"
              />
              <StatCard
                icon={<Car className="w-8 h-8" />}
                title="My Vehicles"
                value={stats.vehicleCount}
                color="from-yellow-400 to-amber-500"
              />
            </div>

            <div className="bg-white rounded-3xl shadow-xl p-8 border border-yellow-200">
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Active Parking Sessions</h3>
              <p className="text-gray-600 mb-6">You have {stats.activeSessionsCount} active parking session{stats.activeSessionsCount !== 1 ? 's' : ''}</p>

              {stats.activeSessionsCount === 0 ? (
                <div className="text-center py-12">
                  <div className="bg-yellow-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                    <Car className="w-10 h-10 text-yellow-600" />
                  </div>
                  <p className="text-gray-600 mb-4">No active parking sessions</p>
                  <button
                    onClick={() => setActiveView('sessions')}
                    className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-2 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
                  >
                    Start Parking
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setActiveView('sessions')}
                  className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg font-medium"
                >
                  View Active Sessions
                </button>
              )}
            </div>
          </div>
        )}

        {activeView === 'vehicles' && <VehicleManager onUpdate={loadStats} />}
        {activeView === 'spots' && <SpotManager onUpdate={loadStats} />}
        {activeView === 'sessions' && <ActiveSessions onUpdate={loadStats} />}
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, color }: { icon: React.ReactNode; title: string; value: number; color: string }) {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all transform hover:-translate-y-1">
      <div className={`bg-gradient-to-br ${color} p-3 rounded-xl inline-block mb-4`}>
        <div className="text-white">{icon}</div>
      </div>
      <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
    </div>
  );
}

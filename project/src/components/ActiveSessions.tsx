import { useState, useEffect } from 'react';
import { Clock, MapPin, Car, Plus, X, StopCircle, Bell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, ParkingSession, Vehicle, ParkingSpot } from '../lib/supabase';

interface SessionWithDetails extends ParkingSession {
  vehicle?: Vehicle;
  spot?: ParkingSpot;
}

export default function ActiveSessions({ onUpdate }: { onUpdate: () => void }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionWithDetails[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [spots, setSpots] = useState<ParkingSpot[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    vehicle_id: '',
    spot_id: '',
    duration_minutes: '',
    alert_minutes: '15',
  });

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 1000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    const [sessionsResult, vehiclesResult, spotsResult] = await Promise.all([
      supabase
        .from('parking_sessions')
        .select('*')
        .eq('is_active', true)
        .eq('user_id', user?.id),
      supabase.from('vehicles').select('*').eq('user_id', user?.id),
      supabase.from('parking_spots').select('*').eq('is_available', true),
    ]);

    const sessionsData = sessionsResult.data || [];
    const vehiclesData = vehiclesResult.data || [];
    const spotsData = spotsResult.data || [];

    const vehicleMap = new Map(vehiclesData.map((v) => [v.id, v]));
    const spotMap = new Map(spotsData.map((s) => [s.id, s]));

    const allSpots = (await supabase.from('parking_spots').select('*')).data || [];
    allSpots.forEach((s) => spotMap.set(s.id, s));

    const sessionsWithDetails = sessionsData.map((session) => ({
      ...session,
      vehicle: vehicleMap.get(session.vehicle_id),
      spot: spotMap.get(session.spot_id),
    }));

    setSessions(sessionsWithDetails);
    setVehicles(vehiclesData);
    setSpots(spotsData);
    onUpdate();

    sessionsWithDetails.forEach((session) => {
      if (session.duration_minutes) {
        const elapsed = getElapsedMinutes(session.start_time);
        const remaining = session.duration_minutes - elapsed;
        if (remaining <= session.alert_minutes && remaining > 0 && remaining === session.alert_minutes) {
          showNotification(session);
        }
      }
    });
  };

  const showNotification = (session: SessionWithDetails) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Parking Alert', {
        body: `Your parking at ${session.spot?.name} will expire in ${session.alert_minutes} minutes!`,
        icon: '/favicon.ico',
      });
    }
  };

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const sessionData = {
      user_id: user?.id,
      vehicle_id: formData.vehicle_id,
      spot_id: formData.spot_id,
      duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
      alert_minutes: parseInt(formData.alert_minutes),
      is_active: true,
    };

    await supabase.from('parking_sessions').insert([sessionData]);
    await supabase
      .from('parking_spots')
      .update({ is_available: false, updated_at: new Date().toISOString() })
      .eq('id', formData.spot_id);

    setFormData({
      vehicle_id: '',
      spot_id: '',
      duration_minutes: '',
      alert_minutes: '15',
    });
    setShowForm(false);
    loadData();
  };

  const endSession = async (session: SessionWithDetails) => {
    if (confirm('Are you sure you want to end this parking session?')) {
      await supabase
        .from('parking_sessions')
        .update({ is_active: false, end_time: new Date().toISOString() })
        .eq('id', session.id);

      await supabase
        .from('parking_spots')
        .update({ is_available: true, updated_at: new Date().toISOString() })
        .eq('id', session.spot_id);

      loadData();
    }
  };

  const getElapsedMinutes = (startTime: string) => {
    const start = new Date(startTime).getTime();
    const now = Date.now();
    return Math.floor((now - start) / 1000 / 60);
  };

  const getRemainingMinutes = (startTime: string, durationMinutes: number) => {
    const elapsed = getElapsedMinutes(startTime);
    return durationMinutes - elapsed;
  };

  const formatTime = (minutes: number) => {
    if (minutes < 0) return 'Expired';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getStatusColor = (session: SessionWithDetails) => {
    if (!session.duration_minutes) return 'from-blue-400 to-blue-600';
    const remaining = getRemainingMinutes(session.start_time, session.duration_minutes);
    if (remaining <= 0) return 'from-red-400 to-red-600';
    if (remaining <= session.alert_minutes) return 'from-yellow-400 to-amber-500';
    return 'from-green-400 to-green-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Active Parking Sessions</h2>
        <button
          onClick={() => {
            setShowForm(true);
            setFormData({
              vehicle_id: '',
              spot_id: '',
              duration_minutes: '',
              alert_minutes: '15',
            });
          }}
          className="flex items-center space-x-2 bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Start Parking</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-8 border border-yellow-200">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-gray-800">Start New Parking Session</h3>
            <button
              onClick={() => setShowForm(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {vehicles.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">You need to add a vehicle first</p>
              <button
                onClick={() => setShowForm(false)}
                className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
              >
                Go to My Vehicles
              </button>
            </div>
          ) : spots.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">No available parking spots at the moment</p>
              <button
                onClick={() => setShowForm(false)}
                className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Vehicle
                </label>
                <select
                  value={formData.vehicle_id}
                  onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                >
                  <option value="">Choose a vehicle</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.name} ({vehicle.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Parking Spot
                </label>
                <select
                  value={formData.spot_id}
                  onChange={(e) => setFormData({ ...formData, spot_id: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                >
                  <option value="">Choose a spot</option>
                  {spots.map((spot) => (
                    <option key={spot.id} value={spot.id}>
                      {spot.name} - ${spot.hourly_rate}/hr
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration (minutes, optional)
                </label>
                <input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                  placeholder="60"
                  min="1"
                />
                <p className="text-xs text-gray-500 mt-1">Leave empty for unlimited parking</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Alert me (minutes before expiry)
                </label>
                <input
                  type="number"
                  value={formData.alert_minutes}
                  onChange={(e) => setFormData({ ...formData, alert_minutes: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                  placeholder="15"
                  min="1"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-yellow-400 to-amber-500 text-white py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg font-medium"
                >
                  Start Parking
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sessions.map((session) => {
          const elapsed = getElapsedMinutes(session.start_time);
          const remaining = session.duration_minutes
            ? getRemainingMinutes(session.start_time, session.duration_minutes)
            : null;
          const statusColor = getStatusColor(session);

          return (
            <div
              key={session.id}
              className="bg-white rounded-2xl shadow-lg p-6 border-2 border-gray-100 hover:shadow-xl transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`bg-gradient-to-br ${statusColor} p-3 rounded-xl`}>
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <button
                  onClick={() => endSession(session)}
                  className="flex items-center space-x-1 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-all"
                >
                  <StopCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">End</span>
                </button>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center space-x-2">
                  <Car className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-800 font-medium">
                    {session.vehicle?.name || 'Unknown Vehicle'}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-800">
                    {session.spot?.name || 'Unknown Spot'}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">
                    Alert: {session.alert_minutes} min before expiry
                  </span>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Elapsed:</span>
                  <span className="font-bold text-gray-800">{formatTime(elapsed)}</span>
                </div>

                {session.duration_minutes && remaining !== null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Remaining:</span>
                    <span
                      className={`font-bold ${
                        remaining <= 0
                          ? 'text-red-600'
                          : remaining <= session.alert_minutes
                          ? 'text-yellow-600 animate-pulse'
                          : 'text-green-600'
                      }`}
                    >
                      {formatTime(remaining)}
                    </span>
                  </div>
                )}

                {session.spot && (
                  <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                    <span className="text-gray-600">Rate:</span>
                    <span className="font-bold text-gray-800">${session.spot.hourly_rate}/hr</span>
                  </div>
                )}
              </div>

              {remaining !== null && remaining <= session.alert_minutes && remaining > 0 && (
                <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-xl p-3">
                  <p className="text-sm text-yellow-800 font-medium animate-pulse">
                    Parking expires soon!
                  </p>
                </div>
              )}

              {remaining !== null && remaining <= 0 && (
                <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-3">
                  <p className="text-sm text-red-800 font-medium">Parking has expired!</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sessions.length === 0 && !showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-yellow-200">
          <div className="bg-yellow-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-10 h-10 text-yellow-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">No active parking sessions</h3>
          <p className="text-gray-600 mb-6">Start a new parking session to track your parking time</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
          >
            Start Parking Now
          </button>
        </div>
      )}
    </div>
  );
}

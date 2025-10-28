import { useState, useEffect } from 'react';
import { MapPin, Plus, Edit2, Trash2, X, DollarSign } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, ParkingSpot } from '../lib/supabase';

const VEHICLE_TYPES = ['car', 'bike', 'scooter', 'truck', 'van', 'motorcycle'];

export default function SpotManager({ onUpdate }: { onUpdate: () => void }) {
  const { user } = useAuth();
  const [spots, setSpots] = useState<ParkingSpot[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingSpot, setEditingSpot] = useState<ParkingSpot | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    location_description: '',
    hourly_rate: '',
    vehicle_types: [] as string[],
    is_available: true,
  });

  useEffect(() => {
    loadSpots();
  }, []);

  const loadSpots = async () => {
    const { data } = await supabase
      .from('parking_spots')
      .select('*')
      .order('created_at', { ascending: false });

    setSpots(data || []);
    onUpdate();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const spotData = {
      ...formData,
      hourly_rate: parseFloat(formData.hourly_rate),
      updated_at: new Date().toISOString(),
    };

    if (editingSpot) {
      await supabase
        .from('parking_spots')
        .update(spotData)
        .eq('id', editingSpot.id);
    } else {
      await supabase
        .from('parking_spots')
        .insert([{ ...spotData, created_by: user?.id }]);
    }

    setFormData({
      name: '',
      location_description: '',
      hourly_rate: '',
      vehicle_types: [],
      is_available: true,
    });
    setShowForm(false);
    setEditingSpot(null);
    loadSpots();
  };

  const handleEdit = (spot: ParkingSpot) => {
    setEditingSpot(spot);
    setFormData({
      name: spot.name,
      location_description: spot.location_description,
      hourly_rate: spot.hourly_rate.toString(),
      vehicle_types: spot.vehicle_types,
      is_available: spot.is_available,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this parking spot?')) {
      await supabase.from('parking_spots').delete().eq('id', id);
      loadSpots();
    }
  };

  const toggleAvailability = async (spot: ParkingSpot) => {
    await supabase
      .from('parking_spots')
      .update({ is_available: !spot.is_available, updated_at: new Date().toISOString() })
      .eq('id', spot.id);
    loadSpots();
  };

  const toggleVehicleType = (type: string) => {
    setFormData({
      ...formData,
      vehicle_types: formData.vehicle_types.includes(type)
        ? formData.vehicle_types.filter((t) => t !== type)
        : [...formData.vehicle_types, type],
    });
  };

  const canModifySpot = (spot: ParkingSpot) => spot.created_by === user?.id;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">Parking Spots</h2>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingSpot(null);
            setFormData({
              name: '',
              location_description: '',
              hourly_rate: '',
              vehicle_types: [],
              is_available: true,
            });
          }}
          className="flex items-center space-x-2 bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Add Spot</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-8 border border-yellow-200">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-gray-800">
              {editingSpot ? 'Edit Parking Spot' : 'Add New Parking Spot'}
            </h3>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingSpot(null);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Spot Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                placeholder="Downtown Parking A1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Description
              </label>
              <textarea
                value={formData.location_description}
                onChange={(e) => setFormData({ ...formData, location_description: e.target.value })}
                required
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                placeholder="123 Main St, near the coffee shop"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hourly Rate
              </label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="number"
                  step="0.01"
                  value={formData.hourly_rate}
                  onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
                  required
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                  placeholder="5.00"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Accepted Vehicle Types
              </label>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleVehicleType(type)}
                    className={`px-4 py-2 rounded-xl font-medium transition-all ${
                      formData.vehicle_types.includes(type)
                        ? 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="is_available"
                checked={formData.is_available}
                onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                className="w-5 h-5 text-yellow-500 rounded focus:ring-yellow-400"
              />
              <label htmlFor="is_available" className="text-sm font-medium text-gray-700">
                Mark as available
              </label>
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-yellow-400 to-amber-500 text-white py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg font-medium"
              >
                {editingSpot ? 'Update Spot' : 'Add Spot'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingSpot(null);
                }}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {spots.map((spot) => (
          <div
            key={spot.id}
            className={`bg-white rounded-2xl shadow-lg p-6 border-2 hover:shadow-xl transition-all ${
              spot.is_available ? 'border-green-200' : 'border-red-200'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-xl ${
                spot.is_available
                  ? 'bg-gradient-to-br from-green-400 to-green-600'
                  : 'bg-gradient-to-br from-red-400 to-red-600'
              }`}>
                <MapPin className="w-6 h-6 text-white" />
              </div>
              {canModifySpot(spot) && (
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(spot)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(spot.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold text-gray-800">{spot.name}</h3>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                spot.is_available
                  ? 'bg-green-100 text-green-700'
                  : 'bg-red-100 text-red-700'
              }`}>
                {spot.is_available ? 'Available' : 'Occupied'}
              </span>
            </div>

            <p className="text-sm text-gray-600 mb-3">{spot.location_description}</p>

            <div className="flex items-center space-x-2 mb-3">
              <DollarSign className="w-4 h-4 text-yellow-600" />
              <span className="text-lg font-bold text-gray-800">${spot.hourly_rate}/hr</span>
            </div>

            <div className="flex flex-wrap gap-1 mb-4">
              {spot.vehicle_types.map((type) => (
                <span
                  key={type}
                  className="px-2 py-1 bg-yellow-50 text-yellow-700 rounded-lg text-xs font-medium"
                >
                  {type}
                </span>
              ))}
            </div>

            {canModifySpot(spot) && (
              <button
                onClick={() => toggleAvailability(spot)}
                className={`w-full py-2 rounded-xl font-medium transition-all ${
                  spot.is_available
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-green-500 text-white hover:bg-green-600'
                }`}
              >
                Mark as {spot.is_available ? 'Occupied' : 'Available'}
              </button>
            )}
          </div>
        ))}
      </div>

      {spots.length === 0 && !showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-yellow-200">
          <div className="bg-yellow-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-10 h-10 text-yellow-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">No parking spots yet</h3>
          <p className="text-gray-600 mb-6">Add your first parking spot to get started</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
          >
            Add Your First Spot
          </button>
        </div>
      )}
    </div>
  );
}

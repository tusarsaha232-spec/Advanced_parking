import { useState, useEffect } from 'react';
import { Car, Plus, Edit2, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Vehicle } from '../lib/supabase';

const VEHICLE_TYPES = ['car', 'bike', 'scooter', 'truck', 'van', 'motorcycle'];

export default function VehicleManager({ onUpdate }: { onUpdate: () => void }) {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'car',
    license_plate: '',
  });

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    const { data } = await supabase
      .from('vehicles')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false });

    setVehicles(data || []);
    onUpdate();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingVehicle) {
      await supabase
        .from('vehicles')
        .update(formData)
        .eq('id', editingVehicle.id);
    } else {
      await supabase
        .from('vehicles')
        .insert([{ ...formData, user_id: user?.id }]);
    }

    setFormData({ name: '', type: 'car', license_plate: '' });
    setShowForm(false);
    setEditingVehicle(null);
    loadVehicles();
  };

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      name: vehicle.name,
      type: vehicle.type,
      license_plate: vehicle.license_plate,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this vehicle?')) {
      await supabase.from('vehicles').delete().eq('id', id);
      loadVehicles();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-800">My Vehicles</h2>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingVehicle(null);
            setFormData({ name: '', type: 'car', license_plate: '' });
          }}
          className="flex items-center space-x-2 bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Add Vehicle</span>
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-8 border border-yellow-200">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-gray-800">
              {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
            </h3>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingVehicle(null);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Vehicle Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                placeholder="My Honda Civic"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Vehicle Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
              >
                {VEHICLE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                License Plate (Optional)
              </label>
              <input
                type="text"
                value={formData.license_plate}
                onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                placeholder="ABC-1234"
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-yellow-400 to-amber-500 text-white py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg font-medium"
              >
                {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingVehicle(null);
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
        {vehicles.map((vehicle) => (
          <div
            key={vehicle.id}
            className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="bg-gradient-to-br from-yellow-400 to-amber-500 p-3 rounded-xl">
                <Car className="w-6 h-6 text-white" />
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(vehicle)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(vehicle.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h3 className="text-xl font-bold text-gray-800 mb-1">{vehicle.name}</h3>
            <p className="text-sm text-gray-600 mb-2 capitalize">{vehicle.type}</p>
            {vehicle.license_plate && (
              <p className="text-sm text-gray-500 font-mono">{vehicle.license_plate}</p>
            )}
          </div>
        ))}
      </div>

      {vehicles.length === 0 && !showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-yellow-200">
          <div className="bg-yellow-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
            <Car className="w-10 h-10 text-yellow-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">No vehicles yet</h3>
          <p className="text-gray-600 mb-6">Add your first vehicle to start tracking parking</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-yellow-400 to-amber-500 text-white px-6 py-3 rounded-xl hover:from-yellow-500 hover:to-amber-600 transition-all shadow-lg"
          >
            Add Your First Vehicle
          </button>
        </div>
      )}
    </div>
  );
}

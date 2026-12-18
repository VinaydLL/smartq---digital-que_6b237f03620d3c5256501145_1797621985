import React, { useEffect, useState } from 'react';
import { Stethoscope, Plus, Edit2, RotateCw, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { api } from '../../api/client';
import { Service } from '../../types';

export const AdminServices: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [avgMinutes, setAvgMinutes] = useState('4.0');

  const loadServices = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const data = await api.get<Service[]>('/services');
      setServices(data);
    } catch (e) {
      console.error('Error fetching services', e);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const openAddModal = () => {
    setEditingService(null);
    setName('');
    setCode('');
    setDescription('');
    setAvgMinutes('4.0');
    setModalOpen(true);
  };

  const openEditModal = (s: Service) => {
    setEditingService(s);
    setName(s.name);
    setCode(s.code);
    setDescription(s.description || '');
    setAvgMinutes(String(s.avg_service_minutes));
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingService) {
        await api.put(`/admin/services/${editingService.id}`, {
          name,
          code,
          description,
          avg_service_minutes: parseFloat(avgMinutes)
        });
      } else {
        await api.post('/admin/services', {
          hospital_id: 1,
          name,
          code,
          description,
          avg_service_minutes: parseFloat(avgMinutes),
          is_active: true
        });
      }
      setModalOpen(false);
      loadServices();
    } catch (err: any) {
      alert(err.message || 'Error saving service');
    }
  };

  const handleToggleActive = async (s: Service) => {
    try {
      if (s.is_active) {
        await api.delete(`/admin/services/${s.id}`);
      } else {
        await api.put(`/admin/services/${s.id}`, { is_active: true });
      }
      loadServices();
    } catch (err: any) {
      alert(err.message || 'Error updating status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <Stethoscope className="w-6 h-6 text-emerald-600" />
            <span>Healthcare Services</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure hospital consultation, lab, and diagnostic services and AI baseline durations
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => loadServices(true)}
            disabled={refreshing}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <button
            onClick={openAddModal}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500">Loading services...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map(s => (
            <div
              key={s.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-mono font-bold text-base">
                      {s.code}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{s.name}</h2>
                      <p className="text-xs text-slate-500 line-clamp-1">{s.description || 'Clinic Department'}</p>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    s.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {s.is_active ? 'Active' : 'Disabled'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 my-4 text-center">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">Avg Time</div>
                    <div className="text-base font-bold text-slate-800 font-mono mt-0.5">
                      {s.avg_service_minutes} min
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">Waiting</div>
                    <div className="text-base font-bold text-slate-800 font-mono mt-0.5">
                      {s.current_waiting}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">Counters</div>
                    <div className="text-base font-bold text-slate-800 font-mono mt-0.5">
                      {s.active_counters_count}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => openEditModal(s)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center space-x-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>

                <button
                  onClick={() => handleToggleActive(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    s.is_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  {s.is_active ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Add Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {editingService ? 'Edit Service' : 'Add New Service'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Service Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cardiology OPD"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Token Prefix Code (1-3 chars)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. C or CARD"
                  maxLength={4}
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Average Service Time (Minutes)</label>
                <input
                  type="number"
                  step="0.5"
                  required
                  placeholder="e.g. 5.0"
                  value={avgMinutes}
                  onChange={e => setAvgMinutes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief clinical description"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-emerald-500"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

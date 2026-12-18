import React, { useEffect, useState } from 'react';
import { MonitorCheck, Plus, Power, RotateCw, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import { Counter, Service } from '../../types';

export const AdminCounters: React.FC = () => {
  const [counters, setCounters] = useState<Counter[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [newCounterNumber, setNewCounterNumber] = useState('');
  const [newCounterName, setNewCounterName] = useState('');
  const [newServiceId, setNewServiceId] = useState<number | undefined>(undefined);

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [cntData, svcData] = await Promise.all([
        api.get<Counter[]>('/admin/counters'),
        api.get<Service[]>('/services')
      ]);
      setCounters(cntData);
      setServices(svcData);
      if (svcData.length > 0 && !newServiceId) {
        setNewServiceId(svcData[0].id);
      }
    } catch (e) {
      console.error('Error fetching counters', e);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleActive = async (counter: Counter) => {
    try {
      await api.put(`/admin/counters/${counter.id}`, {
        is_active: !counter.is_active
      });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error updating counter');
    }
  };

  const handleCreateCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/counters', {
        hospital_id: 1,
        service_id: newServiceId,
        counter_number: Number(newCounterNumber),
        name: newCounterName,
        is_active: true
      });
      setModalOpen(false);
      setNewCounterName('');
      setNewCounterNumber('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error creating counter');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <MonitorCheck className="w-6 h-6 text-emerald-600" />
            <span>Counter Management</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure service desks, activate/deactivate stations, and assign departments
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Counter</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500">Loading counter desks...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {counters.map(counter => (
            <div
              key={counter.id}
              className={`bg-white rounded-2xl p-5 border-2 transition shadow-xs flex flex-col justify-between ${
                counter.is_active ? 'border-slate-200' : 'border-slate-200 bg-slate-50/60 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{counter.name}</h2>
                    <span className="text-xs text-slate-500">
                      Service: <strong className="text-slate-800">{counter.service_name || 'General'}</strong>
                    </span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    counter.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {counter.is_active ? 'Active' : 'Offline'}
                  </span>
                </div>

                <div className="my-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Current Token</div>
                  <div className="text-xl font-black font-mono mt-0.5">
                    {counter.current_token_number ? (
                      <span className="text-emerald-700">{counter.current_token_number}</span>
                    ) : (
                      <span className="text-slate-400 font-normal text-sm italic">No active patient</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">ID: #{counter.counter_number}</span>
                <button
                  onClick={() => handleToggleActive(counter)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition ${
                    counter.is_active
                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{counter.is_active ? 'Deactivate' : 'Activate'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Counter Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Create New Counter</h3>
            <form onSubmit={handleCreateCounter} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Counter Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Counter 5"
                  value={newCounterName}
                  onChange={e => setNewCounterName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Counter Number</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 5"
                  value={newCounterNumber}
                  onChange={e => setNewCounterNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Service</label>
                <select
                  value={newServiceId}
                  onChange={e => setNewServiceId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-emerald-500"
                >
                  {services.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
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
                  Save Counter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

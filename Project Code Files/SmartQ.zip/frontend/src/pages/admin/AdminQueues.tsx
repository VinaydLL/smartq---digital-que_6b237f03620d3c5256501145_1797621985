import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Layers, 
  Play, 
  Pause, 
  ExternalLink, 
  RotateCw, 
  Plus, 
  PhoneForwarded, 
  CheckCircle2, 
  Clock, 
  MonitorCheck,
  AlertCircle
} from 'lucide-react';
import { api } from '../../api/client';
import { QueueAdminItem } from '../../types';
import { useAdminWebSocket } from '../../hooks/useWebSocket';

export const AdminQueues: React.FC = () => {
  const [queues, setQueues] = useState<QueueAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const loadQueues = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const data = await api.get<QueueAdminItem[]>('/admin/queues');
      setQueues(data);
    } catch (e) {
      console.error('Error fetching queues', e);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadQueues();
  }, []);

  useAdminWebSocket(() => {
    loadQueues();
  });

  const handleTogglePause = async (q: QueueAdminItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const action = q.status === 'ACTIVE' ? 'pause' : 'resume';
    try {
      await api.post(`/admin/queues/${q.id}/${action}`);
      loadQueues();
    } catch (err: any) {
      alert(err.message || 'Error updating queue status');
    }
  };

  const handleCallNext = async (queueId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.post(`/admin/queues/${queueId}/call-next`);
      loadQueues();
    } catch (err: any) {
      alert(err.message || 'Error calling next customer');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <Layers className="w-6 h-6 text-emerald-600" />
            <span>Active Hospital Queues</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor, pause, resume and operate patient queue flow across all clinic departments
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => loadQueues(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-slate-500">Loading queues...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {queues.map(q => (
            <div
              key={q.id}
              onClick={() => navigate(`/admin/queues/${q.id}`)}
              className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition">
                        {q.service_name}
                      </h2>
                      <span className="text-xs font-mono font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        {q.service_code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Government General Hospital
                    </p>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    q.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                    q.status === 'PAUSED' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {q.status}
                  </span>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 my-4 text-center">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500">Waiting</div>
                    <div className="text-xl font-black text-slate-900 font-mono mt-0.5">
                      {q.waiting_count}
                    </div>
                  </div>

                  <div className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100">
                    <div className="text-[11px] font-semibold text-emerald-800">Serving</div>
                    <div className="text-xl font-black text-emerald-700 font-mono mt-0.5 truncate">
                      {q.serving_token || '—'}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-500">Avg Wait</div>
                    <div className="text-xl font-black text-slate-700 font-mono mt-0.5">
                      {q.avg_wait_minutes}m
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="text-xs text-slate-500 font-medium">
                  {q.active_counters} Active Counters
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={(e) => handleTogglePause(q, e)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center space-x-1 transition"
                    title={q.status === 'ACTIVE' ? 'Pause Queue' : 'Resume Queue'}
                  >
                    {q.status === 'ACTIVE' ? <Pause className="w-3.5 h-3.5 text-amber-600" /> : <Play className="w-3.5 h-3.5 text-emerald-600" />}
                    <span className="hidden sm:inline">{q.status === 'ACTIVE' ? 'Pause' : 'Resume'}</span>
                  </button>

                  <button
                    onClick={(e) => handleCallNext(q.id, e)}
                    disabled={q.waiting_count === 0}
                    className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition flex items-center space-x-1.5 disabled:opacity-40"
                  >
                    <PhoneForwarded className="w-3.5 h-3.5" />
                    <span>Call Next</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  PhoneForwarded, 
  CheckCircle2, 
  SkipForward, 
  RotateCcw, 
  Pause, 
  Play, 
  Clock, 
  Users, 
  ArrowLeft, 
  RotateCw,
  MonitorCheck,
  AlertTriangle,
  Volume2
} from 'lucide-react';
import { api } from '../../api/client';
import { QueueDetailAdmin } from '../../types';
import { useQueueWebSocket } from '../../hooks/useWebSocket';
import { soundManager } from '../../utils/audio';

export const AdminLiveQueueControl: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queueId = Number(id);
  const navigate = useNavigate();

  const [queueDetail, setQueueDetail] = useState<QueueDetailAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedCounterId, setSelectedCounterId] = useState<number | undefined>(undefined);

  const fetchQueueDetail = useCallback(async (isManual = false) => {
    if (!queueId) return;
    if (isManual) setRefreshing(true);
    try {
      const data = await api.get<QueueDetailAdmin>(`/admin/queues/${queueId}`);
      setQueueDetail(data);
      if (data.active_counters && data.active_counters.length > 0 && !selectedCounterId) {
        setSelectedCounterId(data.active_counters[0].id);
      }
    } catch (e) {
      console.error('Error fetching queue detail', e);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  }, [queueId, selectedCounterId]);

  useEffect(() => {
    fetchQueueDetail();
  }, [fetchQueueDetail]);

  // Connect WebSocket to real-time events for this queue
  useQueueWebSocket(queueId, () => {
    fetchQueueDetail();
  });

  const handleCallNext = async () => {
    setActionLoading(true);
    try {
      const url = `/admin/queues/${queueId}/call-next${selectedCounterId ? `?counter_id=${selectedCounterId}` : ''}`;
      await api.post(url);
      soundManager.playCalledChime();
      fetchQueueDetail();
    } catch (err: any) {
      alert(err.message || 'Error calling next customer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleServe = async (entryId: number) => {
    setActionLoading(true);
    try {
      await api.post(`/admin/queue-entries/${entryId}/serve`);
      soundManager.playApproachingChime();
      fetchQueueDetail();
    } catch (err: any) {
      alert(err.message || 'Error marking served');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSkip = async (entryId: number) => {
    setActionLoading(true);
    try {
      await api.post(`/admin/queue-entries/${entryId}/skip`);
      fetchQueueDetail();
    } catch (err: any) {
      alert(err.message || 'Error skipping customer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRecall = async (entryId: number) => {
    setActionLoading(true);
    try {
      await api.post(`/admin/queue-entries/${entryId}/recall`);
      soundManager.playCalledChime();
      fetchQueueDetail();
    } catch (err: any) {
      alert(err.message || 'Error recalling customer');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTogglePause = async () => {
    if (!queueDetail) return;
    const action = queueDetail.status === 'ACTIVE' ? 'pause' : 'resume';
    try {
      await api.post(`/admin/queues/${queueId}/${action}`);
      fetchQueueDetail();
    } catch (err: any) {
      alert(err.message || 'Error toggling queue status');
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500 font-medium">Loading live queue console...</p>
      </div>
    );
  }

  if (!queueDetail) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <p className="text-slate-600">Queue not found.</p>
        <button onClick={() => navigate('/admin/queues')} className="mt-4 text-emerald-600 font-bold">
          ← Back to Queues
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/admin/queues')}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {queueDetail.service_name}
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                queueDetail.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {queueDetail.status}
              </span>
            </div>
            <p className="text-xs text-slate-500">{queueDetail.hospital_name}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Active Counter Selector */}
          {queueDetail.active_counters && queueDetail.active_counters.length > 0 && (
            <select
              value={selectedCounterId}
              onChange={e => setSelectedCounterId(Number(e.target.value))}
              className="bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-xl px-3 py-2 outline-none"
            >
              {queueDetail.active_counters.map(c => (
                <option key={c.id} value={c.id}>
                  Calling to: {c.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleTogglePause}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1"
          >
            {queueDetail.status === 'ACTIVE' ? <Pause className="w-3.5 h-3.5 text-amber-600" /> : <Play className="w-3.5 h-3.5 text-emerald-600" />}
            <span>{queueDetail.status === 'ACTIVE' ? 'Pause' : 'Resume'}</span>
          </button>

          <button
            onClick={() => fetchQueueDetail(true)}
            disabled={refreshing}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Split Console: Serving & Waiting */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Currently Serving & Action Deck (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Primary Currently Serving Card */}
          <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              <span className="flex items-center space-x-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>CURRENTLY SERVING</span>
              </span>
              <span>{queueDetail.current_serving?.counter_name || 'Counter 1'}</span>
            </div>

            <div className="my-5 text-center">
              {queueDetail.current_serving ? (
                <div>
                  <div className="text-5xl sm:text-6xl font-black font-mono tracking-wider text-white">
                    {queueDetail.current_serving.token_number}
                  </div>
                  <div className="text-xs text-slate-400 font-medium mt-2">
                    Patient: <strong className="text-slate-200">{queueDetail.current_serving.customer_name}</strong>
                  </div>
                </div>
              ) : (
                <div className="py-6">
                  <div className="text-3xl font-bold text-slate-500 font-mono">
                    NO PATIENT
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Ready to call next waiting citizen</div>
                </div>
              )}
            </div>

            {/* Serving Action Controls */}
            {queueDetail.current_serving && (
              <div className="grid grid-cols-2 gap-2 pt-4 border-t border-slate-800">
                <button
                  onClick={() => handleServe(queueDetail.current_serving!.id)}
                  disabled={actionLoading}
                  className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/30 transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Served</span>
                </button>

                <button
                  onClick={() => handleSkip(queueDetail.current_serving!.id)}
                  disabled={actionLoading}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center space-x-1.5 transition"
                >
                  <SkipForward className="w-4 h-4 text-amber-400" />
                  <span>Skip Customer</span>
                </button>
              </div>
            )}
          </div>

          {/* Big Primary CALL NEXT Button */}
          <button
            onClick={handleCallNext}
            disabled={actionLoading || queueDetail.waiting_entries.length === 0}
            className="w-full py-5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-lg tracking-wider shadow-lg shadow-emerald-600/30 transition transform active:scale-98 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center space-x-2"
          >
            <PhoneForwarded className="w-6 h-6" />
            <span>CALL NEXT CUSTOMER</span>
          </button>

          {/* Quick Counter Assignment */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center space-x-1.5">
              <MonitorCheck className="w-4 h-4 text-emerald-600" />
              <span>Assigned Counters</span>
            </h3>
            <div className="space-y-2">
              {queueDetail.active_counters.map(cnt => (
                <div key={cnt.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center space-x-2">
                    <span className={`w-2 h-2 rounded-full ${cnt.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
                    <span className="font-bold text-slate-800">{cnt.name}</span>
                  </div>
                  <div className="font-mono text-emerald-700 font-bold">
                    {cnt.current_token_number ? `Serving ${cnt.current_token_number}` : 'Idle'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Waiting Queue List (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                Waiting List ({queueDetail.waiting_entries.length})
              </h2>
            </div>
            <div className="text-xs font-medium text-slate-500">
              Avg wait: <strong className="text-emerald-700 font-mono">{queueDetail.avg_wait_minutes} min</strong>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[500px] divide-y divide-slate-100 mt-2">
            {queueDetail.waiting_entries.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <Users className="w-10 h-10 mx-auto text-slate-200 mb-2" />
                <p className="text-xs font-medium">No citizens currently waiting in this queue.</p>
              </div>
            ) : (
              queueDetail.waiting_entries.map((item, idx) => (
                <div
                  key={item.id}
                  className="py-3 px-2 flex items-center justify-between hover:bg-slate-50/80 rounded-xl transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-7 h-7 rounded-full bg-slate-100 font-bold text-xs text-slate-600 flex items-center justify-center font-mono">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="font-mono font-black text-base text-slate-900">
                        {item.token_number}
                      </div>
                      <div className="text-xs text-slate-400">
                        {item.customer_name} {item.customer_phone ? `(${item.customer_phone})` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 text-right">
                    <div>
                      <div className="text-xs font-mono font-bold text-emerald-700">
                        ~{item.estimated_wait_minutes}m
                      </div>
                      <div className="text-[10px] text-slate-400">predicted</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Users, 
  Clock, 
  Layers, 
  MonitorCheck, 
  CheckCircle2, 
  TrendingDown, 
  ArrowRight, 
  PhoneForwarded, 
  PauseCircle, 
  PlayCircle,
  RotateCw,
  Sparkles
} from 'lucide-react';
import { api } from '../../api/client';
import { DashboardStats, QueueAdminItem } from '../../types';
import { useAdminWebSocket } from '../../hooks/useWebSocket';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [queues, setQueues] = useState<QueueAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const loadData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [statsData, queuesData] = await Promise.all([
        api.get<DashboardStats>('/admin/dashboard'),
        api.get<QueueAdminItem[]>('/admin/queues')
      ]);
      setStats(statsData);
      setQueues(queuesData);
    } catch (e) {
      console.error('Error loading dashboard data', e);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Real-time WebSocket sync for dashboard
  useAdminWebSocket(() => {
    loadData();
  });

  const handleCallNext = async (queueId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.post(`/admin/queues/${queueId}/call-next`);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error calling next customer');
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500 font-medium">Loading real database metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Hospital Queue Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time public hospital operational metrics and live queue orchestrator
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Sync Live DB</span>
          </button>
        </div>
      </div>

      {/* Top Real Database Metric Cards (Specified in Item 13) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Active Queues */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Queues</span>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {stats?.active_queues || 0}
          </div>
          <div className="text-[10px] text-emerald-600 font-medium mt-1">Open services</div>
        </div>

        {/* Waiting Customers */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Waiting</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {stats?.waiting_customers || 0}
          </div>
          <div className="text-[10px] text-slate-500 font-medium mt-1">Patients in line</div>
        </div>

        {/* Served Today */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Served Today</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {stats?.served_today || 0}
          </div>
          <div className="text-[10px] text-blue-600 font-medium mt-1">Completed patients</div>
        </div>

        {/* Average Wait */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg Wait</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {stats?.average_wait_minutes || 0}
            <span className="text-xs font-normal text-slate-500 ml-1">min</span>
          </div>
          <div className="text-[10px] text-indigo-600 font-medium mt-1">AI calculated</div>
        </div>

        {/* Active Counters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Counters</span>
            <MonitorCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {stats?.active_counters || 0}
          </div>
          <div className="text-[10px] text-emerald-600 font-medium mt-1">Staff desks active</div>
        </div>

        {/* Queue Abandonment */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Abandonment</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono">
            {stats?.queue_abandonment_rate || 0}%
          </div>
          <div className="text-[10px] text-slate-500 font-medium mt-1">Left before turn</div>
        </div>
      </div>

      {/* Active Queues Table / Live Overview */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live Active Queues
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any service row to open dedicated counter calling and patient management
            </p>
          </div>

          <Link
            to="/admin/queues"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1"
          >
            <span>View All Queues</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Waiting</th>
                <th className="py-3 px-4">Now Serving</th>
                <th className="py-3 px-4">Avg Wait</th>
                <th className="py-3 px-4">Counters</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {queues.map(q => (
                <tr
                  key={q.id}
                  onClick={() => navigate(`/admin/queues/${q.id}`)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{q.service_name}</div>
                    <div className="text-xs text-slate-400 font-mono">Prefix: {q.service_code}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md border border-amber-200/60">
                      {q.waiting_count}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {q.serving_token ? (
                      <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 animate-pulse">
                        {q.serving_token}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs italic">Idle</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    {q.avg_wait_minutes}m
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded font-mono">
                      {q.active_counters} Active
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                      q.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                      q.status === 'PAUSED' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={(e) => handleCallNext(q.id, e)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition inline-flex items-center space-x-1"
                    >
                      <PhoneForwarded className="w-3 h-3" />
                      <span>Call Next</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

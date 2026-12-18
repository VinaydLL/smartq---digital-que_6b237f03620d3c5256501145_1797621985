import React, { useEffect, useState } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  RotateCw,
  Sparkles,
  Calendar
} from 'lucide-react';
import { api } from '../../api/client';
import { AnalyticsData } from '../../types';

export const AdminAnalytics: React.FC = () => {
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAnalytics = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await api.get<AnalyticsData>('/admin/analytics', { period });
      setData(res);
    } catch (e) {
      console.error('Error fetching analytics', e);
    } finally {
      setLoading(false);
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  return (
    <div className="space-y-6">
      {/* Header and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            <span>Hospital Operational Analytics</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Throughput velocity, peak congestion hours, and department performance metrics
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Period Filter Tabs */}
          <div className="bg-white p-1 rounded-xl border border-slate-200 flex space-x-1 shadow-xs text-xs font-semibold">
            <button
              onClick={() => setPeriod('today')}
              className={`px-3 py-1.5 rounded-lg transition ${
                period === 'today' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setPeriod('week')}
              className={`px-3 py-1.5 rounded-lg transition ${
                period === 'week' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Last 7 Days
            </button>
            <button
              onClick={() => setPeriod('month')}
              className={`px-3 py-1.5 rounded-lg transition ${
                period === 'month' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Last 30 Days
            </button>
          </div>

          <button
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500">Calculating hospital analytics...</p>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Top Metric Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Served in Period</div>
              <div className="text-3xl font-black text-slate-900 font-mono mt-1">
                {period === 'today' ? data.customers_served_today : period === 'week' ? data.customers_served_this_week : data.customers_served_this_month}
              </div>
              <div className="text-[10px] text-emerald-600 mt-1">Completed patients</div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Average Wait</div>
              <div className="text-3xl font-black text-emerald-700 font-mono mt-1">
                {data.average_waiting_time_minutes}
                <span className="text-xs font-normal text-slate-500 ml-1">min</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">From token to call</div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Avg Service Time</div>
              <div className="text-3xl font-black text-indigo-700 font-mono mt-1">
                {data.average_service_time_minutes}
                <span className="text-xs font-normal text-slate-500 ml-1">min</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">At consultation counter</div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Peak Congestion</div>
              <div className="text-xl font-black text-amber-600 mt-2 font-mono truncate">
                {data.peak_hours}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Highest queue volume</div>
            </div>
          </div>

          {/* Hourly Traffic Chart (Customers Joined vs Served) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-100 gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Hourly Queue Activity & Throughput
                </h2>
                <p className="text-xs text-slate-500">
                  Comparison between incoming patient arrivals and counter processing throughput
                </p>
              </div>

              <div className="flex items-center space-x-4 text-xs">
                <span className="flex items-center space-x-1.5 font-semibold text-slate-700">
                  <span className="w-3 h-3 rounded-sm bg-emerald-500"></span>
                  <span>Joined Queue</span>
                </span>
                <span className="flex items-center space-x-1.5 font-semibold text-slate-700">
                  <span className="w-3 h-3 rounded-sm bg-blue-500"></span>
                  <span>Served</span>
                </span>
              </div>
            </div>

            {/* Custom SVG Bar Chart */}
            <div className="pt-6">
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-3 items-end h-48 sm:h-56">
                {data.hourly_traffic.map((item, idx) => {
                  const maxVal = 70;
                  const joinedHeight = Math.min(100, Math.round((item.customers_joined / maxVal) * 100));
                  const servedHeight = Math.min(100, Math.round((item.customers_served / maxVal) * 100));

                  return (
                    <div key={idx} className="flex flex-col items-center h-full justify-end group">
                      <div className="w-full flex items-end justify-center space-x-1 h-full pb-2">
                        {/* Joined Bar */}
                        <div
                          style={{ height: `${joinedHeight}%` }}
                          className="w-1/2 bg-emerald-500 group-hover:bg-emerald-600 rounded-t transition-all relative"
                          title={`${item.customers_joined} joined`}
                        ></div>
                        {/* Served Bar */}
                        <div
                          style={{ height: `${servedHeight}%` }}
                          className="w-1/2 bg-blue-500 group-hover:bg-blue-600 rounded-t transition-all relative"
                          title={`${item.customers_served} served`}
                        ></div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 border-t border-slate-100 pt-1 w-full text-center">
                        {item.hour}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Department / Service Breakdown Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                Department Performance Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Service-level breakdown of average wait durations and abandonment
              </p>
            </div>

            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Served</th>
                  <th className="py-3 px-4">Avg Wait</th>
                  <th className="py-3 px-4">Avg Consultation</th>
                  <th className="py-3 px-4">Cancelled / Left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {data.service_metrics.map(sm => (
                  <tr key={sm.service_name} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {sm.service_name}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {sm.served_count}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700">
                      {sm.avg_wait_minutes} min
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {sm.avg_service_minutes} min
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {sm.abandoned_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import {
  Users,
  Clock,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Smartphone,
  Bell,
  Search,
  Building2,
  Activity
} from 'lucide-react';
import { api } from '../../api/client';
import { Hospital } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { PortalGate } from '../../components/PortalGate';

export const CustomerHome: React.FC = () => {
  const { isCustomerAuthenticated, isAuthenticated, loading: authLoading } = useAuth();
  const canAccessPanel = isCustomerAuthenticated || isAuthenticated;

  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentToken, setRecentToken] = useState<string | null>(null);

  useEffect(() => {
    if (!canAccessPanel) return;

    // Check localStorage for most recent active token
    const lastToken = localStorage.getItem('smartq_last_token');
    if (lastToken) {
      setRecentToken(lastToken);
    }

    // Load available hospitals summary
    api.get<Hospital[]>('/hospitals')
      .then(data => {
        setHospitals(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [canAccessPanel]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!canAccessPanel) {
    return <PortalGate />;
  }

  const totalWaiting = hospitals.reduce((acc, h) => acc + (h.total_waiting || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-10 flex flex-col justify-between">
        <div className="space-y-6">
          {/* Active Token Callout if citizen has joined already */}
          {recentToken && (
            <div className="bg-emerald-50 border-2 border-emerald-500/40 rounded-2xl p-4 shadow-sm flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-mono font-bold text-sm flex items-center justify-center">
                  {recentToken}
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Active Token in Progress</p>
                  <p className="text-sm text-emerald-950 font-medium">You currently have a digital token</p>
                </div>
              </div>
              <Link
                to={`/queue/${recentToken}`}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center space-x-1 shadow transition"
              >
                <span>Track</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {/* Hero Branding Section */}
          <div className="text-center pt-2 sm:pt-6 space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Smart Queue Prediction & Management</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              SMART<span className="text-emerald-600">Q</span>
            </h1>

            <p className="text-base sm:text-xl text-slate-600 max-w-xl mx-auto leading-relaxed font-normal">
              "Join the queue remotely. Track your position. Know when your turn is near."
            </p>
          </div>

          {/* Main Action Buttons - Large Touch-Friendly Targets */}
          <div className="max-w-md mx-auto w-full pt-4 space-y-3">
            <Link
              to="/select-hospital"
              className="w-full flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 transition-all transform active:scale-98 group"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <div className="text-lg sm:text-xl font-bold tracking-wide">JOIN QUEUE</div>
                  <div className="text-xs text-emerald-100">Step 1: Select hospital & service</div>
                </div>
              </div>
              <ArrowRight className="w-6 h-6 text-emerald-200 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/check-token"
              className="w-full flex items-center justify-between p-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 border-2 border-slate-200 shadow-sm transition-all transform active:scale-98 group"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 group-hover:bg-slate-200 transition-colors">
                  <Search className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <div className="text-base sm:text-lg font-bold">CHECK MY TOKEN</div>
                  <div className="text-xs text-slate-500">Track active token number</div>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Live System Availability Overview */}
          <div className="max-w-md mx-auto bg-white rounded-2xl p-4 border border-slate-200 shadow-sm mt-6">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
              <span className="flex items-center space-x-1.5 font-medium text-slate-700">
                <Building2 className="w-4 h-4 text-emerald-600" />
                <span>Government General Hospital</span>
              </span>
              <span className="inline-flex items-center space-x-1 text-emerald-600 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Queues Open</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3">
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <div className="text-2xl font-black text-slate-900 font-mono">
                  {loading ? '...' : totalWaiting}
                </div>
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Patients in Queue</div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <div className="text-2xl font-black text-emerald-600 font-mono">18m</div>
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Avg AI Wait Time</div>
              </div>
            </div>
          </div>

          {/* Customer Journey 3-Step Flow (Zero-Department Step Proof) */}
          <div className="pt-6">
            <h2 className="text-center text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
              Simple 3-Step Customer Journey
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-sm flex items-center justify-center mx-auto mb-2">1</div>
                <h3 className="font-semibold text-slate-900 text-sm">Select Hospital</h3>
                <p className="text-xs text-slate-500 mt-1">Choose your local hospital center</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-sm flex items-center justify-center mx-auto mb-2">2</div>
                <h3 className="font-semibold text-slate-900 text-sm">Select Service</h3>
                <p className="text-xs text-slate-500 mt-1">Direct OPD, Lab, Pharmacy or X-Ray</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 text-center">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-sm flex items-center justify-center mx-auto mb-2">3</div>
                <h3 className="font-semibold text-slate-900 text-sm">Get Digital Token</h3>
                <p className="text-xs text-slate-500 mt-1">Track queue live with AI prediction</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-xs text-slate-400 border-t border-slate-200 pt-6">
          <p>National Smart Queue System • SmartQ</p>
          <div className="flex justify-center space-x-4 mt-2">
            <Link to="/customer/login" className="hover:text-slate-600">Patient Login</Link>
            <span>•</span>
            <Link to="/customer/history" className="hover:text-slate-600">Token History</Link>
            <span>•</span>
            <Link to="/admin/login" className="hover:text-slate-600">Hospital Staff Login</Link>
          </div>
        </footer>
      </main>
    </div>
  );
};

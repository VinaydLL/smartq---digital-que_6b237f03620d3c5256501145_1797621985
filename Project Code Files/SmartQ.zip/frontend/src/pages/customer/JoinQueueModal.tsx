import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import { 
  Building2, 
  Stethoscope, 
  Users, 
  Clock, 
  ShieldCheck, 
  Sparkles, 
  Phone, 
  User, 
  ArrowRight,
  Info
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import confetti from 'canvas-confetti';

export const JoinQueueModal: React.FC = () => {
  const [searchParams] = useSearchParams();
  const hospitalId = Number(searchParams.get('hospitalId') || '1');
  const hospitalName = searchParams.get('hospitalName') || 'Government General Hospital';
  const serviceId = Number(searchParams.get('serviceId') || '1');
  const serviceName = searchParams.get('serviceName') || 'OPD Registration';
  const serviceCode = searchParams.get('serviceCode') || 'A';
  const waitingCount = Number(searchParams.get('waiting') || '24');
  const estWait = Number(searchParams.get('estWait') || '18');
  const counters = Number(searchParams.get('counters') || '3');

  const { customer } = useAuth();
  const [customerName, setCustomerName] = useState(customer?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleGetDigitalToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await api.post<{
        token: string;
        queue_id: number;
        position: number;
        people_ahead: number;
        estimated_wait_minutes: number;
      }>('/customer/queue/join', {
        hospital_id: hospitalId,
        service_id: serviceId,
        customer_name: customerName.trim() || 'Guest Citizen',
        customer_phone: customerPhone.trim() || undefined
      });

      // Save token to localStorage for instant recall
      localStorage.setItem('smartq_last_token', response.token);

      // Append to token history list in localStorage
      const historyJson = localStorage.getItem('smartq_token_history');
      let historyList: string[] = [];
      if (historyJson) {
        try {
          historyList = JSON.parse(historyJson);
        } catch {
          historyList = [];
        }
      }
      if (!historyList.includes(response.token)) {
        historyList.unshift(response.token);
        localStorage.setItem('smartq_token_history', JSON.stringify(historyList.slice(0, 20)));
      }

      // Trigger celebration confetti
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 }
        });
      } catch {}

      // Navigate to Digital Token Screen (/queue/:token)
      navigate(`/queue/${response.token}`);
    } catch (err: any) {
      setError(err.message || 'Unable to generate digital token. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-6 sm:py-8">
        {/* Step Indicator */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span className="text-emerald-700">STEP 3 OF 3</span>
            <span>GET DIGITAL TOKEN</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-600 h-full w-full rounded-full"></div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/50">
          <div className="text-center pb-6 border-b border-slate-100">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>AI Queue Entry</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Join Queue
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Verify your service details and generate your live digital token
            </p>
          </div>

          {error && (
            <div className="mt-4 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Service Summary Card */}
          <div className="my-6 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Hospital</span>
              <span className="text-xs font-bold text-slate-900 text-right">{hospitalName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Service</span>
              <span className="text-xs font-bold text-emerald-700">{serviceName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">People currently waiting</span>
              <span className="text-xs font-bold text-slate-900 font-mono">{waitingCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Estimated waiting time</span>
              <span className="text-xs font-bold text-emerald-600 font-mono">{estWait} minutes</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Active counters</span>
              <span className="text-xs font-bold text-slate-700">{counters || 3}</span>
            </div>
          </div>

          {/* Minimal frictionless input */}
          <form onSubmit={handleGetDigitalToken} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Your Name <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number <span className="text-slate-400 font-normal">(For SMS Turn Alerts)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base tracking-wide shadow-lg shadow-emerald-600/30 transition-all transform active:scale-98 disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {submitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>GENERATING DIGITAL TOKEN...</span>
                  </>
                ) : (
                  <>
                    <span>GET DIGITAL TOKEN</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start space-x-2 text-[11px] text-slate-500">
            <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
            <span>
              No account creation required. You can close your mobile browser anytime and check your position later using your token number.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import { 
  Stethoscope, 
  FlaskConical, 
  Pill, 
  Scan, 
  Users, 
  Clock, 
  ArrowRight, 
  Building2, 
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { api } from '../../api/client';
import { Service } from '../../types';

export const SelectService: React.FC = () => {
  const [searchParams] = useSearchParams();
  const hospitalId = searchParams.get('hospitalId') || '1';
  const hospitalName = searchParams.get('hospitalName') || 'Government General Hospital';

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get<Service[]>('/services', { hospital_id: hospitalId })
      .then(data => {
        setServices(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Unable to load available services. Please try again.');
        setLoading(false);
      });
  }, [hospitalId]);

  const getServiceIcon = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('opd') || lower.includes('registration') || lower.includes('clinic')) {
      return <Stethoscope className="w-6 h-6 text-emerald-600" />;
    }
    if (lower.includes('lab') || lower.includes('blood') || lower.includes('test')) {
      return <FlaskConical className="w-6 h-6 text-sky-600" />;
    }
    if (lower.includes('pharmacy') || lower.includes('medicine')) {
      return <Pill className="w-6 h-6 text-amber-600" />;
    }
    if (lower.includes('radio') || lower.includes('x-ray') || lower.includes('scan')) {
      return <Scan className="w-6 h-6 text-indigo-600" />;
    }
    return <Stethoscope className="w-6 h-6 text-emerald-600" />;
  };

  const handleSelectService = (service: Service) => {
    // Navigate to Step 3: Join Queue Confirmation Modal/Screen
    navigate(`/join-queue?hospitalId=${hospitalId}&hospitalName=${encodeURIComponent(hospitalName)}&serviceId=${service.id}&serviceName=${encodeURIComponent(service.name)}&serviceCode=${service.code}&waiting=${service.current_waiting}&estWait=${service.estimated_wait_minutes}&counters=${service.active_counters_count}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 sm:py-8">
        {/* Step Indicator */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span className="text-emerald-700">STEP 2 OF 3</span>
            <span>CHOOSE A SERVICE</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-600 h-full w-2/3 rounded-full"></div>
          </div>
        </div>

        {/* Selected Hospital Context Bar */}
        <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3 mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs sm:text-sm text-emerald-950 font-medium">
            <Building2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
            <span>Selected Hospital: <strong>{hospitalName}</strong></span>
          </div>
          <button
            onClick={() => navigate('/select-hospital')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline ml-2"
          >
            Change
          </button>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Choose a Service
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Select the healthcare service you require. The service directly assigns your queue.
          </p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl mb-4">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center">
            <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm text-slate-500 font-medium">Fetching real-time queue status...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {services.map(service => (
              <div
                key={service.id}
                onClick={() => handleSelectService(service)}
                className="bg-white rounded-2xl p-5 border-2 border-slate-200 hover:border-emerald-500 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center group-hover:scale-105 transition-transform">
                      {getServiceIcon(service.name)}
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">
                      Prefix: {service.code}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {service.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {service.description || "General hospital service desk"}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2 text-center bg-slate-50 rounded-xl p-2.5 mb-3">
                    <div>
                      <div className="text-xs text-slate-500 font-medium">Current Queue</div>
                      <div className="text-lg font-bold text-slate-900 font-mono">
                        {service.current_waiting}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-medium">Estimated Wait</div>
                      <div className="text-lg font-bold text-emerald-600 font-mono">
                        {service.estimated_wait_minutes} min
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 group-hover:text-emerald-700">
                    <span className="text-slate-400 font-normal">Active Counters: {service.active_counters_count || 1}</span>
                    <span className="inline-flex items-center space-x-1">
                      <span>Select</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

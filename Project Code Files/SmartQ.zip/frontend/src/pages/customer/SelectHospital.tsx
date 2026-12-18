import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import { Building2, MapPin, Users, Clock, ArrowRight, ShieldCheck } from 'lucide-react';
import { api } from '../../api/client';
import { Hospital } from '../../types';

export const SelectHospital: React.FC = () => {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get<Hospital[]>('/hospitals')
      .then(data => {
        setHospitals(data);
        setLoading(false);
      })
      .catch(() => {
        setError('Unable to load hospitals. Please try again.');
        setLoading(false);
      });
  }, []);

  const handleSelectHospital = (hospital: Hospital) => {
    // Navigate directly to Step 2: Select Service
    navigate(`/select-service?hospitalId=${hospital.id}&hospitalName=${encodeURIComponent(hospital.name)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 sm:py-8">
        {/* Step Indicator */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span className="text-emerald-700">STEP 1 OF 3</span>
            <span>SELECT HOSPITAL</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-emerald-600 h-full w-1/3 rounded-full"></div>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Select Hospital
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Choose your healthcare facility to view active queues and join remotely.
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
            <p className="text-sm text-slate-500 font-medium">Loading hospital queues...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {hospitals.map(hospital => (
              <div
                key={hospital.id}
                onClick={() => handleSelectHospital(hospital)}
                className="bg-white rounded-2xl p-5 border-2 border-slate-200 hover:border-emerald-500 shadow-sm hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3.5">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {hospital.name}
                        </h2>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                          Active
                        </span>
                      </div>

                      <div className="flex items-center space-x-1.5 text-xs text-slate-500 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>{hospital.address}, {hospital.city}</span>
                      </div>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center text-emerald-600 group-hover:translate-x-1 transition-transform">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                </div>

                {/* Status Badges */}
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-4 text-xs">
                    <span className="flex items-center space-x-1 font-medium text-slate-600">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span>{hospital.total_waiting} Waiting</span>
                    </span>

                    <span className="flex items-center space-x-1 font-medium text-slate-600">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <span>Avg 18m wait</span>
                    </span>
                  </div>

                  {/* Available Services Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {hospital.services?.slice(0, 4).map(svc => (
                      <span
                        key={svc.id}
                        className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                      >
                        {svc.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Mobile Tap prompt */}
                <div className="sm:hidden mt-3 pt-2 text-right">
                  <span className="text-xs font-semibold text-emerald-600 inline-flex items-center space-x-1">
                    <span>Select Hospital</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

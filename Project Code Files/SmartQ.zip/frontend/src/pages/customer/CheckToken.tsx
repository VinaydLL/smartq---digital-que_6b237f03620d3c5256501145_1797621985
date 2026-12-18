import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import { Search, Ticket, ArrowRight, Clock, History } from 'lucide-react';

export const CheckToken: React.FC = () => {
  const [tokenInput, setTokenInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim().toUpperCase();
    if (!cleaned) {
      setError('Please enter a valid token number (e.g., A-104)');
      return;
    }
    navigate(`/queue/${cleaned}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8 sm:py-12">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/50">
          <div className="text-center pb-6">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Ticket className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Check My Token
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Enter your token number to view live position and AI estimated wait time
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Token Number
              </label>
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={tokenInput}
                  onChange={e => {
                    setTokenInput(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. A-104 or L-022"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 text-base font-mono uppercase focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  autoFocus
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Found on your digital receipt or SMS notification
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition flex items-center justify-center space-x-2"
            >
              <span>TRACK TOKEN LIVE</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <button
              onClick={() => navigate('/customer/history')}
              className="inline-flex items-center space-x-1.5 text-xs text-slate-500 hover:text-emerald-700 font-medium transition"
            >
              <History className="w-4 h-4" />
              <span>View my previous token history</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

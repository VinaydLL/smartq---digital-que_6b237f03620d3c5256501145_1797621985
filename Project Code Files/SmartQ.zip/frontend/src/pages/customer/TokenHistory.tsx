import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import { History, ArrowRight, Clock, Building2, Stethoscope, Ticket } from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';

interface HistoryItem {
  token: string;
  hospital: string;
  service: string;
  joined_at: string;
  status: string;
  estimated_wait_minutes: number;
}

export const TokenHistory: React.FC = () => {
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { customer } = useAuth();

  useEffect(() => {
    // Read cached token strings from localStorage
    const savedJson = localStorage.getItem('smartq_token_history');
    let savedTokens: string[] = [];
    if (savedJson) {
      try {
        savedTokens = JSON.parse(savedJson);
      } catch {
        savedTokens = [];
      }
    }

    const tokensParam = savedTokens.join(',');
    const params: Record<string, string> = {};
    if (tokensParam) params.tokens = tokensParam;
    if (customer?.phone) params.phone = customer.phone;

    api.get<HistoryItem[]>('/customer/history', Object.keys(params).length ? params : undefined)
      .then(data => {
        setHistoryItems(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [customer?.phone]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
              <History className="w-6 h-6 text-emerald-600" />
              <span>Token History</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Review your past hospital queue tokens and inspect details
            </p>
          </div>
          <Link
            to="/select-hospital"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
          >
            + Join New Queue
          </Link>
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-xs text-slate-500">Loading token records...</p>
          </div>
        ) : historyItems.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
            <Ticket className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Tokens Found</h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              You haven't generated any digital tokens on this device yet.
            </p>
            <Link
              to="/select-hospital"
              className="inline-block mt-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow hover:bg-emerald-700 transition"
            >
              Get Your First Digital Token
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {historyItems.map((item, index) => {
              const dateStr = new Date(item.joined_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div
                  key={`${item.token}-${index}`}
                  onClick={() => navigate(`/queue/${item.token}`)}
                  className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 hover:shadow-md transition cursor-pointer flex items-center justify-between group"
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 text-emerald-400 font-mono font-bold text-base flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                      {item.token}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {item.service}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${item.status === 'SERVED' ? 'bg-blue-100 text-blue-800' :
                            item.status === 'CALLED' ? 'bg-emerald-100 text-emerald-800' :
                              item.status === 'CANCELLED' ? 'bg-slate-200 text-slate-700' :
                                'bg-amber-100 text-amber-800'
                          }`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2 text-xs text-slate-500 mt-1">
                        <span>{item.hospital}</span>
                        <span>•</span>
                        <span>{dateStr}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 text-slate-400 group-hover:text-emerald-600 transition-colors">
                    <span className="text-xs font-semibold hidden sm:inline">Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

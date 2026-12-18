import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Clock, ShieldCheck, Lock, Mail, ArrowRight, Sparkles, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState('admin@smartq.gov.in');
  const [password, setPassword] = useState('AdminPassword123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email.trim(), password);
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid administrator credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemoCreds = (role: 'SUPER_ADMIN' | 'QUEUE_STAFF') => {
    if (role === 'SUPER_ADMIN') {
      setEmail('admin@smartq.gov.in');
      setPassword('AdminPassword123!');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between p-4">
      {/* Top Brand Bar */}
      <div className="max-w-6xl mx-auto w-full py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-base tracking-wider">
            SMART<span className="text-emerald-400">Q</span>
          </span>
        </Link>

        <Link
          to="/"
          className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800"
        >
          Customer Portal →
        </Link>
      </div>

      {/* Main Login Card */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="bg-slate-950/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-sm">
          <div className="text-center pb-6">
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-emerald-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Hospital Staff Portal
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Authorized access for Doctors, Queue Staff, and Hospital Admins
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-950/80 border border-red-800 text-red-300 text-xs rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Official Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="admin@smartq.gov.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition flex items-center justify-center space-x-2 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>SIGN IN TO DASHBOARD</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials Autofill */}
          <div className="mt-6 pt-5 border-t border-slate-800 text-xs">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="flex items-center space-x-1 font-semibold text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Demo Presentation Credentials:</span>
              </span>
            </div>
            <div
              onClick={() => handleFillDemoCreds('SUPER_ADMIN')}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 cursor-pointer text-[11px] font-mono transition text-slate-300 flex items-center justify-between"
            >
              <div>
                <div>Email: <strong className="text-emerald-400">admin@smartq.gov.in</strong></div>
                <div>Pass: <strong className="text-slate-200">AdminPassword123!</strong></div>
              </div>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded">Click to Fill</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-500 py-3">
        SmartQ
      </div>
    </div>
  );
};

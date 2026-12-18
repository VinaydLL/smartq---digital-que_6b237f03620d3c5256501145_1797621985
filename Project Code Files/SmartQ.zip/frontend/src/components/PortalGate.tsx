import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Phone,
  ArrowRight,
  Sparkles,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CustomerHeader } from './CustomerHeader';

type PortalType = 'client' | 'staff';
type ClientAuthMode = 'login' | 'register';

export const PortalGate: React.FC = () => {
  const [portal, setPortal] = useState<PortalType>('client');
  const [clientMode, setClientMode] = useState<ClientAuthMode>('login');

  // Client auth state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPassword, setClientPassword] = useState('');

  // Staff auth state
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { customerLogin, customerRegister, login } = useAuth();
  const navigate = useNavigate();

  const switchPortal = (nextPortal: PortalType) => {
    setPortal(nextPortal);
    setError(null);
  };

  const switchClientMode = (nextMode: ClientAuthMode) => {
    setClientMode(nextMode);
    setError(null);
  };

  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (clientMode === 'login') {
        await customerLogin(clientEmail.trim(), clientPassword);
      } else {
        await customerRegister({
          full_name: fullName.trim(),
          email: clientEmail.trim(),
          phone: phone.trim() || undefined,
          password: clientPassword
        });
      }
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(staffEmail.trim(), staffPassword);
      navigate('/admin', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid staff credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoClient = () => {
    setClientMode('login');
    setClientEmail('patient@smartq.gov.in');
    setClientPassword('PatientPassword123!');
    setError(null);
  };

  const fillDemoStaff = () => {
    setStaffEmail('admin@smartq.gov.in');
    setStaffPassword('AdminPassword123!');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-8 sm:py-10 flex flex-col justify-center">
        <div className="text-center mb-6 space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Smart Queue Prediction & Management</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            SMART<span className="text-emerald-600">Q</span> Portal
          </h1>
          <p className="text-sm text-slate-600">
            Please sign in or register as a client or staff member to continue.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/50">
          {/* Portal Switcher: Client vs Staff */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => switchPortal('client')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-1.5 transition ${
                portal === 'client'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Client Portal</span>
            </button>
            <button
              type="button"
              onClick={() => switchPortal('staff')}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-1.5 transition ${
                portal === 'staff'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Staff Portal</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
              {error}
            </div>
          )}

          {portal === 'client' ? (
            <>
              {/* Client Sign In / Register Sub-tabs */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-5">
                <button
                  type="button"
                  onClick={() => switchClientMode('login')}
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    clientMode === 'login'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Client Login
                </button>
                <button
                  type="button"
                  onClick={() => switchClientMode('register')}
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    clientMode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Client Register
                </button>
              </div>

              <form onSubmit={handleClientSubmit} className="space-y-3.5">
                {clientMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Ramesh Kumar"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mobile Number <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. +91 9876543210"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="patient@smartq.gov.in"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={clientPassword}
                      onChange={(e) => setClientPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition flex items-center justify-center space-x-2 disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{clientMode === 'login' ? 'Signing In...' : 'Creating Account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{clientMode === 'login' ? 'SIGN IN AS CLIENT' : 'REGISTER & CONTINUE'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {clientMode === 'login' && (
                <div className="mt-5 pt-4 border-t border-slate-100 text-xs">
                  <div className="flex items-center space-x-1 font-semibold text-slate-600 mb-2">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Demo Client Credentials:</span>
                  </div>
                  <div
                    onClick={fillDemoClient}
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-500/60 cursor-pointer text-[11px] font-mono transition text-slate-700 flex items-center justify-between"
                  >
                    <div>
                      <div>Email: <strong className="text-emerald-700">patient@smartq.gov.in</strong></div>
                      <div>Pass: <strong className="text-slate-900">PatientPassword123!</strong></div>
                    </div>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-1 rounded">Click to Fill</span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="mb-4 text-center">
                <h2 className="text-base font-bold text-slate-900">Hospital Staff Login</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authorized access for Doctors, Queue Staff, and Hospital Admins
                </p>
              </div>

              <form onSubmit={handleStaffSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Official Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="admin@smartq.gov.in"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-lg shadow-slate-900/20 transition flex items-center justify-center space-x-2 disabled:opacity-50 mt-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>SIGN IN TO STAFF PANEL</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 text-xs">
                <div className="flex items-center space-x-1 font-semibold text-slate-600 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Demo Staff Credentials:</span>
                </div>
                <div
                  onClick={fillDemoStaff}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-400 cursor-pointer text-[11px] font-mono transition text-slate-700 flex items-center justify-between"
                >
                  <div>
                    <div>Email: <strong className="text-emerald-700">admin@smartq.gov.in</strong></div>
                    <div>Pass: <strong className="text-slate-900">AdminPassword123!</strong></div>
                  </div>
                  <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-1 rounded">Click to Fill</span>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};


import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Layers, 
  Stethoscope, 
  MonitorCheck, 
  Users, 
  BarChart3, 
  FileText, 
  Bell, 
  LogOut, 
  Menu, 
  X, 
  Clock, 
  Building2,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DemoSimulationDrawer } from '../components/DemoSimulationDrawer';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { label: 'Dashboard', path: '/admin', icon: <LayoutDashboard className="w-5 h-5" />, end: true },
    { label: 'Queue Management', path: '/admin/queues', icon: <Layers className="w-5 h-5" /> },
    { label: 'Counters', path: '/admin/counters', icon: <MonitorCheck className="w-5 h-5" /> },
    { label: 'Services', path: '/admin/services', icon: <Stethoscope className="w-5 h-5" /> },
    { label: 'Staff Management', path: '/admin/staff', icon: <Users className="w-5 h-5" /> },
    { label: 'Analytics', path: '/admin/analytics', icon: <BarChart3 className="w-5 h-5" /> },
    { label: 'Audit Logs', path: '/admin/audit-logs', icon: <FileText className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Mobile Top Header */}
      <header className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="font-bold text-sm tracking-wider flex items-center">
            <span>SMART</span>
            <span className="text-emerald-400">Q</span>
            <span className="text-[10px] bg-slate-800 text-emerald-400 px-1.5 py-0.5 rounded font-mono ml-1.5">ADMIN</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            to="/"
            target="_blank"
            className="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-slate-300 flex items-center space-x-1"
          >
            <span>Customer View</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <button onClick={logout} className="p-1.5 text-slate-400 hover:text-white">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col justify-between transition-transform duration-200 ease-in-out md:static md:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-slate-800">
            <Link to="/admin" className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/30">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-extrabold text-base tracking-wider text-white flex items-center">
                  <span>SMART</span>
                  <span className="text-emerald-400">Q</span>
                </div>
                <div className="text-[10px] text-slate-400 tracking-tight flex items-center space-x-1">
                  <span>SmartQ</span>
                </div>
              </div>
            </Link>

            <div className="mt-4 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Hospital Facility</div>
              <div className="font-semibold text-slate-200 truncate mt-0.5">Government General Hospital</div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="p-3 space-y-1">
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `
                  flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all
                  ${isActive 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' 
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'}
                `}
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* User / Session Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <div className="flex items-center justify-between">
            <div className="truncate mr-2">
              <div className="text-xs font-bold text-slate-200 truncate">{user?.full_name || 'Administrator'}</div>
              <div className="text-[10px] text-emerald-400 font-mono tracking-wider">{user?.role || 'SUPER_ADMIN'}</div>
            </div>
            <button
              onClick={logout}
              className="p-2 rounded-lg bg-slate-800 hover:bg-red-900/50 text-slate-400 hover:text-red-300 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <Link to="/" target="_blank" className="hover:text-emerald-400 flex items-center space-x-1">
              <span>Customer Portal</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <span className="text-[10px] text-slate-600 font-mono">v1.0.0</span>
          </div>
        </div>
      </aside>

      {/* Main Admin Content Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Topbar */}
        <header className="hidden md:flex bg-white border-b border-slate-200 px-6 py-3.5 items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>Government General Hospital</span>
              <span>•</span>
              <span className="text-emerald-700 font-mono bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                GGH-DELHI
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-semibold text-slate-700">All Queues Online</span>
            </div>

            <Link
              to="/"
              target="_blank"
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center space-x-1.5 transition"
            >
              <span>Open Customer Portal</span>
              <ExternalLink className="w-3 h-3 text-slate-500" />
            </Link>
          </div>
        </header>

        {/* Sub-view Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Live Demo Simulation Drawer */}
      <DemoSimulationDrawer onEventTriggered={() => {}} />
    </div>
  );
};

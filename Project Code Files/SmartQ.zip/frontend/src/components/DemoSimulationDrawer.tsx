import React, { useState } from 'react';
import { 
  Play, 
  UserPlus, 
  PhoneForwarded, 
  CheckCircle2, 
  RotateCcw, 
  Sparkles, 
  ChevronUp, 
  ChevronDown,
  Volume2
} from 'lucide-react';
import { api } from '../api/client';
import { soundManager } from '../utils/audio';

interface DemoSimulationDrawerProps {
  onEventTriggered?: () => void;
}

export const DemoSimulationDrawer: React.FC<DemoSimulationDrawerProps> = ({ onEventTriggered }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleSimulateJoin = async () => {
    setActing('join');
    try {
      const res = await api.post<any>('/demo/simulate-join');
      soundManager.playApproachingChime();
      showFeedback(`Simulated citizen joined: ${res.data.token}`);
      if (onEventTriggered) onEventTriggered();
    } catch (e: any) {
      showFeedback(e.message || 'Simulation error');
    } finally {
      setActing(null);
    }
  };

  const handleSimulateCallNext = async () => {
    setActing('call');
    try {
      const res = await api.post<any>('/demo/simulate-call-next');
      soundManager.playCalledChime();
      showFeedback(res.called_token ? `Called next token: ${res.called_token}` : res.message);
      if (onEventTriggered) onEventTriggered();
    } catch (e: any) {
      showFeedback(e.message || 'Simulation error');
    } finally {
      setActing(null);
    }
  };

  const handleSimulateServe = async () => {
    setActing('serve');
    try {
      const res = await api.post<any>('/demo/simulate-serve');
      showFeedback(res.message);
      if (onEventTriggered) onEventTriggered();
    } catch (e: any) {
      showFeedback(e.message || 'Simulation error');
    } finally {
      setActing(null);
    }
  };

  const handleResetDemo = async () => {
    setActing('reset');
    try {
      const res = await api.post<any>('/demo/reset');
      showFeedback('Demo dataset refreshed');
      if (onEventTriggered) onEventTriggered();
    } catch (e: any) {
      showFeedback(e.message || 'Simulation error');
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full bg-slate-900 text-white rounded-2xl shadow-2xl border-2 border-emerald-500/50 overflow-hidden">
      {/* Drawer Header */}
      <div 
        onClick={() => setCollapsed(!collapsed)}
        className="px-4 py-2.5 bg-slate-950 flex items-center justify-between cursor-pointer hover:bg-slate-900 transition select-none"
      >
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
          <span className="text-xs font-black tracking-wider text-emerald-400 uppercase">
            Presentation Demo Mode
          </span>
        </div>
        <button className="text-slate-400 hover:text-white">
          {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {feedback && (
        <div className="bg-emerald-600 px-4 py-1.5 text-center text-xs font-semibold text-white animate-fade-in">
          {feedback}
        </div>
      )}

      {!collapsed && (
        <div className="p-3.5 space-y-2 text-xs bg-slate-900">
          <p className="text-[11px] text-slate-400 mb-2 leading-tight">
            Trigger live real-time simulation events to test instant WebSocket broadcasts on connected customer phones.
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleSimulateJoin}
              disabled={!!acting}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-semibold flex items-center space-x-1.5 justify-center transition disabled:opacity-50"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
              <span>+ New Customer</span>
            </button>

            <button
              onClick={handleSimulateCallNext}
              disabled={!!acting}
              className="p-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 font-bold flex items-center space-x-1.5 justify-center transition disabled:opacity-50"
            >
              <PhoneForwarded className="w-3.5 h-3.5 text-white" />
              <span>Call Next</span>
            </button>

            <button
              onClick={handleSimulateServe}
              disabled={!!acting}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-semibold flex items-center space-x-1.5 justify-center transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Mark Served</span>
            </button>

            <button
              onClick={handleResetDemo}
              disabled={!!acting}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-semibold flex items-center space-x-1.5 justify-center transition disabled:opacity-50 text-slate-300"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset 20+ Data</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

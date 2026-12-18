import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CustomerHeader } from '../../components/CustomerHeader';
import { 
  Clock, 
  Users, 
  RotateCw, 
  LogOut, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Bell, 
  Volume2, 
  Building2, 
  Stethoscope, 
  ArrowRight,
  ShieldAlert,
  Share2,
  Check
} from 'lucide-react';
import { api } from '../../api/client';
import { CustomerTokenStatus } from '../../types';
import { useQueueWebSocket } from '../../hooks/useWebSocket';
import { soundManager } from '../../utils/audio';
import { requestNotificationPermission, showBrowserNotification } from '../../utils/notifications';
import confetti from 'canvas-confetti';

export const TokenTracking: React.FC = () => {
  const { token: tokenParam } = useParams<{ token: string }>();
  const tokenNumber = (tokenParam || '').toUpperCase().trim();
  const navigate = useNavigate();

  const [statusData, setStatusData] = useState<CustomerTokenStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [lastChimedPosition, setLastChimedPosition] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Fetch token details from API
  const fetchStatus = useCallback(async (isManualRefresh = false) => {
    if (!tokenNumber) return;
    if (isManualRefresh) setRefreshing(true);

    try {
      const data = await api.get<CustomerTokenStatus>(`/customer/token/${tokenNumber}`);
      setStatusData(data);
      setError(null);

      // Check Notification & Audio trigger states
      if (data.status === 'CALLED' && lastChimedPosition !== 0) {
        soundManager.playCalledChime();
        setLastChimedPosition(0);
        showBrowserNotification('SmartQ: Your Turn!', {
          body: `It's your turn for token ${data.token}. Please proceed to ${data.counter_name || 'Counter 1'}.`
        });
        try {
          confetti({ particleCount: 70, spread: 70, origin: { y: 0.5 } });
        } catch {}
      } else if (data.position <= 2 && data.position > 0 && lastChimedPosition !== 2) {
        soundManager.playApproachingChime();
        setLastChimedPosition(2);
        showBrowserNotification('SmartQ: Turn Approaching', {
          body: 'Your turn is approaching. Please proceed near the service counters.'
        });
      } else if (data.position === 5 && lastChimedPosition !== 5) {
        soundManager.playApproachingChime();
        setLastChimedPosition(5);
        showBrowserNotification('SmartQ Alert', {
          body: 'You are 5 positions away from your turn.'
        });
      }
    } catch (err: any) {
      setError(err.message || 'Unable to find this token. It may have expired or was cancelled.');
    } finally {
      setLoading(false);
      if (isManualRefresh) setRefreshing(false);
    }
  }, [tokenNumber, lastChimedPosition]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Connect WebSocket to real-time events for this queue
  const handleWebSocketMessage = useCallback((msg: any) => {
    // Whenever any queue event occurs, automatically refresh status without user interaction
    fetchStatus();
  }, [fetchStatus]);

  const { isConnected } = useQueueWebSocket(
    statusData ? statusData.queue_id : null,
    handleWebSocketMessage
  );

  const handleLeaveQueue = async () => {
    setLeaving(true);
    try {
      await api.post(`/customer/token/${tokenNumber}/leave`);
      setLeaveModalOpen(false);
      localStorage.removeItem('smartq_last_token');
      fetchStatus();
    } catch (err: any) {
      alert(err.message || 'Error leaving queue');
      setLeaving(false);
    }
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      setNotificationEnabled(true);
      soundManager.playApproachingChime();
      showBrowserNotification('Notifications Active', {
        body: `You will be alerted when your token ${tokenNumber} is near.`
      });
    }
  };

  const handleShareToken = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <CustomerHeader />
        <main className="flex-1 max-w-lg w-full mx-auto px-4 py-16 text-center">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-lg font-bold text-slate-800">Connecting to SmartQ...</h2>
          <p className="text-xs text-slate-500 mt-1">Retrieving live token position and AI waiting time</p>
        </main>
      </div>
    );
  }

  if (error || !statusData) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <CustomerHeader />
        <main className="flex-1 max-w-md w-full mx-auto px-4 py-12 text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Token Not Found</h2>
          <p className="text-sm text-slate-600 mt-2 mb-6">
            {error || `We could not locate token '${tokenNumber}'. Please verify your token number.`}
          </p>
          <div className="space-y-3">
            <Link
              to="/check-token"
              className="block w-full py-3 px-4 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow hover:bg-emerald-700 transition"
            >
              Enter Another Token
            </Link>
            <Link
              to="/select-hospital"
              className="block w-full py-3 px-4 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition"
            >
              Join a New Queue
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Calculate Progress Percent for visual progress bar
  const isCalledOrServing = statusData.status === 'CALLED' || statusData.status === 'SERVING';
  const isServed = statusData.status === 'SERVED';
  const isCancelled = statusData.status === 'CANCELLED';
  const isSkipped = statusData.status === 'SKIPPED';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <CustomerHeader />

      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-5 sm:py-8 space-y-4">
        {/* Real-time Status Badge & Refresh Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
            <span className="text-xs font-semibold text-slate-600">
              {isConnected ? 'Real-Time Live Sync' : 'Connecting to Live Queue...'}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleShareToken}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium flex items-center space-x-1"
              title="Copy tracking link"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden xs:inline">{copied ? 'Copied' : 'Share'}</span>
            </button>

            <button
              onClick={() => fetchStatus(true)}
              disabled={refreshing}
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium flex items-center space-x-1"
            >
              <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
              <span className="hidden xs:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Tiered Live Alert Banners (Notifications 1, 2, 3) */}
        {isCalledOrServing && (
          <div className="bg-emerald-600 text-white rounded-2xl p-4 shadow-lg shadow-emerald-600/30 animate-bounce">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <Volume2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-extrabold text-base tracking-wide">IT'S YOUR TURN!</p>
                <p className="text-xs text-emerald-100 font-medium">
                  Please proceed immediately to <strong>{statusData.counter_name || 'the service counter'}</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {!isCalledOrServing && statusData.position > 0 && statusData.position <= 2 && (
          <div className="bg-amber-500 text-white rounded-2xl p-4 shadow-md">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-sm tracking-wide">Your turn is approaching!</p>
                <p className="text-xs text-amber-100">
                  You are next in line. Please proceed near the service counters.
                </p>
              </div>
            </div>
          </div>
        )}

        {!isCalledOrServing && statusData.position > 2 && statusData.position <= 5 && (
          <div className="bg-sky-600 text-white rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center space-x-2.5">
              <Bell className="w-4 h-4 text-sky-200 flex-shrink-0" />
              <p className="text-xs font-semibold">
                You are 5 positions away from your turn.
              </p>
            </div>
          </div>
        )}

        {isServed && (
          <div className="bg-blue-600 text-white rounded-2xl p-4 shadow-md flex items-center space-x-3">
            <CheckCircle2 className="w-6 h-6 flex-shrink-0 text-blue-200" />
            <div>
              <p className="font-bold text-sm">Service Completed</p>
              <p className="text-xs text-blue-100">Your token has been marked as served. Thank you!</p>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="bg-slate-700 text-white rounded-2xl p-4 shadow-md flex items-center space-x-3">
            <AlertTriangle className="w-6 h-6 flex-shrink-0 text-amber-300" />
            <div>
              <p className="font-bold text-sm">Queue Left / Cancelled</p>
              <p className="text-xs text-slate-300">This token is no longer active in the queue.</p>
            </div>
          </div>
        )}

        {/* PRIMARY DIGITAL TOKEN CARD */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl shadow-slate-200/60 relative overflow-hidden">
          {/* Subtle Hospital Emblem watermark */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {statusData.hospital_name}
              </div>
              <h2 className="text-base font-bold text-slate-900">
                {statusData.service_name}
              </h2>
            </div>

            {/* Status Pill */}
            <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase ${
              isCalledOrServing ? 'bg-emerald-100 text-emerald-800 animate-pulse' :
              isServed ? 'bg-blue-100 text-blue-800' :
              isCancelled ? 'bg-slate-200 text-slate-700' :
              isSkipped ? 'bg-red-100 text-red-800' :
              'bg-amber-100 text-amber-800'
            }`}>
              {statusData.status}
            </span>
          </div>

          {/* Token Display Box */}
          <div className="my-6 text-center">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
              YOUR DIGITAL TOKEN
            </div>
            <div className="inline-block token-display-box rounded-3xl px-8 py-5 text-white my-1 shadow-lg">
              <div className="text-4xl sm:text-6xl font-black token-highlight text-emerald-400 tracking-wider">
                {statusData.token}
              </div>
            </div>
          </div>

          {/* 4-Metric Grid */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-center">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Your Position</div>
              <div className="text-3xl font-black text-slate-900 font-mono mt-1">
                {isCalledOrServing ? '0' : (statusData.position || '—')}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">in queue</div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-center">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">People Ahead</div>
              <div className="text-3xl font-black text-slate-900 font-mono mt-1">
                {statusData.people_ahead}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">waiting before you</div>
            </div>

            <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-100 text-center">
              <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Estimated Wait</div>
              <div className="text-3xl font-black text-emerald-700 font-mono mt-1">
                {isCalledOrServing ? '0' : statusData.estimated_wait_minutes}
                <span className="text-sm font-medium ml-1">MIN</span>
              </div>
              <div className="text-[10px] text-emerald-600/80 mt-0.5">AI dynamic estimate</div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 text-center">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Now Serving</div>
              <div className="text-3xl font-black text-slate-800 font-mono mt-1">
                {statusData.now_serving || 'None'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">active at counter</div>
            </div>
          </div>

          {/* Queue Progress Chain */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2.5">
              <span>QUEUE SEQUENCE</span>
              <span className="text-[10px] text-slate-400">Now Serving → Your Turn</span>
            </div>

            <div className="flex items-center space-x-1.5 overflow-x-auto py-1 text-xs font-mono font-bold">
              {statusData.queue_progress && statusData.queue_progress.length > 0 ? (
                statusData.queue_progress.map((tok, idx) => {
                  const isCurrentToken = tok === statusData.token;
                  const isNowServingToken = tok === statusData.now_serving;
                  return (
                    <React.Fragment key={tok}>
                      <span className={`px-2.5 py-1.5 rounded-lg flex-shrink-0 transition-colors ${
                        isCurrentToken
                          ? 'bg-emerald-600 text-white ring-2 ring-emerald-400'
                          : isNowServingToken
                          ? 'bg-slate-900 text-emerald-400'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}>
                        {tok}
                      </span>
                      {idx < statusData.queue_progress.length - 1 && (
                        <span className="text-slate-300 font-sans">→</span>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <span className="text-slate-400 font-sans text-xs">Direct next in queue</span>
              )}
            </div>
          </div>

          {/* AI Waiting-Time Engine Details */}
          <div className="bg-gradient-to-r from-slate-50 to-emerald-50/30 rounded-2xl p-3.5 border border-slate-200/80 text-xs text-slate-600 space-y-1.5">
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center space-x-1 text-slate-700">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>AI Wait-Time Engine</span>
              </span>
              <span className="text-emerald-700 font-mono">
                {Math.round(statusData.confidence * 100)}% Confidence
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Recalculated in real time using active counters ({statusData.active_counters}), queue movement rate, and historical consultation durations.
            </p>
            <div className="text-[10px] text-slate-400 italic">
              Estimated wait: {statusData.estimated_wait_minutes} minutes • Updated just now. Predictions adapt dynamically to clinical complexity.
            </div>
          </div>

          {/* Action Buttons: Leave Queue & Notification Prompt */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
            {!notificationEnabled && (
              <button
                onClick={handleEnableNotifications}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center space-x-1.5 transition"
              >
                <Bell className="w-3.5 h-3.5 text-slate-600" />
                <span>Enable Alert Chime</span>
              </button>
            )}

            {statusData.status === 'WAITING' && (
              <button
                onClick={() => setLeaveModalOpen(true)}
                className="py-2.5 px-4 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 text-xs font-semibold flex items-center justify-center space-x-1 transition ml-auto"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Leave Queue</span>
              </button>
            )}
          </div>
        </div>

        {/* Info Card */}
        <div className="text-center text-xs text-slate-400 py-2">
          <span>Keep this tab open or save your token number (<strong>{statusData.token}</strong>). The screen updates automatically.</span>
        </div>
      </main>

      {/* Leave Queue Confirmation Modal */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Leave the Queue?</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to cancel token <strong>{tokenNumber}</strong>? Your position will be released to patients behind you.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setLeaveModalOpen(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition"
              >
                Keep My Place
              </button>
              <button
                onClick={handleLeaveQueue}
                disabled={leaving}
                className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition disabled:opacity-50"
              >
                {leaving ? 'Leaving...' : 'Yes, Leave Queue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

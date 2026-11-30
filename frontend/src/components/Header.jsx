import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Search, 
  Bell, 
  Cpu, 
  RotateCcw, 
  CheckCircle2, 
  ShieldCheck, 
  AlertTriangle,
  X
} from 'lucide-react';

export default function Header() {
  const { 
    searchQuery, 
    setSearchQuery, 
    currentRole, 
    notifications, 
    isNotificationsOpen, 
    setIsNotificationsOpen, 
    notify, 
    triggerRefresh,
    navigateToShipment 
  } = useApp();

  const [isResetting, setIsResetting] = useState(false);

  const handleReset = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      if (res.ok) {
        notify("Demo State Reset", "CargoConnect database restored to clean baseline.", "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Reset Failed", "Could not reset demo state.", "error");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <header className="h-16 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between sticky top-0 z-10 select-none">
      {/* Global Search Bar */}
      <div className="flex items-center gap-4 flex-1 max-w-lg">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by Shipment ID (e.g. CG-2026-001), Origin, Carrier, Port..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-[#0A192F] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")} 
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* ML Engine Status Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-[11px] font-semibold text-blue-800">
          <Cpu className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
          <span>AI Engine: <b>RF + IsolationForest (89.4% F1)</b></span>
        </div>

        {/* Reset Demo Button */}
        <button
          onClick={handleReset}
          disabled={isResetting}
          title="Reset database to demo baseline"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 transition-all"
        >
          <RotateCcw className={`w-3.5 h-3.5 text-slate-500 ${isResetting ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 relative transition-all"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-2 ring-2 ring-white"></span>
          </button>

          {/* Notifications Panel Dropdown */}
          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-[#E2E8F0] p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Operational Alerts</span>
                <span className="text-[10px] font-semibold bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full">3 New</span>
              </div>
              <div className="divide-y divide-slate-100 mt-2">
                {notifications.map(n => (
                  <div key={n.id} className="py-2.5 text-xs hover:bg-slate-50 rounded-lg p-2 transition-colors cursor-pointer" onClick={() => { setIsNotificationsOpen(false); navigateToShipment("CG-2026-001"); }}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
              <div className="pt-2 text-center border-t border-slate-100 mt-2">
                <button 
                  onClick={() => setIsNotificationsOpen(false)}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
                >
                  Close Alerts
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Stakeholder Profile Chip */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-lg">
            {currentRole.avatar}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-bold text-[#0A192F] leading-tight flex items-center gap-1">
              {currentRole.name}
              <ShieldCheck className="w-3 h-3 text-blue-500" />
            </div>
            <div className="text-[10px] font-medium text-slate-500">{currentRole.title}</div>
          </div>
        </div>
      </div>
    </header>
  );
}

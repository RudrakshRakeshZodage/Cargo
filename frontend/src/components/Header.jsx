import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import {
  Search,
  Bell,
  RotateCcw,
  X,
  ChevronDown,
  SlidersHorizontal,
  Check
} from 'lucide-react';

export default function Header() {
  const {
    searchQuery,
    setSearchQuery,
    activeTab,
    setActiveTab,
    selectedShipmentId,
    currentRole,
    setCurrentRole,
    notifications,
    markAllNotificationsRead,
    isNotificationsOpen,
    setIsNotificationsOpen,
    notify,
    triggerRefresh,
    navigateToShipment
  } = useApp();

  const [isResetting, setIsResetting] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;

  const tabTitles = {
    "ai-intelligence": "AI Intelligence",
    "shipments": "Shipments",
    "shipment-detail": `Shipments / ${selectedShipmentId}`,
    "documents": "Document Audit",
    "tasks": "Tasks & Handoffs",
    "settings": "Models & Settings"
  };

  const handleReset = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      if (res.ok) {
        notify("Baseline Restored", "Demonstration dataset reset to initial state.", "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Reset Failed", "Could not reach backend reset endpoint.", "error");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10 select-none shrink-0">
      {/* Left: Breadcrumb & Global Search */}
      <div className="flex items-center gap-5 flex-1 min-w-0">
        <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap">
          <span>CargoConnect</span>
          <span>/</span>
          <span className="font-semibold text-slate-900">{tabTitles[activeTab] || "Overview"}</span>
        </div>

        <div className="relative w-full max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Filter shipments by ID, origin, destination, or carrier..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (e.target.value && activeTab !== "shipments") {
                setActiveTab("shipments");
              }
            }}
            className="w-full bg-[#F8FAFC] border border-slate-200 rounded-md pl-8 pr-8 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5">
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>Demo ML Engine</span>
        </div>

        <button
          onClick={handleReset}
          disabled={isResetting}
          title="Restore initial demonstration records"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors"
        >
          <RotateCcw className={`w-3.5 h-3.5 text-slate-500 ${isResetting ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Reset Data</span>
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => {
              setIsNotificationsOpen(!isNotificationsOpen);
              setIsProfileOpen(false);
            }}
            className="w-8 h-8 rounded-md border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 relative transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-rose-600 absolute top-1.5 right-1.5 ring-2 ring-white"></span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-slate-200 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">Alerts ({unreadCount} unread)</span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-blue-600 hover:text-blue-700"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {notifications.map(n => (
                  <div
                    key={n.id}
                    onClick={() => {
                      setIsNotificationsOpen(false);
                      navigateToShipment(n.shipmentId);
                    }}
                    className={`px-4 py-3 text-xs hover:bg-slate-50 cursor-pointer transition-colors ${!n.read ? "bg-blue-50/30" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{n.title}</span>
                      <span className="text-[10px] text-slate-400 tabular">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                  </div>
                ))}
              </div>
              <div className="px-4 py-2 border-t border-slate-100 text-right">
                <button
                  onClick={() => setIsNotificationsOpen(false)}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative pl-2 border-l border-slate-200">
          <button
            onClick={() => {
              setIsProfileOpen(!isProfileOpen);
              setIsNotificationsOpen(false);
            }}
            className="flex items-center gap-2 py-1 px-1.5 rounded-md hover:bg-slate-50 transition-colors"
          >
            <div className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-semibold ${currentRole.badgeClass}`}>
              {currentRole.initials}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-900 leading-tight">{currentRole.name}</div>
              <div className="text-[10px] text-slate-500 leading-tight">{currentRole.id}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-slate-200 z-50 py-1.5">
              <div className="px-3.5 py-2 border-b border-slate-100">
                <div className="text-xs font-semibold text-slate-900">{currentRole.name}</div>
                <div className="text-[11px] text-slate-500">{currentRole.title}</div>
              </div>
              <div className="px-3.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Switch Stakeholder View
              </div>
              {ROLES.map(role => (
                <button
                  key={role.id}
                  onClick={() => {
                    setCurrentRole(role);
                    setIsProfileOpen(false);
                    notify("Role Switched", `Now operating as ${role.id} (${role.name}).`, "info");
                  }}
                  className="w-full px-3.5 py-1.5 text-left text-xs hover:bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <div className="font-medium text-slate-800">{role.id}</div>
                    <div className="text-[10px] text-slate-500">{role.name}</div>
                  </div>
                  {currentRole.id === role.id && <Check className="w-3.5 h-3.5 text-blue-600" />}
                </button>
              ))}
              <div className="border-t border-slate-100 mt-1 pt-1">
                <button
                  onClick={() => {
                    setActiveTab("settings");
                    setIsProfileOpen(false);
                  }}
                  className="w-full px-3.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  <span>Models & System Settings</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

import React from 'react';
import { useApp, ROLES } from '../context/AppContext';
import {
  Activity,
  Package,
  FileText,
  CheckSquare,
  Play,
  SlidersHorizontal,
  ChevronDown,
  MessageSquare,
  Compass
} from 'lucide-react';

export default function Sidebar() {
  const { activeTab, setActiveTab, currentRole, setCurrentRole, setIsDemoTourOpen, setIsChatOpen } = useApp();

  const intelligenceNav = [
    { id: "ai-intelligence", label: "Intelligence Overview", icon: Activity },
  ];

  const operationsNav = [
    { id: "shipments", label: "Shipments", icon: Package },
    { id: "documents", label: "Document Audit", icon: FileText },
    { id: "tasks", label: "Tasks & Handoffs", icon: CheckSquare },
  ];

  const systemNav = [
    { id: "settings", label: "Models & Settings", icon: SlidersHorizontal },
  ];

  const renderNavButton = (item) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id || (activeTab === "shipment-detail" && item.id === "shipments");
    return (
      <button
        key={item.id}
        onClick={() => setActiveTab(item.id)}
        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors ${
          isActive
            ? "bg-[#EFF6FF] text-[#1D4ED8] font-semibold"
            : "text-slate-600 font-medium hover:text-[#0F172A] hover:bg-slate-100/70"
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#1D4ED8]" : "text-slate-400"}`} strokeWidth={1.75} />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <aside className="w-60 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0 select-none z-20 shrink-0">
      {/* Brand Mark */}
      <div className="h-14 px-4 border-b border-slate-200 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-md bg-[#0B1B32] flex items-center justify-center text-white shrink-0">
          <Compass className="w-4 h-4 text-blue-400" strokeWidth={2} />
        </div>
        <div className="leading-none">
          <div className="font-bold text-[#0F172A] text-sm tracking-tight">CargoConnect</div>
          <div className="text-[10px] font-medium text-slate-500 mt-0.5">Logistics Operations</div>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 py-4 px-3 space-y-5 overflow-y-auto">
        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Analytics</div>
          <div className="space-y-0.5">{intelligenceNav.map(renderNavButton)}</div>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Operations</div>
          <div className="space-y-0.5">{operationsNav.map(renderNavButton)}</div>
        </div>

        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Configuration</div>
          <div className="space-y-0.5">{systemNav.map(renderNavButton)}</div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="px-3 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Workspace Tools</div>
          <div className="space-y-1.5">
            <button
              onClick={() => setIsDemoTourOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left bg-[#F0F7FF] border border-blue-200/70 hover:border-blue-300 text-[#1E3A8A] transition-colors"
            >
              <Play className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-tight">Walkthrough Tour</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">Scenario CG-2026-001</div>
              </div>
            </button>

            <button
              onClick={() => setIsChatOpen(true)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-left bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold leading-tight">CargoAI Assistant</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">Query shipment database</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Stakeholder Switcher */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70">
        <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5 px-0.5">
          Active Role Perspective
        </label>
        <div className="relative">
          <select
            value={currentRole.id}
            onChange={(e) => {
              const r = ROLES.find(item => item.id === e.target.value);
              if (r) setCurrentRole(r);
            }}
            className="w-full appearance-none bg-white border border-slate-300 rounded-md pl-2.5 pr-7 py-1.5 text-xs font-medium text-slate-800 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
          >
            {ROLES.map(role => (
              <option key={role.id} value={role.id}>
                {role.id} — {role.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2 pointer-events-none" />
        </div>
        <div className="mt-2 flex items-center gap-2 px-0.5">
          <span className={`w-5 h-5 rounded text-[10px] font-semibold flex items-center justify-center shrink-0 ${currentRole.badgeClass}`}>
            {currentRole.initials}
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-800 truncate">{currentRole.title}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

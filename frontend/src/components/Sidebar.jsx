import React from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { 
  Sparkles, 
  Package, 
  FileText, 
  CheckSquare, 
  PlayCircle, 
  Settings, 
  Layers, 
  ChevronDown,
  BrainCircuit,
  Bot
} from 'lucide-react';

export default function Sidebar() {
  const { activeTab, setActiveTab, currentRole, setCurrentRole, setIsDemoTourOpen, setIsChatOpen } = useApp();

  const navItems = [
    { id: "ai-intelligence", label: "AI Intelligence", icon: Sparkles, badge: "CORE AI" },
    { id: "shipments", label: "Shipments", icon: Package },
    { id: "documents", label: "AI Document Hub", icon: FileText },
    { id: "tasks", label: "Task Coordination", icon: CheckSquare },
    { id: "settings", label: "AI Models & Config", icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#E2E8F0] flex flex-col h-screen sticky top-0 select-none z-20">
      {/* Brand Header */}
      <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[#0A192F] text-base tracking-tight">CargoConnect</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">AI</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Logistics Intelligence</p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 py-5 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">Platform Modules</div>
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id || (activeTab === "shipment-detail" && item.id === "shipments");
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? "bg-blue-50 text-blue-700 font-semibold shadow-sm border border-blue-100"
                  : "text-slate-600 hover:text-[#0A192F] hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="text-[9px] font-extrabold tracking-wide px-1.5 py-0.5 rounded bg-blue-600 text-white shadow-xs">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Interactive End-to-End Tour Trigger */}
        <div className="pt-5 px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">Interactive Demo</div>
        <button
          onClick={() => setIsDemoTourOpen(true)}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-blue-700 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 hover:bg-blue-100/70 transition-all text-left shadow-xs"
        >
          <PlayCircle className="w-4 h-4 text-blue-600 animate-pulse" />
          <div className="flex-1">
            <div className="font-semibold text-xs">Scenario Demo</div>
            <div className="text-[10px] text-blue-600/80">CG-2026-001 Walkthrough</div>
          </div>
        </button>

        {/* CargoAI Quick launcher */}
        <button
          onClick={() => setIsChatOpen(true)}
          className="w-full mt-2 flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-all text-left"
        >
          <Bot className="w-4 h-4 text-indigo-600" />
          <div className="flex-1">
            <div className="font-semibold text-xs">CargoAI Assistant</div>
            <div className="text-[10px] text-slate-500">Query Live DB Records</div>
          </div>
        </button>
      </div>

      {/* Role Switcher Section in Footer */}
      <div className="p-3.5 border-t border-[#E2E8F0] bg-slate-50/80">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">Active Stakeholder Persona</div>
        <div className="relative">
          <select
            value={currentRole.id}
            onChange={(e) => {
              const r = ROLES.find(item => item.id === e.target.value);
              if (r) setCurrentRole(r);
            }}
            className="w-full appearance-none bg-white border border-[#CBD5E1] rounded-xl px-3 py-2 pr-8 text-xs font-semibold text-[#0A192F] shadow-sm hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
          >
            {ROLES.map(role => (
              <option key={role.id} value={role.id}>
                {role.avatar} {role.id} ({role.name})
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
        </div>
        <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-1.5 px-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-ping"></span>
          <span>Logged in as <b>{currentRole.name}</b></span>
        </div>
      </div>
    </aside>
  );
}

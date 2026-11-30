import React, { createContext, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const AppContext = createContext();

export const ROLES = [
  { id: "Freight Forwarder", name: "Alex Morgan", title: "Operations Coordinator", initials: "AM", badgeClass: "bg-[#0F172A] text-white" },
  { id: "Exporter", name: "David Chen", title: "Export Logistics Director", initials: "DC", badgeClass: "bg-blue-700 text-white" },
  { id: "Customs Broker", name: "Elena Rostova", title: "Licensed Customs Specialist", initials: "ER", badgeClass: "bg-slate-700 text-white" },
  { id: "Transporter", name: "Marcus Vance", title: "Fleet Carrier Supervisor", initials: "MV", badgeClass: "bg-sky-700 text-white" },
  { id: "Consignee", name: "Jan de Jong", title: "Receiving Operations Lead", initials: "JJ", badgeClass: "bg-indigo-700 text-white" },
  { id: "Admin", name: "Sarah Connor", title: "Platform Administrator", initials: "SC", badgeClass: "bg-slate-800 text-white" }
];

export function AppProvider({ children }) {
  const [currentRole, setCurrentRole] = useState(ROLES[0]);
  const [activeTab, setActiveTab] = useState("ai-intelligence");
  const [selectedShipmentId, setSelectedShipmentId] = useState("CG-2026-001");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDemoTourOpen, setIsDemoTourOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [notifications, setNotifications] = useState([
    { id: 1, shipmentId: "CG-2026-003", title: "Delay Risk Escalation", message: "CG-2026-003 delay probability reached 88% at Suez Canal anchorage.", time: "10m ago", type: "critical", read: false },
    { id: 2, shipmentId: "CG-2026-001", title: "Document Compliance Flag", message: "CG-2026-001 Commercial Invoice requires Incoterms verification.", time: "35m ago", type: "warning", read: false },
    { id: 3, shipmentId: "CG-2026-002", title: "Customs Gate Cleared", message: "CG-2026-002 completed Frankfurt air freight security clearance.", time: "1h ago", type: "success", read: true }
  ]);

  const notify = (title, message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const triggerRefresh = () => {
    setRefreshKey(k => k + 1);
  };

  const navigateToShipment = (shipmentId, tab = "shipment-detail") => {
    setSelectedShipmentId(shipmentId);
    setActiveTab(tab);
  };

  return (
    <AppContext.Provider value={{
      currentRole,
      setCurrentRole,
      activeTab,
      setActiveTab,
      selectedShipmentId,
      setSelectedShipmentId,
      navigateToShipment,
      searchQuery,
      setSearchQuery,
      isDemoTourOpen,
      setIsDemoTourOpen,
      isChatOpen,
      setIsChatOpen,
      isNotificationsOpen,
      setIsNotificationsOpen,
      notifications,
      markAllNotificationsRead,
      notify,
      triggerRefresh,
      refreshKey
    }}>
      {children}

      {/* Clean Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => {
          const Icon =
            toast.type === "success" ? CheckCircle2 :
            toast.type === "warning" ? AlertTriangle :
            toast.type === "error" || toast.type === "critical" ? XCircle : Info;

          const borderAccent =
            toast.type === "success" ? "border-l-emerald-600" :
            toast.type === "warning" ? "border-l-amber-500" :
            toast.type === "error" || toast.type === "critical" ? "border-l-rose-600" : "border-l-blue-600";

          const iconColor =
            toast.type === "success" ? "text-emerald-600" :
            toast.type === "warning" ? "text-amber-600" :
            toast.type === "error" || toast.type === "critical" ? "text-rose-600" : "text-blue-600";

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto bg-white border border-slate-200 border-l-4 ${borderAccent} rounded-lg shadow-lg p-3.5 flex items-start gap-3`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-slate-900">{toast.title}</div>
                <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{toast.message}</div>
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}

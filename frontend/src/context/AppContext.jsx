import React, { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

export const ROLES = [
  { id: "Freight Forwarder", name: "Alex Morgan", title: "Operations Coordinator", avatar: "👨‍💼" },
  { id: "Exporter", name: "David Chen", title: "Apex Logistics Director", avatar: "🏢" },
  { id: "Customs Broker", name: "Elena Rostova", title: "Licensed Customs Specialist", avatar: "⚖️" },
  { id: "Transporter", name: "Marcus Vance", title: "Fleet Carrier Supervisor", avatar: "🚛" },
  { id: "Consignee", name: "Jan de Jong", title: "EuroTech Receiving Manager", avatar: "📦" },
  { id: "Admin", name: "Sarah Connor", title: "Global Platform Administrator", avatar: "🛡️" }
];

export function AppProvider({ children }) {
  const [currentRole, setCurrentRole] = useState(ROLES[0]); // Default Freight Forwarder
  const [activeTab, setActiveTab] = useState("ai-intelligence"); // Default to CargoConnect AI Intelligence
  const [selectedShipmentId, setSelectedShipmentId] = useState("CG-2026-001");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDemoTourOpen, setIsDemoTourOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const notify = (title, message, type = "info") => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const triggerRefresh = () => {
    setRefreshKey(k => k + 1);
  };

  const navigateToShipment = (shipmentId, tab = "shipment-detail") => {
    setSelectedShipmentId(shipmentId);
    setActiveTab(tab);
  };

  const notifications = [
    { id: 1, title: "AI Delay Alert", message: "CG-2026-003 delay probability increased to 88% due to Suez anchor stall.", time: "10m ago", type: "critical" },
    { id: 2, title: "Document Review Needed", message: "CG-2026-001 Commercial Invoice has missing Incoterms.", time: "35m ago", type: "warning" },
    { id: 3, title: "Vessel Clearance Verified", message: "CG-2026-002 completed Frankfurt air freight scan.", time: "1h ago", type: "success" }
  ];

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
      notify,
      triggerRefresh,
      refreshKey
    }}>
      {children}
      
      {/* Toast container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-xl shadow-lg border backdrop-blur-md flex items-start gap-3 transition-all transform translate-y-0 ${
              toast.type === "success" ? "bg-emerald-50/95 border-emerald-200 text-emerald-900" :
              toast.type === "error" || toast.type === "critical" ? "bg-rose-50/95 border-rose-200 text-rose-900" :
              toast.type === "warning" ? "bg-amber-50/95 border-amber-200 text-amber-900" :
              "bg-blue-50/95 border-blue-200 text-blue-900"
            }`}
          >
            <div className="text-xl">
              {toast.type === "success" ? "✓" : toast.type === "warning" ? "⚠️" : toast.type === "error" ? "✕" : "ℹ️"}
            </div>
            <div className="flex-1 text-sm">
              <div className="font-semibold">{toast.title}</div>
              <div className="text-xs opacity-90 mt-0.5">{toast.message}</div>
            </div>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}

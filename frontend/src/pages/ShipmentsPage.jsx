import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Sparkles, 
  ArrowRight, 
  Clock, 
  Truck, 
  RefreshCw, 
  X,
  Trash2,
  Calendar,
  Layers
} from 'lucide-react';

export default function ShipmentsPage() {
  const { navigateToShipment, notify, refreshKey, triggerRefresh, searchQuery } = useApp();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filterMode, setFilterMode] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterRisk, setFilterRisk] = useState("All");

  // New Shipment Form State
  const [formData, setFormData] = useState({
    id: `CG-2026-${Math.floor(Math.random() * 900 + 100)}`,
    title: "",
    origin: "",
    destination: "",
    transport_mode: "Air",
    distance_km: 4500,
    weight_kg: 2500,
    volume_cbm: 14,
    consignee_name: "Apex Logistics Europe B.V.",
    shipper_name: "TransGlobal Electronics Ltd.",
    carrier_name: "Qatar Airways Cargo",
    departure_date: new Date().toISOString().slice(0, 16),
    estimated_delivery: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16)
  });

  useEffect(() => {
    fetchShipments();
  }, [refreshKey]);

  const fetchShipments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shipments');
      const data = await res.json();
      setShipments(data);
    } catch (e) {
      notify("Error", "Could not load shipments", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/shipments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          status: "Booked",
          current_location: `${formData.origin} Cargo Terminal`,
          progress_pct: 10.0,
          departure_date: new Date(formData.departure_date).toISOString(),
          estimated_delivery: new Date(formData.estimated_delivery).toISOString()
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Creation failed");
      }

      notify("Shipment Created", `Shipment ${formData.id} successfully created.`, "success");
      setIsCreateOpen(false);
      triggerRefresh();
      navigateToShipment(formData.id, "shipment-detail");
    } catch (err) {
      notify("Creation Error", err.message, "error");
    }
  };

  const handleDelete = async (shipmentId) => {
    if (!window.confirm(`Are you sure you want to delete shipment ${shipmentId}?`)) return;
    try {
      const res = await fetch(`/api/shipments/${shipmentId}`, { method: 'DELETE' });
      if (res.ok) {
        notify("Shipment Deleted", `Shipment ${shipmentId} removed.`, "info");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Could not delete shipment.", "error");
    }
  };

  const filtered = shipments.filter(s => {
    if (filterMode !== "All" && s.transport_mode !== filterMode) return false;
    if (filterStatus !== "All" && s.status !== filterStatus) return false;
    if (filterRisk !== "All" && s.risk_level !== filterRisk) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const match = s.id.toLowerCase().includes(q) ||
                    s.title.toLowerCase().includes(q) ||
                    s.origin.toLowerCase().includes(q) ||
                    s.destination.toLowerCase().includes(q) ||
                    s.carrier_name.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0A192F] tracking-tight">Shipments Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active multi-modal freight bookings, real-time telemetry tracking, and AI delay predictions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Shipment</span>
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="cargo-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-slate-600 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            Filters:
          </span>

          {/* Mode Filter */}
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="All">All Transport Modes</option>
            <option value="Ocean">Ocean Freight</option>
            <option value="Air">Air Freight</option>
            <option value="Road">Road Transit</option>
            <option value="Rail">Rail Intermodal</option>
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="Booked">Booked</option>
            <option value="Cargo Received">Cargo Received</option>
            <option value="Customs Clearance">Customs Clearance</option>
            <option value="In Transit">In Transit</option>
            <option value="Out for Delivery">Out for Delivery</option>
            <option value="Delivered">Delivered</option>
            <option value="Delayed">Delayed</option>
          </select>

          {/* Risk Level Filter */}
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="All">All Risk Levels</option>
            <option value="Low">Low Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="High">High Risk</option>
            <option value="Critical">Critical Risk</option>
          </select>
        </div>

        <div className="text-[11px] font-semibold text-slate-500">
          Showing <b>{filtered.length}</b> of {shipments.length} consignments
        </div>
      </div>

      {/* Shipments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(s => {
          const badgeClass = 
            s.risk_level === "Critical" ? "badge-critical" :
            s.risk_level === "High" ? "badge-high" :
            s.risk_level === "Medium" ? "badge-medium" : "badge-low";

          return (
            <div key={s.id} className="cargo-card p-5 flex flex-col justify-between cargo-card-hover">
              <div>
                {/* Card Top: ID, Status, Risk Badge */}
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {s.id}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {s.status}
                    </span>
                    <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${badgeClass}`}>
                      {s.risk_level}
                    </span>
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 text-sm leading-snug truncate" title={s.title}>
                  {s.title}
                </h3>

                <div className="text-xs text-slate-600 font-semibold mt-2">
                  {s.origin} ➔ {s.destination}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {s.transport_mode} • {s.carrier_name}
                </div>

                {/* Progress Bar */}
                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold">
                    <span className="text-slate-500">Route Progress</span>
                    <span className="font-mono text-slate-800">{s.progress_pct.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: `${s.progress_pct}%` }} />
                  </div>
                </div>

                {/* ML Predictions Snapshot */}
                <div className="grid grid-cols-2 gap-2 mt-4 p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Delay Prob:</span>
                    <span className="font-bold text-slate-800 font-mono">{s.delay_probability.toFixed(0)}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">ETA Slippage:</span>
                    <span className="font-bold font-mono text-slate-800">
                      {s.predicted_delay_hours > 0 ? `+${s.predicted_delay_hours.toFixed(1)}h` : "On Time"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  onClick={() => handleDelete(s.id)}
                  className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                  title="Delete Shipment"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigateToShipment(s.id, "shipment-detail")}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <span>View & AI Analysis</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Shipment Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Create New Freight Consignment</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateShipment} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Shipment ID</label>
                  <input
                    type="text"
                    required
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Transport Mode</label>
                  <select
                    value={formData.transport_mode}
                    onChange={(e) => setFormData({ ...formData, transport_mode: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="Ocean">Ocean Freight</option>
                    <option value="Air">Air Freight</option>
                    <option value="Road">Road Transit</option>
                    <option value="Rail">Rail Intermodal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Consignment Title / Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Medical Diagnostic Ultrasound Equipment"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Origin City / Port</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Singapore, SG"
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Destination City / Port</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Amsterdam, NL"
                    value={formData.destination}
                    onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={formData.weight_kg}
                    onChange={(e) => setFormData({ ...formData, weight_kg: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Volume (CBM)</label>
                  <input
                    type="number"
                    value={formData.volume_cbm}
                    onChange={(e) => setFormData({ ...formData, volume_cbm: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Distance (km)</label>
                  <input
                    type="number"
                    value={formData.distance_km}
                    onChange={(e) => setFormData({ ...formData, distance_km: Number(e.target.value) })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Carrier Name</label>
                  <input
                    type="text"
                    value={formData.carrier_name}
                    onChange={(e) => setFormData({ ...formData, carrier_name: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Consignee Name</label>
                  <input
                    type="text"
                    value={formData.consignee_name}
                    onChange={(e) => setFormData({ ...formData, consignee_name: e.target.value })}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md shadow-blue-500/20"
                >
                  Create Shipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  Plus,
  Filter,
  ArrowRight,
  X,
  Trash2,
  LayoutGrid,
  List as ListIcon
} from 'lucide-react';

export default function ShipmentsPage() {
  const { navigateToShipment, notify, refreshKey, triggerRefresh, searchQuery } = useApp();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [viewMode, setViewMode] = useState("table"); // table | grid
  const [filterMode, setFilterMode] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterRisk, setFilterRisk] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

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
      notify("Error", "Could not load shipments.", "error");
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

      notify("Shipment Created", `Consignment ${formData.id} saved.`, "success");
      setIsCreateOpen(false);
      triggerRefresh();
      navigateToShipment(formData.id, "shipment-detail");
    } catch (err) {
      notify("Creation Error", err.message, "error");
    }
  };

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    try {
      const res = await fetch(`/api/shipments/${pendingDeleteId}`, { method: 'DELETE' });
      if (res.ok) {
        notify("Shipment Removed", `Consignment ${pendingDeleteId} deleted.`, "info");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Could not delete shipment.", "error");
    } finally {
      setPendingDeleteId(null);
    }
  };

  const filtered = useMemo(() => {
    const list = shipments.filter(s => {
      if (filterMode !== "All" && s.transport_mode !== filterMode) return false;
      if (filterStatus !== "All" && s.status !== filterStatus) return false;
      if (filterRisk !== "All" && s.risk_level !== filterRisk) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          s.id.toLowerCase().includes(q) ||
          s.title.toLowerCase().includes(q) ||
          s.origin.toLowerCase().includes(q) ||
          s.destination.toLowerCase().includes(q) ||
          s.carrier_name.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (sortBy === "risk") {
      return [...list].sort((a, b) => b.risk_score - a.risk_score);
    }
    if (sortBy === "delay") {
      return [...list].sort((a, b) => b.delay_probability - a.delay_probability);
    }
    return list;
  }, [shipments, filterMode, filterStatus, filterRisk, searchQuery, sortBy]);

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">Shipments</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Active freight consignments, corridor tracking, and risk telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex border border-slate-200 rounded-md bg-white p-0.5">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded ${viewMode === "table" ? "bg-slate-100 text-slate-900" : "text-slate-400 hover:text-slate-700"}`}
              title="Table View"
            >
              <ListIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded ${viewMode === "grid" ? "bg-slate-100 text-slate-900" : "text-slate-400 hover:text-slate-700"}`}
              title="Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Shipment</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="cargo-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-slate-500 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Filter:
          </span>

          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            className="bg-[#F8FAFC] border border-slate-200 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All Modes</option>
            <option value="Ocean">Ocean</option>
            <option value="Air">Air</option>
            <option value="Road">Road</option>
            <option value="Rail">Rail</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-[#F8FAFC] border border-slate-200 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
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

          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="bg-[#F8FAFC] border border-slate-200 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All Risk Tiers</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-[#F8FAFC] border border-slate-200 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="newest">Sort: Latest</option>
            <option value="risk">Sort: Highest Risk</option>
            <option value="delay">Sort: Delay Prob</option>
          </select>
        </div>

        <div className="text-[11px] text-slate-500 tabular">
          Showing <strong className="text-slate-800">{filtered.length}</strong> of {shipments.length}
        </div>
      </div>

      {/* Table View */}
      {viewMode === "table" && (
        <div className="cargo-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 text-[10px]">
                <tr>
                  <th className="py-2.5 px-5">Shipment ID & Description</th>
                  <th className="py-2.5 px-4">Corridor</th>
                  <th className="py-2.5 px-4">Mode & Carrier</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Progress</th>
                  <th className="py-2.5 px-4">Risk Tier</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map(s => {
                  const badgeClass =
                    s.risk_level === "Critical" ? "badge-critical" :
                    s.risk_level === "High" ? "badge-high" :
                    s.risk_level === "Medium" ? "badge-medium" : "badge-low";

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5">
                        <button
                          onClick={() => navigateToShipment(s.id, "shipment-detail")}
                          className="font-mono font-semibold text-blue-700 hover:underline"
                        >
                          {s.id}
                        </button>
                        <div className="text-[11px] text-slate-600 truncate max-w-[220px]">{s.title}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {s.origin} -&gt; {s.destination}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div className="font-medium text-slate-800">{s.transport_mode}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[170px]">{s.carrier_name}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-[#1D4ED8] h-full rounded-full" style={{ width: `${s.progress_pct}%` }} />
                          </div>
                          <span className="font-mono text-[11px] text-slate-700">{s.progress_pct.toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular">
                        <span className={`px-2 py-0.5 rounded text-[11px] ${badgeClass}`}>
                          {s.risk_level} ({s.delay_probability.toFixed(0)}%)
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => navigateToShipment(s.id, "shipment-detail")}
                          className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium text-[11px]"
                        >
                          Inspect
                        </button>
                        <button
                          onClick={() => setPendingDeleteId(s.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors align-middle"
                          title="Delete shipment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grid View */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(s => {
            const badgeClass =
              s.risk_level === "Critical" ? "badge-critical" :
              s.risk_level === "High" ? "badge-high" :
              s.risk_level === "Medium" ? "badge-medium" : "badge-low";

            return (
              <div key={s.id} className="cargo-card-interactive p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">{s.id}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {s.status}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${badgeClass}`}>
                        {s.risk_level}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-semibold text-slate-900 text-sm truncate" title={s.title}>
                    {s.title}
                  </h3>
                  <div className="text-xs text-slate-700 mt-1.5 font-medium">
                    {s.origin} -&gt; {s.destination}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {s.transport_mode} · {s.carrier_name}
                  </div>

                  <div className="mt-3.5 space-y-1 tabular">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Route Progress</span>
                      <span className="font-mono text-slate-800">{s.progress_pct.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#1D4ED8] h-full rounded-full" style={{ width: `${s.progress_pct}%` }} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3.5 p-2.5 bg-[#F8FAFC] border border-slate-200 rounded-md text-[11px] tabular">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Delay Prob</span>
                      <span className="font-semibold text-slate-800 font-mono">{s.delay_probability.toFixed(0)}%</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">ETA Slippage</span>
                      <span className="font-semibold font-mono text-slate-800">
                        {s.predicted_delay_hours > 0 ? `+${s.predicted_delay_hours.toFixed(1)}h` : "On Schedule"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    onClick={() => setPendingDeleteId(s.id)}
                    className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                    title="Delete Shipment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => navigateToShipment(s.id, "shipment-detail")}
                    className="flex items-center gap-1 px-3 py-1 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white font-medium text-xs transition-colors"
                  >
                    <span>View Analysis</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-sm w-full p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Delete Shipment Record</h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to delete <span className="font-mono font-semibold">{pendingDeleteId}</span> and its associated tasks, documents, and audit history?
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPendingDeleteId(null)}
                className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Shipment Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-200 max-w-xl w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Create New Freight Consignment</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShipment} className="space-y-3.5 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Shipment ID</label>
                  <input
                    type="text"
                    required
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-mono font-semibold"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Transport Mode</label>
                  <select
                    value={formData.transport_mode}
                    onChange={(e) => setFormData({ ...formData, transport_mode: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-medium"
                  >
                    <option value="Ocean">Ocean Freight</option>
                    <option value="Air">Air Freight</option>
                    <option value="Road">Road Transit</option>
                    <option value="Rail">Rail Intermodal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Consignment Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Medical Diagnostic Ultrasound Equipment"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Origin City / Port</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Singapore, SG"
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Destination City / Port</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Amsterdam, NL"
                    value={formData.destination}
                    onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={formData.weight_kg}
                    onChange={(e) => setFormData({ ...formData, weight_kg: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 tabular"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Volume (CBM)</label>
                  <input
                    type="number"
                    value={formData.volume_cbm}
                    onChange={(e) => setFormData({ ...formData, volume_cbm: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 tabular"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Distance (km)</label>
                  <input
                    type="number"
                    value={formData.distance_km}
                    onChange={(e) => setFormData({ ...formData, distance_km: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Carrier Name</label>
                  <input
                    type="text"
                    value={formData.carrier_name}
                    onChange={(e) => setFormData({ ...formData, carrier_name: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Consignee Name</label>
                  <input
                    type="text"
                    value={formData.consignee_name}
                    onChange={(e) => setFormData({ ...formData, consignee_name: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3.5 py-1.5 rounded-md border border-slate-300 text-slate-600 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white font-semibold"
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

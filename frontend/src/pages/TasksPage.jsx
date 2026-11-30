import React, { useState, useEffect } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { 
  CheckSquare, 
  Plus, 
  Filter, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  ExternalLink,
  X
} from 'lucide-react';

export default function TasksPage() {
  const { currentRole, notify, triggerRefresh, refreshKey, navigateToShipment } = useApp();
  const [tasks, setTasks] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // New Task Form
  const [taskShipmentId, setTaskShipmentId] = useState("CG-2026-001");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskRole, setTaskRole] = useState("Customs Broker");
  const [taskPriority, setTaskPriority] = useState("High");

  useEffect(() => {
    fetchTasks();
  }, [refreshKey]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/shipments');
      const shipData = await res.json();
      setShipments(shipData);

      const allTasks = [];
      for (const s of shipData) {
        if (s.tasks) {
          allTasks.push(...s.tasks);
        }
      }
      setTasks(allTasks);
    } catch (e) {
      notify("Error", "Could not load tasks", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (task) => {
    const nextStatus = task.status === "Completed" ? "Pending" : "Completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        notify("Task Status Updated", `Task marked as ${nextStatus}.`, "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Failed to update task.", "error");
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipment_id: taskShipmentId,
          title: taskTitle,
          assigned_role: taskRole,
          priority: taskPriority
        })
      });
      if (!res.ok) throw new Error("Task creation failed");
      notify("Task Created", `Assigned '${taskTitle}' to ${taskRole}.`, "success");
      setIsCreateOpen(false);
      setTaskTitle("");
      triggerRefresh();
    } catch (e) {
      notify("Error", "Failed to create task", "error");
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filterRole !== "All" && t.assigned_role !== filterRole) return false;
    if (filterStatus !== "All" && t.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0A192F] tracking-tight">Multi-Stakeholder Task Coordination</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronized operational checklist connecting Exporters, Forwarders, Brokers, Carriers, and Consignees.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Assign New Task</span>
        </button>
      </div>

      {/* Filter Row */}
      <div className="cargo-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-slate-600 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            Filter By Role:
          </span>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="All">All Assigned Roles</option>
            {ROLES.map(r => (
              <option key={r.id} value={r.id}>{r.id}</option>
            ))}
          </select>

          <span className="font-bold text-slate-600 ml-2">Status:</span>
          {["All", "Pending", "In Progress", "Completed"].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                filterStatus === s
                  ? "bg-[#0A192F] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <span className="text-[11px] font-semibold text-slate-500">
          Showing <b>{filteredTasks.length}</b> tasks
        </span>
      </div>

      {/* Task List Table */}
      <div className="cargo-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-slate-500 font-bold uppercase tracking-wider border-b border-[#E2E8F0] text-[10px]">
              <tr>
                <th className="py-3 px-6 w-12">Done</th>
                <th className="py-3 px-4">Task Description</th>
                <th className="py-3 px-4">Shipment</th>
                <th className="py-3 px-4">Assigned Stakeholder</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredTasks.map(t => (
                <tr key={t.id} className="hover:bg-blue-50/30 transition-colors">
                  <td className="py-3.5 px-6">
                    <input
                      type="checkbox"
                      checked={t.status === "Completed"}
                      onChange={() => handleToggleTask(t)}
                      className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer"
                    />
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    <span className={t.status === "Completed" ? "line-through text-slate-400" : ""}>
                      {t.title}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      onClick={() => navigateToShipment(t.shipment_id)}
                      className="font-mono text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1"
                    >
                      <span>{t.shipment_id}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </button>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="text-base">{ROLES.find(r => r.id === t.assigned_role)?.avatar || "👤"}</span>
                      <span>{t.assigned_role}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      t.priority === "Urgent" ? "bg-rose-100 text-rose-800" :
                      t.priority === "High" ? "bg-orange-100 text-orange-800" :
                      "bg-slate-100 text-slate-700"
                    }`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === "Completed" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-blue-50 text-blue-700 border border-blue-200"
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <button
                      onClick={() => handleToggleTask(t)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        t.status === "Completed"
                          ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          : "bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                      }`}
                    >
                      {t.status === "Completed" ? "Re-open" : "Complete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Task Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Assign Operational Task</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Shipment</label>
                <select
                  value={taskShipmentId}
                  onChange={(e) => setTaskShipmentId(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-mono"
                >
                  {shipments.map(s => (
                    <option key={s.id} value={s.id}>{s.id} — {s.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Secure Phytosanitary Inspection Certificate"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Assigned Role</label>
                  <select
                    value={taskRole}
                    onChange={(e) => setTaskRole(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-semibold"
                  >
                    {ROLES.map(r => (
                      <option key={r.id} value={r.id}>{r.id}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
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
                  Create & Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

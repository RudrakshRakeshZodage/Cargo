import React, { useState, useEffect } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { Plus, Filter, ExternalLink, X } from 'lucide-react';

export default function TasksPage() {
  const { notify, triggerRefresh, refreshKey, navigateToShipment } = useApp();
  const [tasks, setTasks] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [filterRole, setFilterRole] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [taskShipmentId, setTaskShipmentId] = useState("CG-2026-001");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskRole, setTaskRole] = useState("Customs Broker");
  const [taskPriority, setTaskPriority] = useState("High");

  useEffect(() => {
    fetchTasks();
  }, [refreshKey]);

  const fetchTasks = async () => {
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
      notify("Error", "Could not load tasks.", "error");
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
        notify("Task Updated", `Marked as ${nextStatus}.`, "success");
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
      notify("Task Assigned", `Assigned '${taskTitle}' to ${taskRole}.`, "success");
      setIsCreateOpen(false);
      setTaskTitle("");
      triggerRefresh();
    } catch (e) {
      notify("Error", "Failed to create task.", "error");
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filterRole !== "All" && t.assigned_role !== filterRole) return false;
    if (filterStatus !== "All" && t.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">Tasks & Handoffs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational checklists synchronized across exporters, forwarders, customs brokers, and carriers.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Assign Task</span>
        </button>
      </div>

      {/* Filters */}
      <div className="cargo-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-slate-500 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Role:
          </span>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="bg-[#F8FAFC] border border-slate-200 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All Roles</option>
            {ROLES.map(r => (
              <option key={r.id} value={r.id}>{r.id}</option>
            ))}
          </select>

          <span className="font-medium text-slate-500 ml-1">Status:</span>
          {["All", "Pending", "In Progress", "Completed"].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                filterStatus === s
                  ? "bg-[#0F172A] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <span className="text-[11px] text-slate-500 tabular">
          Showing <strong className="text-slate-800">{filteredTasks.length}</strong> tasks
        </span>
      </div>

      {/* Task Table */}
      <div className="cargo-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 text-[10px]">
              <tr>
                <th className="py-2.5 px-5 w-10">Done</th>
                <th className="py-2.5 px-4">Task Description</th>
                <th className="py-2.5 px-4">Shipment</th>
                <th className="py-2.5 px-4">Assigned Role</th>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredTasks.map(t => {
                const roleObj = ROLES.find(r => r.id === t.assigned_role);
                return (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5">
                      <input
                        type="checkbox"
                        checked={t.status === "Completed"}
                        onChange={() => handleToggleTask(t)}
                        className="w-4 h-4 rounded text-blue-600 border-slate-300 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <span className={t.status === "Completed" ? "line-through text-slate-400" : ""}>
                        {t.title}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => navigateToShipment(t.shipment_id)}
                        className="font-mono text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{t.shipment_id}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded text-[10px] font-semibold flex items-center justify-center shrink-0 ${roleObj?.badgeClass || "bg-slate-700 text-white"}`}>
                          {roleObj?.initials || "OP"}
                        </span>
                        <span>{t.assigned_role}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        t.priority === "Urgent" ? "badge-critical" :
                        t.priority === "High" ? "badge-high" : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        t.status === "Completed" ? "badge-low" : "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        onClick={() => handleToggleTask(t)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                          t.status === "Completed"
                            ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            : "bg-[#1D4ED8] border-[#1D4ED8] hover:bg-blue-800 text-white"
                        }`}
                      >
                        {t.status === "Completed" ? "Re-open" : "Complete"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Task Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-200 max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">Assign Operational Task</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Target Shipment</label>
                <select
                  value={taskShipmentId}
                  onChange={(e) => setTaskShipmentId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-mono"
                >
                  {shipments.map(s => (
                    <option key={s.id} value={s.id}>{s.id} — {s.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Secure Phytosanitary Inspection Certificate"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Assigned Role</label>
                  <select
                    value={taskRole}
                    onChange={(e) => setTaskRole(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-medium"
                  >
                    {ROLES.map(r => (
                      <option key={r.id} value={r.id}>{r.id}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 font-medium"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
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
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

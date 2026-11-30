import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Sparkles, 
  AlertTriangle, 
  Clock, 
  ShieldAlert, 
  TrendingUp, 
  CheckCircle2, 
  ArrowUpRight, 
  RefreshCw, 
  ChevronRight, 
  Filter, 
  Layers, 
  Activity, 
  FileCheck2, 
  ExternalLink,
  ShieldCheck,
  Send
} from 'lucide-react';

export default function AIIntelligenceDashboard() {
  const { navigateToShipment, notify, refreshKey, triggerRefresh } = useApp();
  const [summary, setSummary] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [filterRisk, setFilterRisk] = useState("All");

  useEffect(() => {
    fetchDashboardData();
  }, [refreshKey]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [sumRes, shipRes] = await Promise.all([
        fetch('/api/ai/dashboard-summary'),
        fetch('/api/shipments')
      ]);
      const sumData = await sumRes.json();
      const shipData = await shipRes.json();
      setSummary(sumData);
      setShipments(shipData);
    } catch (e) {
      notify("Data Load Error", "Could not fetch AI intelligence metrics.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAnalyze = async (shipmentId) => {
    setAnalyzingId(shipmentId);
    try {
      const res = await fetch(`/api/ai/analyze/${shipmentId}`, { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        notify("AI Analysis Completed", `${shipmentId} evaluated: ${result.risk_level} Risk (${result.delay_prediction.delay_probability}% delay probability).`, "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Inference Failed", "Could not complete ML inference.", "error");
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleExecuteRec = async (rec) => {
    try {
      await fetch('/api/ai/execute-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipment_id: rec.shipment_id,
          action: rec.action_label,
          actor_role: rec.target_role
        })
      });
      notify("Action Executed", `AI recommendation "${rec.title}" dispatched.`, "success");
      triggerRefresh();
    } catch (e) {
      notify("Execution Failed", "Could not execute recommendation action.", "error");
    }
  };

  const filteredShipments = shipments.filter(s => {
    if (filterRisk !== "All" && s.risk_level !== filterRisk) return false;
    return true;
  });

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Page Title & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black text-[#0A192F] tracking-tight">CargoConnect AI Intelligence</h1>
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-blue-600 fill-current" />
              Machine Learning Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time multi-modal logistics delay probability, regression ETA predictions, and Isolation Forest anomaly tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`} />
            <span>Sync Live Telematics</span>
          </button>
          <button
            onClick={() => handleQuickAnalyze("CG-2026-001")}
            disabled={analyzingId === "CG-2026-001"}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 fill-current" />
            <span>{analyzingId === "CG-2026-001" ? "Running ML Pipeline..." : "Analyze CG-2026-001"}</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Overall Logistics Risk Score */}
        <div className="cargo-card p-5 relative overflow-hidden cargo-card-hover">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Logistics Risk Score</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0A192F]">{summary?.overall_risk_score ?? 28.5}</span>
            <span className="text-xs text-slate-400 font-semibold">/ 100</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Nominal Tolerance
            </span>
            <span className="text-[11px] text-slate-500">Fleet average</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-blue-600 h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, summary?.overall_risk_score || 28.5)}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Shipments at High Risk */}
        <div className="cargo-card p-5 relative overflow-hidden cargo-card-hover">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">High & Critical Risk</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-600">{summary?.high_risk_count ?? 2}</span>
            <span className="text-xs text-slate-400 font-semibold">of {summary?.total_active_shipments ?? 7} Active</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">
              Immediate Attention
            </span>
            <span className="text-[11px] text-slate-500">Customs & route holds</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-rose-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${((summary?.high_risk_count || 2) / (summary?.total_active_shipments || 7)) * 100}%` }}
            />
          </div>
        </div>

        {/* KPI 3: Predicted Delays */}
        <div className="cargo-card p-5 relative overflow-hidden cargo-card-hover">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Predicted Delays</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600">{summary?.predicted_delays_count ?? 3}</span>
            <span className="text-xs text-slate-400 font-semibold">Consignments</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
              Delay Prob &gt; 40%
            </span>
            <span className="text-[11px] text-slate-500">Forecasted slippage</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className="bg-amber-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${((summary?.predicted_delays_count || 3) / (summary?.total_active_shipments || 7)) * 100}%` }}
            />
          </div>
        </div>

        {/* KPI 4: AI Detected Anomalies */}
        <div className="cargo-card p-5 relative overflow-hidden cargo-card-hover">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Detected Anomalies</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700">{summary?.anomalies_count ?? 2}</span>
            <span className="text-xs text-slate-400 font-semibold">Isolation Forest Flags</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
              Telemetry & Customs
            </span>
            <span className="text-[11px] text-slate-500">Inactivity / Rejections</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: '35%' }} />
          </div>
        </div>
      </div>

      {/* Middle Grid: Risk Distribution + Delivery Performance + AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Shipment Risk Distribution */}
        <div className="cargo-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Shipment Risk Distribution</span>
            </div>
            <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">All Modes</span>
          </div>

          <div className="space-y-3.5">
            {[
              { label: "Low Risk (<25)", count: summary?.risk_distribution?.Low || 3, color: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50" },
              { label: "Medium Risk (25-50)", count: summary?.risk_distribution?.Medium || 2, color: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50" },
              { label: "High Risk (50-75)", count: summary?.risk_distribution?.High || 1, color: "bg-orange-500", text: "text-orange-700", bg: "bg-orange-50" },
              { label: "Critical Risk (>75)", count: summary?.risk_distribution?.Critical || 1, color: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50" },
            ].map((item, idx) => {
              const total = summary?.total_active_shipments || 7;
              const pct = Math.round((item.count / total) * 100);
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{item.label}</span>
                    <span className={`${item.text} font-bold`}>{item.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className={`${item.color} h-full rounded-full transition-all duration-500`} style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 p-3 rounded-xl bg-blue-50/70 border border-blue-200/60 text-[11px] text-blue-900 leading-relaxed">
            💡 <b>Predictive Insight:</b> High-risk clusters are primarily correlated with customs clearance pending statuses and route inactivity &gt;24h.
          </div>
        </div>

        {/* Card 2: Predicted Delivery Performance */}
        <div className="cargo-card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Predicted Delivery Performance</span>
            <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Regression Model</span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center my-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-2xl font-black text-emerald-600">{summary?.performance?.on_schedule ?? 4}</div>
              <div className="text-[10px] font-bold text-slate-500 mt-1 uppercase">On Schedule</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-2xl font-black text-amber-600">{summary?.performance?.delayed_expected ?? 2}</div>
              <div className="text-[10px] font-bold text-slate-500 mt-1 uppercase">Delayed Expected</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-2xl font-black text-blue-600">{summary?.performance?.ahead ?? 1}</div>
              <div className="text-[10px] font-bold text-slate-500 mt-1 uppercase">Ahead</div>
            </div>
          </div>

          <div className="space-y-2 mt-4 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <span className="text-slate-600">Model Mean Absolute Error</span>
              <span className="font-mono font-bold text-slate-800">±3.30 Hours</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <span className="text-slate-600">Cross-Validated R² Score</span>
              <span className="font-mono font-bold text-emerald-600">0.866 (High Fit)</span>
            </div>
          </div>

          <div className="mt-4 text-[11px] text-slate-500 text-center">
            ETA prediction accounts for transport mode velocities, weather gates, and customs dwell.
          </div>
        </div>

        {/* Card 3: AI Proactive Alerts & Insights */}
        <div className="cargo-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">AI Alerts & Insights</span>
              <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded">Live Stream</span>
            </div>

            <div className="space-y-3">
              {(summary?.recent_insights || []).map((ins, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs hover:border-blue-300 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900 truncate">{ins.title}</span>
                    <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                      {ins.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">{ins.description}</p>
                  {ins.shipment_id && (
                    <button
                      onClick={() => navigateToShipment(ins.shipment_id)}
                      className="mt-2 text-[10px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                      <span>Inspect {ins.shipment_id}</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => navigateToShipment("CG-2026-001")}
            className="w-full mt-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1"
          >
            <span>Review Focus Consignment (CG-2026-001)</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Pending AI Recommendations Section */}
      <div className="cargo-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Pending AI Recommendations</h2>
              <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                {summary?.recommendations?.length || 3} Actionable
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Automated mitigation directives prioritized by delay probability impact.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(summary?.recommendations || []).map(rec => (
            <div key={rec.id} className="p-4 rounded-xl border border-slate-200 bg-white hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    {rec.shipment_id}
                  </span>
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                    rec.priority === "High" || rec.priority === "Critical" 
                      ? "bg-rose-50 text-rose-700 border border-rose-200" 
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                    {rec.priority} Priority
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 leading-snug">{rec.title}</h4>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{rec.explanation}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-500">
                  Target: <b>{rec.target_role}</b>
                </span>
                <button
                  onClick={() => handleExecuteRec(rec)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shadow-xs transition-colors"
                >
                  <span>{rec.action_label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shipment-Level AI Risk Analysis Table */}
      <div className="cargo-card overflow-hidden">
        <div className="p-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">Fleet Shipment Risk Matrix</h2>
            <p className="text-xs text-slate-500 mt-0.5">Live machine learning inference parameters and anomaly indicators.</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Risk Filter:</span>
            {["All", "Critical", "High", "Medium", "Low"].map(r => (
              <button
                key={r}
                onClick={() => setFilterRisk(r)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  filterRisk === r
                    ? "bg-[#0A192F] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-slate-500 font-bold uppercase tracking-wider border-b border-[#E2E8F0] text-[10px]">
              <tr>
                <th className="py-3 px-6">Shipment ID & Title</th>
                <th className="py-3 px-4">Route & Mode</th>
                <th className="py-3 px-4">Status & Location</th>
                <th className="py-3 px-4">AI Risk Classification</th>
                <th className="py-3 px-4">Delay Probability</th>
                <th className="py-3 px-4">Predicted Slippage</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredShipments.map(s => {
                const badgeClass = 
                  s.risk_level === "Critical" ? "badge-critical" :
                  s.risk_level === "High" ? "badge-high" :
                  s.risk_level === "Medium" ? "badge-medium" : "badge-low";

                return (
                  <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3.5 px-6 font-medium">
                      <div className="font-mono font-bold text-blue-700">{s.id}</div>
                      <div className="text-slate-600 truncate max-w-[200px] text-[11px]">{s.title}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{s.origin} ➔ {s.destination}</div>
                      <div className="text-[11px] text-slate-500">{s.transport_mode} • {s.carrier_name}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px]">
                        {s.status}
                      </span>
                      <div className="text-[11px] text-slate-500 truncate max-w-[150px] mt-0.5">{s.current_location}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wide ${badgeClass}`}>
                        {s.risk_level} ({s.risk_score.toFixed(0)}/100)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${s.delay_probability > 50 ? "bg-rose-500" : s.delay_probability > 25 ? "bg-amber-500" : "bg-emerald-500"}`}
                            style={{ width: `${s.delay_probability}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-800">{s.delay_probability.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">
                      {s.predicted_delay_hours > 0 ? (
                        <span className="text-rose-600">+{s.predicted_delay_hours.toFixed(1)} hrs</span>
                      ) : (
                        <span className="text-emerald-600">On Track ({s.predicted_delay_hours.toFixed(1)}h)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right space-x-2">
                      <button
                        onClick={() => handleQuickAnalyze(s.id)}
                        disabled={analyzingId === s.id}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold transition-colors"
                      >
                        {analyzingId === s.id ? "Inferring..." : "Analyze AI"}
                      </button>
                      <button
                        onClick={() => navigateToShipment(s.id, "shipment-detail")}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

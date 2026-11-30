import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  AlertTriangle,
  Clock,
  ShieldAlert,
  ArrowUpRight,
  RefreshCw,
  ChevronRight,
  Activity,
  ArrowUpDown,
  Play
} from 'lucide-react';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function AIIntelligenceDashboard() {
  const { navigateToShipment, notify, refreshKey, triggerRefresh, currentRole } = useApp();
  const [summary, setSummary] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [filterRisk, setFilterRisk] = useState("All");
  const [chartModeFilter, setChartModeFilter] = useState("All");
  const [sortField, setSortField] = useState("risk_score");
  const [sortAsc, setSortAsc] = useState(false);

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
        notify(
          "Inference Complete",
          `${shipmentId}: ${result.risk_level} risk (${result.delay_prediction.delay_probability}% delay probability).`,
          "success"
        );
        triggerRefresh();
      }
    } catch (e) {
      notify("Inference Failed", "Could not run prediction pipeline.", "error");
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
          actor_role: currentRole.id || rec.target_role
        })
      });
      notify("Action Dispatched", `"${rec.title}" logged to ${rec.shipment_id} timeline.`, "success");
      triggerRefresh();
    } catch (e) {
      notify("Execution Failed", "Could not dispatch recommendation action.", "error");
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const filteredShipments = useMemo(() => {
    const base = shipments.filter(s => filterRisk === "All" || s.risk_level === filterRisk);
    return [...base].sort((a, b) => {
      const diff = (a[sortField] ?? 0) - (b[sortField] ?? 0);
      return sortAsc ? diff : -diff;
    });
  }, [shipments, filterRisk, sortField, sortAsc]);

  // Chart 1: Risk Distribution Doughnut
  const riskDist = summary?.risk_distribution || { Low: 0, Medium: 0, High: 0, Critical: 0 };
  const doughnutData = {
    labels: ['Low', 'Medium', 'High', 'Critical'],
    datasets: [
      {
        data: [riskDist.Low || 0, riskDist.Medium || 0, riskDist.High || 0, riskDist.Critical || 0],
        backgroundColor: ['#10B981', '#F59E0B', '#F97316', '#E11D48'],
        borderColor: '#FFFFFF',
        borderWidth: 2,
        hoverOffset: 4
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0F172A',
        padding: 10,
        titleFont: { size: 12, weight: '600' },
        bodyFont: { size: 11 },
        callbacks: {
          label: (ctx) => {
            const total = summary?.total_active_shipments || 1;
            const pct = Math.round((ctx.raw / total) * 100);
            return ` ${ctx.label}: ${ctx.raw} shipment(s) (${pct}%)`;
          }
        }
      }
    }
  };

  // Chart 2: Delay Probability by Shipment Bar Chart
  const chartShipments = useMemo(() => {
    return shipments
      .filter(s => chartModeFilter === "All" || s.transport_mode === chartModeFilter)
      .slice(0, 7);
  }, [shipments, chartModeFilter]);

  const barData = {
    labels: chartShipments.map(s => s.id.replace('CG-2026-', '#')),
    datasets: [
      {
        label: 'Delay Probability (%)',
        data: chartShipments.map(s => s.delay_probability),
        backgroundColor: chartShipments.map(s =>
          s.delay_probability >= 70 ? '#E11D48' :
          s.delay_probability >= 45 ? '#F97316' :
          s.delay_probability >= 25 ? '#F59E0B' : '#2563EB'
        ),
        borderRadius: 4,
        barThickness: 22
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0F172A',
        padding: 10,
        callbacks: {
          title: (items) => {
            const idx = items[0]?.dataIndex;
            const s = chartShipments[idx];
            return s ? `${s.id} (${s.origin} -> ${s.destination})` : '';
          },
          label: (ctx) => {
            const s = chartShipments[ctx.dataIndex];
            return [
              ` Delay Prob: ${ctx.raw.toFixed(1)}%`,
              ` Predicted Slippage: ${s?.predicted_delay_hours > 0 ? `+${s.predicted_delay_hours.toFixed(1)}h` : 'On Schedule'}`
            ];
          }
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748B', font: { size: 11, family: 'JetBrains Mono' } }
      },
      y: {
        min: 0,
        max: 100,
        grid: { color: '#F1F5F9' },
        ticks: {
          color: '#64748B',
          font: { size: 10 },
          callback: (val) => `${val}%`
        }
      }
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">CargoConnect AI Intelligence</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Delay probability modeling, ETA variance forecasting, and operational anomaly detection across active corridors.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => handleQuickAnalyze("CG-2026-001")}
            disabled={analyzingId === "CG-2026-001"}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{analyzingId === "CG-2026-001" ? "Analyzing..." : "Run Inference: CG-2026-001"}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cargo-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Overall Risk Index</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular">
            <span className="text-2xl font-bold text-slate-900">{summary?.overall_risk_score ?? 0}</span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Composite average across {summary?.total_active_shipments ?? 0} consignments
          </div>
        </div>

        <div className="cargo-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>High & Critical Risk</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular">
            <span className="text-2xl font-bold text-rose-600">{summary?.high_risk_count ?? 0}</span>
            <span className="text-xs text-slate-500">shipments flagged</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Customs holds or compliance issues
          </div>
        </div>

        <div className="cargo-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Predicted Delays</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular">
            <span className="text-2xl font-bold text-amber-600">{summary?.predicted_delays_count ?? 0}</span>
            <span className="text-xs text-slate-500">&gt; 40% probability</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Forecasted by Random Forest model
          </div>
        </div>

        <div className="cargo-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>AI-Detected Anomalies</span>
            <AlertTriangle className="w-4 h-4 text-slate-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular">
            <span className="text-2xl font-bold text-slate-900">{summary?.anomalies_count ?? 0}</span>
            <span className="text-xs text-slate-500">active outliers</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Isolation Forest telemetry & gate scan
          </div>
        </div>
      </div>

      {/* Charts & Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Risk Distribution Doughnut (4 cols) */}
        <div className="cargo-card p-5 lg:col-span-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[13px] font-semibold text-slate-900">Shipment Risk Distribution</h2>
            <span className="text-[11px] text-slate-500">Click tier to filter</span>
          </div>

          <div className="relative h-44 my-1">
            <Doughnut data={doughnutData} options={doughnutOptions} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-slate-900 tabular">{summary?.total_active_shipments ?? 0}</span>
              <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Shipments</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            {[
              { key: "Low", dot: "bg-emerald-500", count: riskDist.Low || 0 },
              { key: "Medium", dot: "bg-amber-500", count: riskDist.Medium || 0 },
              { key: "High", dot: "bg-orange-500", count: riskDist.High || 0 },
              { key: "Critical", dot: "bg-rose-600", count: riskDist.Critical || 0 },
            ].map(item => (
              <button
                key={item.key}
                onClick={() => setFilterRisk(filterRisk === item.key ? "All" : item.key)}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-md border text-xs transition-colors ${
                  filterRisk === item.key
                    ? "border-blue-500 bg-blue-50/70 text-slate-900 font-semibold"
                    : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${item.dot}`}></span>
                  <span>{item.key}</span>
                </span>
                <span className="font-mono font-semibold tabular">{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Delay Probability Bar Chart (5 cols) */}
        <div className="cargo-card p-5 lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3 gap-2">
            <div>
              <h2 className="text-[13px] font-semibold text-slate-900">Delay Probability by Consignment</h2>
              <p className="text-[11px] text-slate-500">Live Random Forest predictions across routes</p>
            </div>
            <select
              value={chartModeFilter}
              onChange={(e) => setChartModeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-md px-2 py-1 text-[11px] font-medium text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Modes</option>
              <option value="Ocean">Ocean</option>
              <option value="Air">Air</option>
              <option value="Road">Road</option>
              <option value="Rail">Rail</option>
            </select>
          </div>

          <div className="h-52">
            <Bar data={barData} options={barOptions} />
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Delivery Forecast: <strong className="text-slate-800">{summary?.performance?.on_schedule ?? 0} On Schedule</strong>, <strong className="text-amber-700">{summary?.performance?.delayed_expected ?? 0} Delayed</strong></span>
            <span className="font-mono">MAE ±3.3h</span>
          </div>
        </div>

        {/* Operational Insights & Anomalies (3 cols) */}
        <div className="cargo-card p-5 lg:col-span-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[13px] font-semibold text-slate-900">AI Insights & Alerts</h2>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">Live</span>
            </div>

            <div className="space-y-2.5">
              {(summary?.recent_insights || []).map((ins, idx) => (
                <div key={idx} className="p-2.5 rounded-md border border-slate-200 bg-[#F8FAFC] text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 truncate">{ins.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-snug">{ins.description}</p>
                  {ins.shipment_id && (
                    <button
                      onClick={() => navigateToShipment(ins.shipment_id)}
                      className="mt-1.5 text-[11px] font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-0.5"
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
            className="w-full mt-4 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors flex items-center justify-center gap-1"
          >
            <span>Open CG-2026-001 Analysis</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Pending Recommendations */}
      <div className="cargo-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[13px] font-semibold text-slate-900">Pending AI Recommendations</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Mitigation actions linked to live shipment conditions and stakeholder assignments.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular">
            {(summary?.recommendations || []).length} actionable
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(summary?.recommendations || []).slice(0, 3).map(rec => (
            <div key={rec.id} className="p-4 rounded-md border border-slate-200 bg-[#F8FAFC]/60 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <button
                    onClick={() => navigateToShipment(rec.shipment_id)}
                    className="font-mono text-[11px] font-semibold text-blue-700 hover:underline"
                  >
                    {rec.shipment_id}
                  </button>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                    rec.priority === "Critical" ? "badge-critical" :
                    rec.priority === "High" ? "badge-high" : "badge-medium"
                  }`}>
                    {rec.priority}
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-slate-900">{rec.title}</h4>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{rec.explanation}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Owner: <strong className="text-slate-700">{rec.target_role}</strong></span>
                <button
                  onClick={() => handleExecuteRec(rec)}
                  className="px-2.5 py-1 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-[11px] font-medium transition-colors"
                >
                  {rec.action_label}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fleet Risk Matrix Table */}
      <div className="cargo-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold text-slate-900">Fleet Risk Matrix</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Click column headers to sort by model risk score, delay probability, or predicted delay.</p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {["All", "Critical", "High", "Medium", "Low"].map(r => (
              <button
                key={r}
                onClick={() => setFilterRisk(r)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  filterRisk === r
                    ? "bg-[#0F172A] text-white"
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
            <thead className="bg-[#F8FAFC] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 text-[10px]">
              <tr>
                <th className="py-2.5 px-5">Shipment</th>
                <th className="py-2.5 px-4">Corridor & Mode</th>
                <th className="py-2.5 px-4">Operational Status</th>
                <th
                  onClick={() => handleSort("risk_score")}
                  className="py-2.5 px-4 cursor-pointer hover:text-slate-900 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    Risk Score
                    <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("delay_probability")}
                  className="py-2.5 px-4 cursor-pointer hover:text-slate-900 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    Delay Prob
                    <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort("predicted_delay_hours")}
                  className="py-2.5 px-4 cursor-pointer hover:text-slate-900 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    ETA Delta
                    <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="py-2.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredShipments.map(s => {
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
                      <div className="text-slate-600 truncate max-w-[210px] text-[11px]">{s.title}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{s.origin} -&gt; {s.destination}</div>
                      <div className="text-[11px] text-slate-500">{s.transport_mode} · {s.carrier_name}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                        {s.status}
                      </span>
                      <div className="text-[11px] text-slate-500 truncate max-w-[160px] mt-0.5">{s.current_location}</div>
                    </td>
                    <td className="py-3 px-4 tabular">
                      <span className={`px-2 py-0.5 rounded text-[11px] ${badgeClass}`}>
                        {s.risk_level} · {s.risk_score.toFixed(0)}
                      </span>
                    </td>
                    <td className="py-3 px-4 tabular">
                      <div className="flex items-center gap-2">
                        <div className="w-14 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${s.delay_probability > 50 ? "bg-rose-500" : s.delay_probability > 25 ? "bg-amber-500" : "bg-emerald-500"}`}
                            style={{ width: `${s.delay_probability}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-800">{s.delay_probability.toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular">
                      {s.predicted_delay_hours > 0 ? (
                        <span className="text-rose-600 font-medium">+{s.predicted_delay_hours.toFixed(1)}h</span>
                      ) : (
                        <span className="text-emerald-700 font-medium">{s.predicted_delay_hours.toFixed(1)}h</span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleQuickAnalyze(s.id)}
                        disabled={analyzingId === s.id}
                        className="px-2.5 py-1 rounded-md border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 text-[11px] font-medium transition-colors"
                      >
                        {analyzingId === s.id ? "Running..." : "Run AI"}
                      </button>
                      <button
                        onClick={() => navigateToShipment(s.id, "shipment-detail")}
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium transition-colors"
                      >
                        Open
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

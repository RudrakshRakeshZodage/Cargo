import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  ArrowLeft,
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Truck,
  RefreshCw,
  ShieldCheck,
  Upload,
  Play,
  Info
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function ShipmentDetailPage() {
  const { selectedShipmentId, setActiveTab, currentRole, notify, triggerRefresh, refreshKey } = useApp();
  const [shipment, setShipment] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState("ai-analysis");
  const [loading, setLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [newStatus, setNewStatus] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newProgress, setNewProgress] = useState(50);
  const [updateNotes, setUpdateNotes] = useState("");

  useEffect(() => {
    fetchShipmentDetails();
  }, [selectedShipmentId, refreshKey]);

  const fetchShipmentDetails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/shipments/${selectedShipmentId}`);
      if (!res.ok) throw new Error("Shipment not found");
      const data = await res.json();
      setShipment(data);
      setNewStatus(data.status);
      setNewLocation(data.current_location);
      setNewProgress(data.progress_pct);

      if (data.last_ai_analysis) {
        runInference(false);
      }
    } catch (e) {
      notify("Error", "Could not load shipment details.", "error");
    } finally {
      setLoading(false);
    }
  };

  const runInference = async (showNotification = true) => {
    setIsAnalyzing(true);
    try {
      const res = await fetch(`/api/ai/analyze/${selectedShipmentId}`, { method: 'POST' });
      if (!res.ok) throw new Error("Inference pipeline failed");
      const result = await res.json();
      setAnalysis(result);
      if (showNotification) {
        notify(
          "Analysis Persisted",
          `${selectedShipmentId}: ${result.risk_level} risk (${result.delay_prediction.delay_probability}% delay probability).`,
          "success"
        );
        triggerRefresh();
      }
    } catch (e) {
      if (showNotification) {
        notify("Inference Failed", "Error calling AI prediction pipeline.", "error");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/shipments/${selectedShipmentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          current_location: newLocation,
          progress_pct: Number(newProgress),
          actor_role: currentRole.id,
          notes: updateNotes || `Updated by ${currentRole.name}`
        })
      });
      if (res.ok) {
        notify("Status Updated", `Shipment transitioned to '${newStatus}'.`, "success");
        setUpdateNotes("");
        triggerRefresh();
      }
    } catch (e) {
      notify("Update Error", "Failed to update shipment status.", "error");
    }
  };

  const handleDocumentAction = async (docId, actionStatus) => {
    try {
      const res = await fetch(`/api/documents/${docId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: actionStatus,
          actor_role: currentRole.id,
          rejection_reason: actionStatus === "Rejected" ? "HSN tariff classification does not match shipping manifest." : null
        })
      });
      if (res.ok) {
        notify("Document Updated", `Document marked as ${actionStatus}.`, "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Failed to update document.", "error");
    }
  };

  const handleTaskToggle = async (task) => {
    const nextStatus = task.status === "Completed" ? "Pending" : "Completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        notify("Task Updated", `Task marked as ${nextStatus}.`, "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Failed to toggle task.", "error");
    }
  };

  if (loading || !shipment) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-600 mb-2" />
        Loading shipment record...
      </div>
    );
  }

  const badgeClass =
    shipment.risk_level === "Critical" ? "badge-critical" :
    shipment.risk_level === "High" ? "badge-high" :
    shipment.risk_level === "Medium" ? "badge-medium" : "badge-low";

  const delayProb = analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability;
  const riskScore = analysis?.risk_score ?? shipment.risk_score;
  const predDelayHrs = analysis?.delay_prediction?.predicted_delay_hours ?? shipment.predicted_delay_hours;
  const missingDocsCount = (shipment.documents || []).filter(d => d.status !== "Approved" || d.validation_status !== "Verified").length;

  // Risk Trend Over Time Chart (chronological order from DB ai_analyses)
  const historyPoints = [...(shipment.ai_analyses || [])].sort(
    (a, b) => new Date(a.analyzed_at) - new Date(b.analyzed_at)
  );
  const trendData = {
    labels: historyPoints.length > 0
      ? historyPoints.map(pt => new Date(pt.analyzed_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))
      : ['Baseline', 'Current'],
    datasets: [
      {
        label: 'Risk Score',
        data: historyPoints.length > 0 ? historyPoints.map(pt => pt.risk_score) : [20, riskScore],
        borderColor: '#1D4ED8',
        backgroundColor: 'rgba(29, 78, 216, 0.08)',
        fill: true,
        tension: 0.3,
        pointRadius: 3.5,
        pointBackgroundColor: '#1D4ED8'
      },
      {
        label: 'Delay Probability (%)',
        data: historyPoints.length > 0 ? historyPoints.map(pt => pt.delay_probability) : [15, delayProb],
        borderColor: '#E11D48',
        backgroundColor: 'transparent',
        borderDash: [4, 4],
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: '#E11D48'
      }
    ]
  };

  const trendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { boxWidth: 10, font: { size: 11 }, color: '#475569' }
      },
      tooltip: { backgroundColor: '#0F172A', padding: 10 }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748B', font: { size: 10 } }
      },
      y: {
        min: 0,
        max: 100,
        grid: { color: '#F1F5F9' },
        ticks: { color: '#64748B', font: { size: 10 } }
      }
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            onClick={() => setActiveTab("shipments")}
            className="mt-0.5 p-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            title="Back to shipments"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-bold text-slate-900">{shipment.id}</span>
              <span className={`px-2 py-0.5 rounded text-[11px] tabular ${badgeClass}`}>
                {shipment.risk_level} Risk ({riskScore.toFixed(0)}/100)
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                {shipment.status}
              </span>
            </div>
            <h1 className="text-lg font-bold text-[#0F172A] mt-0.5">{shipment.title}</h1>
          </div>
        </div>

        <button
          onClick={() => runInference(true)}
          disabled={isAnalyzing}
          className="flex items-center gap-2 px-4 py-2 rounded-md bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors select-none self-start sm:self-auto"
        >
          <Play className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : "fill-current"}`} />
          <span>{isAnalyzing ? "Running Inference..." : "Analyze Shipment with AI"}</span>
        </button>
      </div>

      {/* Metadata Bar */}
      <div className="cargo-card px-5 py-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
        <div>
          <span className="text-slate-400 font-medium text-[11px]">Origin</span>
          <div className="font-semibold text-slate-800 mt-0.5">{shipment.origin}</div>
        </div>
        <div>
          <span className="text-slate-400 font-medium text-[11px]">Destination</span>
          <div className="font-semibold text-slate-800 mt-0.5">{shipment.destination}</div>
        </div>
        <div>
          <span className="text-slate-400 font-medium text-[11px]">Carrier & Mode</span>
          <div className="font-semibold text-slate-800 mt-0.5 truncate">{shipment.transport_mode} · {shipment.carrier_name}</div>
        </div>
        <div>
          <span className="text-slate-400 font-medium text-[11px]">Current Location</span>
          <div className="font-semibold text-slate-800 mt-0.5 truncate">{shipment.current_location}</div>
        </div>
        <div>
          <span className="text-slate-400 font-medium text-[11px]">Weight / Volume</span>
          <div className="font-semibold text-slate-800 mt-0.5 tabular">{shipment.weight_kg.toLocaleString()} kg / {shipment.volume_cbm} CBM</div>
        </div>
        <div>
          <span className="text-slate-400 font-medium text-[11px]">Consignee</span>
          <div className="font-semibold text-slate-800 mt-0.5 truncate">{shipment.consignee_name}</div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-medium overflow-x-auto">
        {[
          { id: "ai-analysis", label: "AI Analysis & Risk" },
          { id: "documents", label: `Documents (${shipment.documents?.length || 0})` },
          { id: "tasks", label: `Tasks (${shipment.tasks?.length || 0})` },
          { id: "timeline", label: `Audit Timeline (${shipment.timeline_events?.length || 0})` },
          { id: "edit", label: "Status Handoff" }
        ].map(tab => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`py-2.5 border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? "border-[#1D4ED8] text-[#1D4ED8] font-semibold"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AI ANALYSIS */}
      {activeSubTab === "ai-analysis" && (
        <div className="space-y-5">
          {/* Top 3 Prediction Readouts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="cargo-card p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-medium">Delay Probability</span>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">RandomForest</span>
              </div>
              <div className="flex items-baseline gap-2 tabular">
                <span className={`text-3xl font-bold ${
                  delayProb > 50 ? "text-rose-600" : delayProb > 25 ? "text-amber-600" : "text-emerald-600"
                }`}>
                  {delayProb.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-500">predicted likelihood</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    delayProb > 50 ? "bg-rose-500" : delayProb > 25 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${delayProb}%` }}
                />
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs">
                <span className="text-slate-500">Predicted Delay</span>
                <span className="font-mono font-semibold text-slate-900 tabular">
                  {predDelayHrs > 0 ? `+${predDelayHrs.toFixed(1)} hrs` : `${predDelayHrs.toFixed(1)} hrs`}
                </span>
              </div>
            </div>

            <div className="cargo-card p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-medium">Intelligent ETA Forecast</span>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">Regressor</span>
              </div>
              <div className="text-sm font-bold text-slate-900 tabular mt-1">
                {analysis?.eta_prediction?.predicted_eta
                  ? new Date(analysis.eta_prediction.predicted_eta).toLocaleString()
                  : shipment.predicted_eta
                  ? new Date(shipment.predicted_eta).toLocaleString()
                  : new Date(shipment.estimated_delivery).toLocaleString()}
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600 tabular">
                <div className="flex justify-between">
                  <span className="text-slate-500">Original Schedule</span>
                  <span>{new Date(shipment.estimated_delivery).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Uncertainty Range</span>
                  <span className="font-mono font-medium text-slate-900">±{analysis?.eta_prediction?.confidence_range_hours ?? 3.5} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Confidence Level</span>
                  <span className="font-mono font-medium text-emerald-700">{analysis?.eta_prediction?.confidence_level_pct ?? 89.2}%</span>
                </div>
              </div>
            </div>

            <div className="cargo-card p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span className="font-medium">Composite Risk & Compliance</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${badgeClass}`}>
                  {analysis?.risk_level ?? shipment.risk_level}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 tabular">
                <span className="text-3xl font-bold text-slate-900">{riskScore.toFixed(0)}</span>
                <span className="text-xs text-slate-400">/ 100</span>
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-600 tabular">
                <div className="flex justify-between">
                  <span className="text-slate-500">Customs Status</span>
                  <span className="font-medium text-slate-900">{shipment.customs_status} ({shipment.customs_duration_hours}h)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pending / Flagged Docs</span>
                  <span className="font-medium text-slate-900">{missingDocsCount} item(s)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Risk Trend Over Time Chart */}
          <div className="cargo-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-[13px] font-semibold text-slate-900">Risk & Delay Trend Over Time</h3>
                <p className="text-[11px] text-slate-500">Historical inference evaluations persisted for {shipment.id}</p>
              </div>
              <span className="text-[11px] font-mono text-slate-500 tabular">
                {historyPoints.length} checkpoint(s)
              </span>
            </div>
            <div className="h-52">
              <Line data={trendData} options={trendOptions} />
            </div>
          </div>

          {/* Contributing Factors & Anomalies */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="cargo-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-semibold text-slate-900">Contributing Risk Factors</h3>
                <span className="text-[11px] text-slate-400">Model weights</span>
              </div>
              <div className="space-y-2.5">
                {(analysis?.delay_prediction?.contributing_factors || [
                  { factor: "Customs Clearance Review", impact: "high", weight: 0.38, description: "Customs dwell exceeds 24h standard benchmark." },
                  { factor: "Missing Document Attribute", impact: "medium", weight: 0.24, description: "Incoterms omitted in Commercial Invoice." }
                ]).map((fac, idx) => (
                  <div key={idx} className="p-3 rounded-md border border-slate-200 bg-[#F8FAFC]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">{fac.factor}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded tabular ${
                        fac.impact === "high" ? "badge-critical" :
                        fac.impact === "medium" ? "badge-medium" : "badge-low"
                      }`}>
                        {fac.impact} ({(fac.weight * 100).toFixed(0)}%)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{fac.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="cargo-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-semibold text-slate-900">Detected Operational Anomalies</h3>
                <span className="text-[11px] text-slate-400">Isolation Forest</span>
              </div>
              <div className="space-y-2.5">
                {(analysis?.anomaly_detection?.anomalies?.length ? analysis.anomaly_detection.anomalies : [
                  {
                    anomaly_id: "ANOM-CUST-01",
                    type: "Customs Dwell Outlier",
                    severity: "High",
                    description: "Terminal dwell time exceeds 95th percentile for this port corridor.",
                    suggested_action: "Verify and approve corrected commercial invoice to unlock gate release."
                  }
                ]).map((anom, idx) => (
                  <div key={idx} className="p-3 rounded-md border border-rose-200 bg-rose-50/40">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                        {anom.type}
                      </span>
                      <span className="text-[10px] font-semibold badge-critical px-2 py-0.5 rounded">
                        {anom.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700 mt-1">{anom.description}</p>
                    <div className="mt-2 text-[11px] text-slate-800 bg-white px-2.5 py-1.5 rounded border border-rose-100">
                      <strong className="font-medium">Action:</strong> {anom.suggested_action}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="cargo-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[13px] font-semibold text-slate-900">Recommended Preventive Actions</h3>
              <span className="text-[11px] text-slate-400">Role-linked directives</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(analysis?.recommendations || [
                {
                  id: "REC-01",
                  title: "Verify Commercial Invoice Incoterms",
                  priority: "High",
                  explanation: "Approve or re-upload corrected Commercial Invoice to resolve customs hold.",
                  target_role: "Customs Broker",
                  action_label: "Open Documents"
                },
                {
                  id: "REC-02",
                  title: "Confirm Terminal Carrier Dispatch",
                  priority: "Medium",
                  explanation: "Coordinate carrier gate pickup schedule once clearance completes.",
                  target_role: "Transporter",
                  action_label: "View Tasks"
                }
              ]).map(rec => (
                <div key={rec.id} className="p-4 rounded-md border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-slate-900">{rec.title}</span>
                      <span className="text-[10px] font-semibold badge-medium px-2 py-0.5 rounded">{rec.priority}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{rec.explanation}</p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">Owner: <strong className="text-slate-800">{rec.target_role}</strong></span>
                    <button
                      onClick={() => {
                        if (rec.action_label.toLowerCase().includes("doc")) setActiveSubTab("documents");
                        else if (rec.action_label.toLowerCase().includes("task")) setActiveSubTab("tasks");
                        else notify("Directive Sent", `Notified ${rec.target_role} for ${shipment.id}.`, "success");
                      }}
                      className="px-2.5 py-1 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-[11px] font-medium transition-colors"
                    >
                      {rec.action_label}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DOCUMENTS */}
      {activeSubTab === "documents" && (
        <div className="cargo-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[13px] font-semibold text-slate-900">Compliance Documents & OCR Audit</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Extracted fields and validation flags compared against shipment master records.</p>
            </div>
            <button
              onClick={() => setActiveTab("documents")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-medium transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload in Document Audit</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {shipment.documents?.map(doc => {
              let parsedFields = {};
              try {
                parsedFields = JSON.parse(doc.extracted_fields_json || "{}");
              } catch (e) {}

              return (
                <div key={doc.id} className="py-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 text-xs">{doc.document_type} (v{doc.version})</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            doc.status === "Approved" ? "badge-low" :
                            doc.status === "Rejected" ? "badge-critical" : "badge-medium"
                          }`}>
                            {doc.status}
                          </span>
                          <span className="text-[11px] text-slate-500 tabular">
                            {(doc.confidence_score * 100).toFixed(0)}% OCR confidence
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">{doc.filename} · {doc.file_size}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {doc.status !== "Approved" && (
                        <button
                          onClick={() => handleDocumentAction(doc.id, "Approved")}
                          className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      {doc.status !== "Rejected" && (
                        <button
                          onClick={() => handleDocumentAction(doc.id, "Rejected")}
                          className="px-3 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-medium"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      {Object.entries(parsedFields).map(([k, v]) => (
                        <div key={k} className="p-2 bg-white rounded border border-slate-200">
                          <span className="text-slate-400 block capitalize">{k.replace(/_/g, ' ')}</span>
                          <span className="font-medium text-slate-800 font-mono">{String(v)}</span>
                        </div>
                      ))}
                    </div>

                    {doc.validation_status !== "Verified" && (
                      <div className="mt-2.5 p-2 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Validation flag: Missing Incoterms or weight delta detected against master booking.</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-500 flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Operational verification aid only; does not replace legally authoritative customs clearance certification.</span>
          </div>
        </div>
      )}

      {/* TAB 3: TASKS */}
      {activeSubTab === "tasks" && (
        <div className="cargo-card p-5 space-y-3">
          <h3 className="text-[13px] font-semibold text-slate-900">Stakeholder Operational Tasks</h3>
          <div className="divide-y divide-slate-200">
            {shipment.tasks?.map(task => (
              <div key={task.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={task.status === "Completed"}
                    onChange={() => handleTaskToggle(task)}
                    className="mt-0.5 w-4 h-4 rounded text-blue-600 border-slate-300 cursor-pointer"
                  />
                  <div>
                    <div className={`text-xs font-medium ${task.status === "Completed" ? "line-through text-slate-400" : "text-slate-900"}`}>
                      {task.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Owner: <strong className="text-slate-700">{task.assigned_role}</strong> · Priority: {task.priority}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleTaskToggle(task)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                    task.status === "Completed"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {task.status === "Completed" ? "Completed" : "Mark Complete"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TIMELINE */}
      {activeSubTab === "timeline" && (
        <div className="cargo-card p-5">
          <h3 className="text-[13px] font-semibold text-slate-900 mb-4">Audit & Activity Timeline</h3>
          <div className="relative pl-5 space-y-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {shipment.timeline_events?.map(ev => (
              <div key={ev.id} className="relative">
                <div className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-[#1D4ED8] ring-4 ring-white"></div>
                <div className="bg-[#F8FAFC] border border-slate-200 p-3.5 rounded-md">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{ev.title}</span>
                    <span className="text-[11px] text-slate-400 font-mono tabular">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{ev.description}</p>
                  <div className="mt-1.5 text-[11px] text-slate-500">
                    Actor: <span className="font-medium text-slate-700">{ev.actor_name}</span> ({ev.actor_role})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: STATUS HANDOFF */}
      {activeSubTab === "edit" && (
        <div className="cargo-card p-5 max-w-xl">
          <h3 className="text-[13px] font-semibold text-slate-900 mb-1">Update Operational Status</h3>
          <p className="text-[11px] text-slate-500 mb-4">Transition milestone state, waypoint location, and route completion.</p>

          <form onSubmit={handleStatusUpdate} className="space-y-4 text-xs">
            <div>
              <label className="font-medium text-slate-700 block mb-1">Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium"
              >
                <option value="Booked">Booked</option>
                <option value="Cargo Received">Cargo Received</option>
                <option value="Customs Clearance">Customs Clearance</option>
                <option value="In Transit">In Transit</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Delayed">Delayed</option>
              </select>
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">Current Waypoint / Terminal</label>
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1 tabular">Progress: {newProgress}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={newProgress}
                onChange={(e) => setNewProgress(e.target.value)}
                className="w-full cursor-pointer accent-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">Handoff Notes</label>
              <textarea
                value={updateNotes}
                onChange={(e) => setUpdateNotes(e.target.value)}
                rows={3}
                placeholder="Optional operational context for the audit log..."
                className="w-full bg-white border border-slate-300 rounded-md p-2.5 text-xs"
              />
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white font-semibold text-xs transition-colors"
            >
              Save Status Update
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

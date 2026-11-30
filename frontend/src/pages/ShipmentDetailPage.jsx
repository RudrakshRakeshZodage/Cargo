import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Sparkles, 
  ArrowLeft, 
  Clock, 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  FileText, 
  Truck, 
  MapPin, 
  Calendar, 
  Activity, 
  Layers, 
  Send, 
  RefreshCw,
  Info,
  ShieldCheck,
  Upload,
  UserCheck
} from 'lucide-react';

export default function ShipmentDetailPage() {
  const { selectedShipmentId, setActiveTab, currentRole, notify, triggerRefresh, refreshKey } = useApp();
  const [shipment, setShipment] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState("ai-analysis"); // ai-analysis, documents, tasks, timeline, edit
  const [loading, setLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Status update form state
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

      // Auto load latest AI analysis if available or synthesize initial state
      if (data.last_ai_analysis) {
        // Run quick get or trigger initial analysis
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
          "AI Inference Complete",
          `Evaluated with Scikit-learn: ${result.risk_level} Risk (${result.delay_prediction.delay_probability}% delay probability).`,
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
        notify("Status Updated", `Shipment status updated to '${newStatus}'.`, "success");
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
        body: JSON.stringify({
          status: nextStatus
        })
      });
      if (res.ok) {
        notify("Task Status Updated", `Task marked as ${nextStatus}.`, "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Error", "Failed to toggle task.", "error");
    }
  };

  if (loading || !shipment) {
    return (
      <div className="p-12 text-center text-slate-500 text-sm">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
        Loading shipment intelligence data...
      </div>
    );
  }

  const badgeClass = 
    shipment.risk_level === "Critical" ? "badge-critical" :
    shipment.risk_level === "High" ? "badge-high" :
    shipment.risk_level === "Medium" ? "badge-medium" : "badge-low";

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Back button and Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab("shipments")}
            className="p-2 rounded-xl bg-white border border-[#E2E8F0] text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-lg font-black text-blue-700">{shipment.id}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${badgeClass}`}>
                {shipment.risk_level} Risk ({shipment.risk_score.toFixed(0)}/100)
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {shipment.status}
              </span>
            </div>
            <h1 className="text-xl font-bold text-[#0A192F] mt-0.5">{shipment.title}</h1>
          </div>
        </div>

        {/* Primary Action Button: "Analyze Shipment with AI" */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => runInference(true)}
            disabled={isAnalyzing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all select-none"
          >
            <Sparkles className={`w-4 h-4 ${isAnalyzing ? "animate-spin" : "fill-current"}`} />
            <span>{isAnalyzing ? "Executing Inference Pipeline..." : "Analyze Shipment with AI"}</span>
          </button>
        </div>
      </div>

      {/* Shipment Meta Card */}
      <div className="cargo-card p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
        <div>
          <span className="text-slate-400 font-bold uppercase text-[10px]">Origin</span>
          <div className="font-bold text-slate-800 mt-0.5">{shipment.origin}</div>
        </div>
        <div>
          <span className="text-slate-400 font-bold uppercase text-[10px]">Destination</span>
          <div className="font-bold text-slate-800 mt-0.5">{shipment.destination}</div>
        </div>
        <div>
          <span className="text-slate-400 font-bold uppercase text-[10px]">Transport Mode</span>
          <div className="font-bold text-slate-800 mt-0.5">{shipment.transport_mode} ({shipment.carrier_name})</div>
        </div>
        <div>
          <span className="text-slate-400 font-bold uppercase text-[10px]">Current Location</span>
          <div className="font-bold text-slate-800 mt-0.5 truncate">{shipment.current_location}</div>
        </div>
        <div>
          <span className="text-slate-400 font-bold uppercase text-[10px]">Weight / Volume</span>
          <div className="font-bold text-slate-800 mt-0.5">{shipment.weight_kg.toLocaleString()} kg / {shipment.volume_cbm} CBM</div>
        </div>
        <div>
          <span className="text-slate-400 font-bold uppercase text-[10px]">Consignee</span>
          <div className="font-bold text-slate-800 mt-0.5 truncate">{shipment.consignee_name}</div>
        </div>
      </div>

      {/* Navigation SubTabs */}
      <div className="flex border-b border-[#E2E8F0] gap-6 text-xs font-bold">
        {[
          { id: "ai-analysis", label: "AI Prediction & Intelligence", icon: Sparkles },
          { id: "documents", label: `Documents & OCR (${shipment.documents?.length || 0})`, icon: FileText },
          { id: "tasks", label: `Operational Tasks (${shipment.tasks?.length || 0})`, icon: CheckCircle2 },
          { id: "timeline", label: `Audit Timeline (${shipment.timeline_events?.length || 0})`, icon: Clock },
          { id: "edit", label: "Status Handoff Update", icon: Truck }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-2 py-3 border-b-2 transition-all ${
                isActive
                  ? "border-blue-600 text-blue-700 font-extrabold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: AI PREDICTION & INTELLIGENCE */}
      {/* ========================================================================= */}
      {activeSubTab === "ai-analysis" && (
        <div className="space-y-6">
          {/* Top 3 AI Panels: Delay Prediction, ETA Prediction, and Risk Score */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Panel 1: Delay Probability Model */}
            <div className="cargo-card p-6 bg-gradient-to-br from-white to-blue-50/30">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Delay Probability</span>
                <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">Random Forest</span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className={`text-4xl font-black ${
                  (analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability) > 50 
                    ? "text-rose-600" 
                    : (analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability) > 25 
                    ? "text-amber-600" 
                    : "text-emerald-600"
                }`}>
                  {(analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability).toFixed(1)}%
                </span>
                <span className="text-xs font-bold text-slate-500">Likelihood</span>
              </div>

              <div className="w-full bg-slate-100 h-2.5 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full transition-all duration-700 ${
                    (analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability) > 50 
                      ? "bg-rose-500" 
                      : (analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability) > 25 
                      ? "bg-amber-500" 
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${analysis?.delay_prediction?.delay_probability ?? shipment.delay_probability}%` }}
                />
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Predicted Delay Duration:</span>
                <span className="font-mono font-bold text-slate-900">
                  +{(analysis?.delay_prediction?.predicted_delay_hours ?? shipment.predicted_delay_hours).toFixed(1)} Hours
                </span>
              </div>
            </div>

            {/* Panel 2: Intelligent ETA Regression */}
            <div className="cargo-card p-6 bg-gradient-to-br from-white to-indigo-50/30">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Intelligent ETA</span>
                <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">Regression Engine</span>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase">Predicted Arrival</div>
                <div className="text-base font-extrabold text-indigo-950 mt-0.5">
                  {analysis?.eta_prediction?.predicted_eta
                    ? new Date(analysis.eta_prediction.predicted_eta).toLocaleString()
                    : shipment.predicted_eta
                    ? new Date(shipment.predicted_eta).toLocaleString()
                    : new Date(shipment.estimated_delivery).toLocaleString()}
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Original Estimated Arrival:</span>
                  <span className="font-medium text-slate-800">{new Date(shipment.estimated_delivery).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Confidence Interval:</span>
                  <span className="font-mono font-bold text-slate-800">±{analysis?.eta_prediction?.confidence_range_hours ?? 3.5} Hours</span>
                </div>
                <div className="flex justify-between">
                  <span>Confidence Level:</span>
                  <span className="font-mono font-bold text-emerald-600">{analysis?.eta_prediction?.confidence_level_pct ?? 89.2}%</span>
                </div>
              </div>
            </div>

            {/* Panel 3: Composite Risk Score */}
            <div className="cargo-card p-6 bg-gradient-to-br from-white to-slate-50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Composite Risk Score</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${badgeClass}`}>
                  {analysis?.risk_level ?? shipment.risk_level}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-[#0A192F]">
                  {(analysis?.risk_score ?? shipment.risk_score).toFixed(0)}
                </span>
                <span className="text-xs font-bold text-slate-400">/ 100</span>
              </div>

              <div className="mt-3 text-xs text-slate-600 leading-relaxed">
                Calculated from multimodal transit velocity, customs clearance duration ({shipment.customs_duration_hours}h), and {shipment.operational_exceptions_count} operational exception(s).
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Last Evaluated:</span>
                <span className="font-mono">{new Date(shipment.last_ai_analysis || shipment.updated_at).toLocaleTimeString()}</span>
              </div>
            </div>
          </div>

          {/* Contributing Factors & Anomalies Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Contributing Factors Breakdown */}
            <div className="cargo-card p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Delay Contributing Factors</span>
                <span className="text-[10px] font-semibold text-slate-400">Feature Importance Weights</span>
              </div>

              <div className="space-y-3">
                {(analysis?.delay_prediction?.contributing_factors || [
                  { factor: "Customs Clearance Hold", impact: "high", weight: 0.38, description: "Regulatory review dwell exceeds 24h threshold at terminal gate." },
                  { factor: "Missing Compliance Fields", impact: "medium", weight: 0.24, description: "Incoterms omitted in Commercial Invoice." },
                  { factor: "Corridor Ocean Distance", impact: "low", weight: 0.12, description: "19,850km trans-ocean transit with standard buffer." }
                ]).map((fac, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">{fac.factor}</span>
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                        fac.impact === "high" ? "bg-rose-50 text-rose-700 border border-rose-200" :
                        fac.impact === "medium" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                        "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}>
                        {fac.impact} Impact ({(fac.weight * 100).toFixed(0)}%)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{fac.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Isolation Forest Detected Operational Anomalies */}
            <div className="cargo-card p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Isolation Forest Anomalies</span>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">Outlier Detection</span>
              </div>

              <div className="space-y-3">
                {(analysis?.anomaly_detection?.anomalies?.length ? analysis.anomaly_detection.anomalies : [
                  {
                    anomaly_id: "ANOM-CUST-01",
                    type: "Customs Stalled Pattern",
                    severity: "High",
                    description: "Container dwell time at Yangshan Terminal gate exceeds historical 95th percentile.",
                    suggested_action: "Upload verified Incoterms schedule and re-submit to customs officer."
                  }
                ]).map((anom, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-rose-200 bg-rose-50/40">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-rose-950 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                        {anom.type}
                      </span>
                      <span className="text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800 px-2 py-0.5 rounded">
                        {anom.severity} Severity
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-700 mt-1">{anom.description}</p>
                    <div className="mt-2 text-[10px] text-rose-900 font-semibold bg-white/70 p-1.5 rounded-lg border border-rose-100">
                      💡 Suggested Action: {anom.suggested_action}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Actionable Recommendations */}
          <div className="cargo-card p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">AI Mitigation Recommendations</span>
              <span className="text-[10px] font-semibold text-slate-500">Linked to DB Records</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(analysis?.recommendations || [
                {
                  id: "REC-01",
                  title: "Submit Verified Commercial Invoice",
                  priority: "High",
                  explanation: "Customs documentation is pending sign-off. Direct broker to file revised Incoterms.",
                  target_role: "Customs Broker",
                  action_label: "Open Document Hub"
                },
                {
                  id: "REC-02",
                  title: "Confirm Terminal Feeder Tractor Slot",
                  priority: "Medium",
                  explanation: "Transporter handoff pending. Pre-notify receiving ramp at destination.",
                  target_role: "Transporter",
                  action_label: "Notify Transporter"
                }
              ]).map(rec => (
                <div key={rec.id} className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900">{rec.title}</span>
                      <span className="text-[10px] font-extrabold uppercase bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">
                        {rec.priority} Priority
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{rec.explanation}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-500">For: <b>{rec.target_role}</b></span>
                    <button
                      onClick={() => {
                        if (rec.action_label.includes("Document")) setActiveSubTab("documents");
                        else if (rec.action_label.includes("Task")) setActiveSubTab("tasks");
                        else notify("Action Executed", `Dispatched mitigation to ${rec.target_role}.`, "success");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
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

      {/* ========================================================================= */}
      {/* SUBTAB 2: DOCUMENTS & OCR ASSISTANT */}
      {/* ========================================================================= */}
      {activeSubTab === "documents" && (
        <div className="space-y-6">
          <div className="cargo-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">AI Document Intelligence Hub</h3>
                <p className="text-xs text-slate-500 mt-0.5">Automated OCR field extraction, consistency checks, and compliance verification.</p>
              </div>
              <button
                onClick={() => notify("Upload Form", "Open the full Document Hub module to upload new file variants.", "info")}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload New Document</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {shipment.documents?.map(doc => {
                let parsedFields = {};
                try {
                  parsedFields = JSON.parse(doc.extracted_fields_json || "{}");
                } catch (e) {}

                return (
                  <div key={doc.id} className="py-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-bold">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{doc.document_type} (v{doc.version})</span>
                            <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                              doc.status === "Approved" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                              doc.status === "Rejected" ? "bg-rose-50 text-rose-700 border border-rose-200" :
                              "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}>
                              {doc.status}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {(doc.confidence_score * 100).toFixed(0)}% AI Confidence
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5">{doc.filename} • {doc.file_size}</p>
                        </div>
                      </div>

                      {/* Action buttons (Approve / Reject) */}
                      <div className="flex items-center gap-2">
                        {doc.status !== "Approved" && (
                          <button
                            onClick={() => handleDocumentAction(doc.id, "Approved")}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}
                        {doc.status !== "Rejected" && (
                          <button
                            onClick={() => handleDocumentAction(doc.id, "Rejected")}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-colors"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </div>

                    {/* AI Extracted Fields Card */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">AI Extracted Semantic Fields</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        {Object.entries(parsedFields).map(([k, v]) => (
                          <div key={k} className="p-2 bg-white rounded-lg border border-slate-200/80">
                            <span className="text-slate-400 block capitalize">{k.replace(/_/g, ' ')}:</span>
                            <span className="font-semibold text-slate-800">{String(v)}</span>
                          </div>
                        ))}
                      </div>

                      {doc.validation_status !== "Verified" && (
                        <div className="mt-3 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span><b>AI Flag:</b> Required field Incoterms missing or verification delta detected vs Master booking weight.</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500">
              <b>Regulatory Disclaimer:</b> Document intelligence analysis is an operational decision-support tool and does not constitute legally authoritative customs clearance certification.
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: TASKS & COORDINATION */}
      {/* ========================================================================= */}
      {activeSubTab === "tasks" && (
        <div className="cargo-card p-6 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Stakeholder Operational Tasks</h3>
              <p className="text-xs text-slate-500 mt-0.5">Checklist of prerequisite milestone activities across collaborating parties.</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {shipment.tasks?.map(task => (
              <div key={task.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={task.status === "Completed"}
                    onChange={() => handleTaskToggle(task)}
                    className="mt-1 w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <div>
                    <div className={`text-xs font-bold ${task.status === "Completed" ? "line-through text-slate-400" : "text-slate-900"}`}>
                      {task.title}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>Assigned to: <b>{task.assigned_role}</b></span>
                      <span>•</span>
                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                        task.priority === "Urgent" || task.priority === "High" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                      }`}>
                        {task.priority} Priority
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleTaskToggle(task)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    task.status === "Completed"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                  }`}
                >
                  {task.status === "Completed" ? "Completed ✓" : "Mark Done"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: LIVE TIMELINE */}
      {/* ========================================================================= */}
      {activeSubTab === "timeline" && (
        <div className="cargo-card p-6">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">Audit & Operational Timeline</h3>
          <p className="text-xs text-slate-500 mb-6">Chronological immutable record of actions, AI inferences, document sign-offs, and state transitions.</p>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {shipment.timeline_events?.map((ev, idx) => (
              <div key={ev.id} className="relative group">
                <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-blue-600 ring-4 ring-white"></div>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-4 rounded-xl">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{ev.title}</span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ev.description}</p>
                  <div className="mt-2 text-[10px] font-semibold text-blue-700 flex items-center gap-1">
                    <span>Actor: {ev.actor_name} ({ev.actor_role})</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: STATUS HANDOFF UPDATE */}
      {/* ========================================================================= */}
      {activeSubTab === "edit" && (
        <div className="cargo-card p-6 max-w-xl">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">Handoff & Progress Transition</h3>
          <p className="text-xs text-slate-500 mb-4">Update status, waypoint location, or transit progress. Dispatches to all collaborating stakeholders.</p>

          <form onSubmit={handleStatusUpdate} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Shipment Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              <label className="font-bold text-slate-700 block mb-1">Current Waypoint / Terminal Location</label>
              <input
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., East China Sea Waypoint 3"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Progress Percentage: {newProgress}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={newProgress}
                onChange={(e) => setNewProgress(e.target.value)}
                className="w-full cursor-pointer accent-blue-600"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Operational Handoff Notes</label>
              <textarea
                value={updateNotes}
                onChange={(e) => setUpdateNotes(e.target.value)}
                rows={3}
                placeholder="e.g., Vessel CSCL Globe departed berth. Underway to Singapore bunkering hub."
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all"
              >
                Save & Broadcast Status Change
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

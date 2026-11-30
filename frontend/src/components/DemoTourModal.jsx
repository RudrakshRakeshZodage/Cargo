import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { Check, ArrowRight, RotateCcw, X } from 'lucide-react';

export default function DemoTourModal() {
  const {
    isDemoTourOpen,
    setIsDemoTourOpen,
    setCurrentRole,
    navigateToShipment,
    triggerRefresh,
    notify,
    setIsChatOpen
  } = useApp();

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isRunningAction, setIsRunningAction] = useState(false);

  const steps = [
    {
      step: 1,
      roleId: "Exporter",
      title: "Exporter Creates Shipment",
      summary: "Exporter Apex Nanotech booked CG-2026-001 for lithography fab equipment from Shanghai to Rotterdam.",
      actionLabel: "Verify Booking Record",
      instruction: "Switch role to Exporter and inspect the initial shipment manifest.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 1 Complete", "Role switched to Exporter. CG-2026-001 manifest loaded.", "info");
      }
    },
    {
      step: 2,
      roleId: "Freight Forwarder",
      title: "Forwarder Receives Shipment",
      summary: "Freight Forwarder reviews vessel capacity on CSCL Globe and confirms slot allocation.",
      actionLabel: "Confirm Handoff",
      instruction: "Switch role to Freight Forwarder to verify carrier booking allocation.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 2 Complete", "Vessel space allocation confirmed.", "success");
      }
    },
    {
      step: 3,
      roleId: "Customs Broker",
      title: "Broker Uploads Documents",
      summary: "Customs Broker lodges the Commercial Invoice and Bill of Lading for export clearance.",
      actionLabel: "Inspect Documents",
      instruction: "Open Document Audit to review lodged compliance paperwork.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "documents");
        notify("Step 3 Complete", "Customs documents opened in Document Audit.", "info");
      }
    },
    {
      step: 4,
      roleId: "Customs Broker",
      title: "AI Flags Missing Fields",
      summary: "Document Assistant flagged Commercial Invoice INV-8921 for missing Incoterms and a 300 kg weight discrepancy.",
      actionLabel: "Review AI Audit Flag",
      instruction: "Inspect extracted semantic fields and validation warning.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "documents");
        notify("Step 4 Complete", "Document Assistant flagged missing Incoterms field.", "warning");
      }
    },
    {
      step: 5,
      roleId: "Customs Broker",
      title: "Broker Approves Document",
      summary: "Customs Broker reconciles the Incoterms specification and signs off compliance approval.",
      actionLabel: "Approve Commercial Invoice",
      instruction: "Submit approval to backend, clearing the customs documentation hold.",
      execute: async () => {
        const res = await fetch('/api/documents/shipment/CG-2026-001');
        const docs = await res.json();
        const targetDoc = docs.find(d => d.document_type === "Commercial Invoice");
        if (targetDoc) {
          await fetch(`/api/documents/${targetDoc.id}/action`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: "Approved", actor_role: "Customs Broker" })
          });
        }
        triggerRefresh();
        notify("Step 5 Complete", "Commercial Invoice approved and customs gate updated.", "success");
      }
    },
    {
      step: 6,
      roleId: "Transporter",
      title: "Transporter Accepts Assignment",
      summary: "Port carrier receives gate release authorization for terminal pickup at Yangshan Gate 4.",
      actionLabel: "View Carrier Tasks",
      instruction: "Switch role to Transporter and inspect terminal handoff tasks.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "tasks");
        notify("Step 6 Complete", "Transporter terminal handoff tasks loaded.", "info");
      }
    },
    {
      step: 7,
      roleId: "Freight Forwarder",
      title: "ML Model Evaluates Risk",
      summary: "Execute Random Forest delay classification, regression ETA estimation, and Isolation Forest anomaly scan.",
      actionLabel: "Run Live ML Pipeline",
      instruction: "Call POST /api/ai/analyze/CG-2026-001 and persist result to database.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        const res = await fetch('/api/ai/analyze/CG-2026-001', { method: 'POST' });
        const analysis = await res.json();
        triggerRefresh();
        notify(
          "Step 7 Complete",
          `Delay probability: ${analysis.delay_prediction.delay_probability}% (${analysis.risk_level} risk).`,
          "success"
        );
      }
    },
    {
      step: 8,
      roleId: "Freight Forwarder",
      title: "CargoAI Recommends Actions",
      summary: "CargoAI surfaces mitigation actions directly from the updated shipment database state.",
      actionLabel: "Open CargoAI",
      instruction: "Launch CargoAI Assistant to inspect recommended next actions.",
      execute: async () => {
        setIsChatOpen(true);
        notify("Step 8 Complete", "CargoAI Assistant opened.", "info");
      }
    },
    {
      step: 9,
      roleId: "Transporter",
      title: "Dispatch to In Transit",
      summary: "Vessel CSCL Globe clears Yangshan terminal; transporter transitions status to In Transit.",
      actionLabel: "Mark In Transit",
      instruction: "Send PATCH status update with progress 45% and East China Sea coordinates.",
      execute: async () => {
        await fetch('/api/shipments/CG-2026-001/status', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: "In Transit",
            current_location: "East China Sea Waypoint 3",
            progress_pct: 45.0,
            actor_role: "Transporter",
            notes: "Vessel departed Yangshan Gate 4 toward Malacca Strait."
          })
        });
        triggerRefresh();
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 9 Complete", "CG-2026-001 updated to In Transit.", "success");
      }
    },
    {
      step: 10,
      roleId: "Consignee",
      title: "Platform Metrics Refresh",
      summary: "Consignee EuroTech reviews updated fleet risk distribution and revised delivery ETA.",
      actionLabel: "Open Intelligence Overview",
      instruction: "Switch role to Consignee and verify live dashboard indicators.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "ai-intelligence");
        notify("Step 10 Complete", "Dashboard risk and ETA metrics updated.", "info");
      }
    },
    {
      step: 11,
      roleId: "Admin",
      title: "Verify Audit Timeline",
      summary: "All booking events, document approvals, ML runs, and status changes are persisted chronologically.",
      actionLabel: "Inspect Audit Timeline",
      instruction: "Switch role to Admin and inspect the full audit log for CG-2026-001.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Walkthrough Complete", "All 11 lifecycle steps executed and logged.", "success");
      }
    }
  ];

  if (!isDemoTourOpen) return null;

  const currentStep = steps[currentStepIndex];
  const stepRole = ROLES.find(r => r.id === currentStep.roleId);

  const handleExecuteStep = async () => {
    setIsRunningAction(true);
    if (stepRole) setCurrentRole(stepRole);

    try {
      await currentStep.execute();
      if (currentStepIndex < steps.length - 1) {
        setCurrentStepIndex(currentStepIndex + 1);
      }
    } catch (e) {
      notify("Step Error", "Failed to execute demonstration step.", "error");
    } finally {
      setIsRunningAction(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden">
        {/* Header */}
        <div className="bg-[#0B1B32] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm">End-to-End Scenario Walkthrough</h3>
              <span className="font-mono text-[11px] bg-slate-800 text-blue-300 px-2 py-0.5 rounded border border-slate-700">
                CG-2026-001
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">Multi-stakeholder collaboration & ML evaluation flow</p>
          </div>
          <button
            onClick={() => setIsDemoTourOpen(false)}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Header */}
        <div className="bg-slate-50 px-6 py-2.5 flex items-center justify-between border-b border-slate-200">
          <span className="text-xs font-medium text-slate-700 tabular">
            Step {currentStep.step} of {steps.length} — <strong className="text-slate-900">{currentStep.title}</strong>
          </span>
          <div className="flex gap-1">
            {steps.map((s, idx) => (
              <button
                key={s.step}
                onClick={() => setCurrentStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentStepIndex
                    ? "bg-blue-600 w-5"
                    : idx < currentStepIndex
                    ? "bg-emerald-500 w-2.5"
                    : "bg-slate-300 w-2.5"
                }`}
                title={`Step ${s.step}: ${s.title}`}
              />
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3 bg-[#F0F7FF] border border-blue-200/70 p-3.5 rounded-md">
            <span className={`w-8 h-8 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 ${stepRole?.badgeClass || "bg-slate-800 text-white"}`}>
              {stepRole?.initials || "OP"}
            </span>
            <div>
              <div className="text-xs font-semibold text-slate-900">Stakeholder Role: {currentStep.roleId}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">{currentStep.instruction}</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Scenario Context</div>
            <p className="text-xs text-slate-700 leading-relaxed">{currentStep.summary}</p>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {steps.map((s, idx) => (
              <button
                key={s.step}
                onClick={() => setCurrentStepIndex(idx)}
                className={`text-[10px] p-2 rounded-md border text-left transition-colors ${
                  idx === currentStepIndex
                    ? "bg-[#0B1B32] text-white border-[#0B1B32]"
                    : idx < currentStepIndex
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between font-semibold tabular">
                  <span>Step {s.step}</span>
                  {idx < currentStepIndex && <Check className="w-3 h-3 text-emerald-600" />}
                </div>
                <div className="truncate opacity-80 mt-0.5">{s.title}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={() => setCurrentStepIndex(0)}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          <div className="flex items-center gap-2">
            {currentStepIndex > 0 && (
              <button
                onClick={() => setCurrentStepIndex(currentStepIndex - 1)}
                className="px-3.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Previous
              </button>
            )}
            <button
              onClick={handleExecuteStep}
              disabled={isRunningAction}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              <span>{isRunningAction ? "Executing..." : currentStep.actionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

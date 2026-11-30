import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  Play, 
  RotateCcw, 
  X, 
  AlertCircle,
  FileText,
  Truck,
  ShieldCheck,
  BrainCircuit
} from 'lucide-react';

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
      instruction: "Switching role to Exporter. Inspecting the initial shipment manifest and booking requirements.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 1 Complete", "Active role switched to Exporter. Shipment CG-2026-001 manifest loaded.", "info");
      }
    },
    {
      step: 2,
      roleId: "Freight Forwarder",
      title: "Freight Forwarder Receives Shipment",
      summary: "Freight Forwarder reviews slot availability on vessel CSCL Globe and confirms space booking.",
      actionLabel: "Confirm Forwarder Handoff",
      instruction: "Switching role to Freight Forwarder. Vessel booking and packing manifest verified.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 2 Complete", "Forwarder confirmed space allocation.", "success");
      }
    },
    {
      step: 3,
      roleId: "Customs Broker",
      title: "Customs Broker Uploads Documentation",
      summary: "Customs Broker uploads Commercial Invoice and Bill of Lading for regulatory compliance clearance.",
      actionLabel: "Inspect Uploaded Documents",
      instruction: "Navigating to AI Document Hub to inspect uploaded compliance files.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "documents");
        notify("Step 3 Complete", "Customs documents loaded in AI Document Hub.", "info");
      }
    },
    {
      step: 4,
      roleId: "Customs Broker",
      title: "AI Document Assistant Detects Missing Info",
      summary: "AI Document Assistant flagged Commercial Invoice: 'Missing Incoterms & Declared Weight Delta (300kg)'. Status: Attention Needed.",
      actionLabel: "Review AI Discrepancy Flag",
      instruction: "Examining AI extraction results, missing field highlights, and legal disclaimer notice.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "documents");
        notify("Step 4 Complete", "AI Document Assistant identified missing Incoterms specification.", "warning");
      }
    },
    {
      step: 5,
      roleId: "Customs Broker",
      title: "Customs Broker Corrects & Approves Documents",
      summary: "Broker uploads corrected document with FOB Rotterdam Incoterms and signs off approval.",
      actionLabel: "Execute Document Approval",
      instruction: "Sending approval payload to backend: Updates document status to Verified, unlocks customs gate.",
      execute: async () => {
        try {
          // Fetch documents for CG-2026-001
          const res = await fetch('/api/documents/shipment/CG-2026-001');
          const docs = await res.json();
          const targetDoc = docs.find(d => d.document_type === "Commercial Invoice");
          if (targetDoc) {
            await fetch(`/api/documents/${targetDoc.id}/action`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                status: "Approved",
                actor_role: "Customs Broker"
              })
            });
          }
          triggerRefresh();
          notify("Step 5 Complete", "Customs Broker approved corrected document! Clearance bottleneck cleared.", "success");
        } catch (e) {
          notify("Error", "Could not approve document", "error");
        }
      }
    },
    {
      step: 6,
      roleId: "Transporter",
      title: "Transporter Receives Assignment",
      summary: "Ocean Carrier & Port Transporter receives dispatch clearance for container loading at Yangshan Gate.",
      actionLabel: "Inspect Carrier Tasks",
      instruction: "Switching role to Transporter. Reviewing pending terminal handoff checklist.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "tasks");
        notify("Step 6 Complete", "Transporter accepted gate pickup assignment.", "info");
      }
    },
    {
      step: 7,
      roleId: "Freight Forwarder",
      title: "AI Model Evaluates Delay Risk",
      summary: "Execute live ML pipeline: Random Forest predicts delay probability, regression calculates ETA offset, and Isolation Forest checks anomalies.",
      actionLabel: "Run Live AI ML Inference",
      instruction: "Calling POST /api/ai/analyze/CG-2026-001 to run real Scikit-Learn models and save snapshot to DB.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        const res = await fetch('/api/ai/analyze/CG-2026-001', { method: 'POST' });
        const analysis = await res.json();
        triggerRefresh();
        notify("Step 7 Complete: AI Model Inferred", `Delay Probability: ${analysis.delay_prediction.delay_probability}% | Risk Level: ${analysis.risk_level}`, "success");
      }
    },
    {
      step: 8,
      roleId: "Freight Forwarder",
      title: "CargoAI Recommends Preventive Actions",
      summary: "AI Logistics Recommendation Engine generates prioritized operational mitigation steps linked to live DB.",
      actionLabel: "Consult CargoAI Assistant",
      instruction: "Launching CargoAI Assistant to review proactive recommendations for CG-2026-001.",
      execute: async () => {
        setIsChatOpen(true);
        notify("Step 8 Complete", "CargoAI Assistant opened with contextual recommendations.", "info");
      }
    },
    {
      step: 9,
      roleId: "Transporter",
      title: "Transporter Updates Status to In Transit",
      summary: "Container vessel CSCL Globe departs Shanghai Yangshan Terminal; transporter updates status to 'In Transit'.",
      actionLabel: "Dispatch Shipment 'In Transit'",
      instruction: "Sending status update PATCH to backend: status='In Transit', progress=45%, location='East China Sea Corridor'.",
      execute: async () => {
        await fetch('/api/shipments/CG-2026-001/status', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: "In Transit",
            current_location: "East China Sea Waypoint 3",
            progress_pct: 45.0,
            actor_role: "Transporter",
            notes: "Vessel departed berth Yangshan Gate 4. Steaming toward Malacca Strait."
          })
        });
        triggerRefresh();
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 9 Complete", "Shipment updated to In Transit! Real-time progress recalculated.", "success");
      }
    },
    {
      step: 10,
      roleId: "Consignee",
      title: "Shipment Progress Updates Across Platform",
      summary: "Consignee EuroTech monitors live telematics, revised ETA predictions, and clearance milestone badges.",
      actionLabel: "Inspect Consignee Dashboard",
      instruction: "Switching role to Consignee. Verifying dynamic metrics and ETA certainty on AI Dashboard.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "ai-intelligence");
        notify("Step 10 Complete", "All dashboard indicators and risk distributions dynamically refreshed.", "info");
      }
    },
    {
      step: 11,
      roleId: "Admin",
      title: "Every Action Logged in Audit Timeline",
      summary: "Immutable audit timeline records every booking event, AI inference, document approval, and status change.",
      actionLabel: "Inspect Complete Audit Timeline",
      instruction: "Switching to Admin. Opening shipment timeline to verify complete end-to-end event chain.",
      execute: async () => {
        navigateToShipment("CG-2026-001", "shipment-detail");
        notify("Step 11 Complete: Scenario Verified", "All 11 demonstration steps successfully executed and persisted!", "success");
      }
    }
  ];

  if (!isDemoTourOpen) return null;

  const currentStep = steps[currentStepIndex];

  const handleExecuteStep = async () => {
    setIsRunningAction(true);
    // Switch active role to the step's designated role
    const r = ROLES.find(item => item.id === currentStep.roleId);
    if (r) setCurrentRole(r);

    try {
      await currentStep.execute();
      if (currentStepIndex < steps.length - 1) {
        setCurrentStepIndex(currentStepIndex + 1);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRunningAction(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5E1] max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0A192F] to-[#1E3A8A] text-white p-6 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <Play className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">CargoConnect Scenario Walkthrough</h3>
                <span className="text-[10px] font-bold bg-blue-500/30 text-blue-200 px-2 py-0.5 rounded-full border border-blue-400/30">CG-2026-001</span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">End-to-End Interactive Multi-Stakeholder Demonstration</p>
            </div>
          </div>
          <button
            onClick={() => setIsDemoTourOpen(false)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="bg-slate-100 px-6 py-2.5 flex items-center justify-between border-b border-[#E2E8F0]">
          <span className="text-xs font-semibold text-slate-600">
            Step {currentStep.step} of {steps.length}: <b className="text-blue-700">{currentStep.title}</b>
          </span>
          <div className="flex gap-1">
            {steps.map((s, idx) => (
              <div
                key={s.step}
                onClick={() => setCurrentStepIndex(idx)}
                className={`w-3.5 h-1.5 rounded-full cursor-pointer transition-all ${
                  idx === currentStepIndex
                    ? "bg-blue-600 w-6"
                    : idx < currentStepIndex
                    ? "bg-emerald-500"
                    : "bg-slate-300"
                }`}
                title={`Step ${s.step}: ${s.title}`}
              />
            ))}
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3 bg-blue-50/70 border border-blue-200/80 p-3.5 rounded-2xl text-xs">
            <span className="text-xl">
              {ROLES.find(r => r.id === currentStep.roleId)?.avatar || "👤"}
            </span>
            <div>
              <div className="font-bold text-blue-950">Active Stakeholder: {currentStep.roleId}</div>
              <div className="text-blue-800 text-[11px]">{currentStep.instruction}</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Scenario Narrative</div>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">{currentStep.summary}</p>
          </div>

          {/* Quick jump step picker */}
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {steps.map((s, idx) => (
              <button
                key={s.step}
                onClick={() => setCurrentStepIndex(idx)}
                className={`text-[10px] p-2 rounded-xl border text-left font-semibold transition-all ${
                  idx === currentStepIndex
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : idx < currentStepIndex
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Step {s.step}</span>
                  {idx < currentStepIndex && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />}
                </div>
                <div className="truncate text-[9px] opacity-80 mt-0.5">{s.title}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Footer controls */}
        <div className="p-6 bg-slate-50 border-t border-[#E2E8F0] flex items-center justify-between">
          <button
            onClick={() => setCurrentStepIndex(0)}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart Tour</span>
          </button>

          <div className="flex items-center gap-2">
            {currentStepIndex > 0 && (
              <button
                onClick={() => setCurrentStepIndex(currentStepIndex - 1)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white"
              >
                Previous
              </button>
            )}
            <button
              onClick={handleExecuteStep}
              disabled={isRunningAction}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
            >
              {isRunningAction ? (
                <span>Executing Step...</span>
              ) : (
                <>
                  <span>{currentStep.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

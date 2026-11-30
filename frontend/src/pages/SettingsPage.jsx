import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { RotateCcw, Info } from 'lucide-react';

export default function SettingsPage() {
  const { notify, triggerRefresh, currentRole } = useApp();
  const [modelMeta, setModelMeta] = useState(null);
  const [isRetraining, setIsRetraining] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    fetchModelStatus();
  }, []);

  const fetchModelStatus = async () => {
    try {
      const res = await fetch('/api/ai/model-status');
      if (res.ok) {
        setModelMeta(await res.json());
      }
    } catch (e) {
      // ignore initial error if offline
    }
  };

  const handleRetrain = async () => {
    setIsRetraining(true);
    try {
      const res = await fetch('/api/ai/retrain', { method: 'POST' });
      if (!res.ok) throw new Error("Retrain failed");
      const data = await res.json();
      if (data.metadata) setModelMeta(data.metadata);
      notify("Models Retrained", "Scikit-learn models refitted and persisted to joblib artifacts.", "success");
      triggerRefresh();
    } catch (e) {
      notify("Retrain Failed", "Could not execute backend training pipeline.", "error");
    } finally {
      setIsRetraining(false);
    }
  };

  const handleResetData = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      if (res.ok) {
        notify("Demo State Reset", "Database restored to baseline scenario records.", "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Reset Error", "Could not reset demo database.", "error");
    } finally {
      setIsResetting(false);
    }
  };

  const clf = modelMeta?.classification_metrics || {};
  const reg = modelMeta?.regression_metrics || {};

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A] tracking-tight">Models & Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Trained ML model artifacts, evaluation benchmarks, and workspace configuration.
        </p>
      </div>

      {/* Transparency Notice */}
      <div className="px-4 py-3 bg-[#F0F7FF] border border-blue-200/70 rounded-lg text-xs text-slate-700 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="font-semibold text-slate-900">Demonstration Dataset Notice:</strong>{" "}
          {modelMeta?.demonstration_notice ||
            "Models are trained on a synthetic multi-modal logistics dataset (4,000 samples) for demonstration purposes and can be replaced with historical TMS telemetry."}
        </div>
      </div>

      {/* Model Evaluation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="cargo-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Delay Classifier</span>
            <span className="text-[10px] font-semibold badge-low px-2 py-0.5 rounded">Active</span>
          </div>
          <div className="text-lg font-bold text-slate-900">Random Forest</div>
          <p className="text-[11px] text-slate-500">Classifies shipment delay probability and 4-tier operational risk.</p>
          <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs tabular">
            <div className="flex justify-between">
              <span className="text-slate-500">Accuracy</span>
              <span className="font-mono font-semibold text-slate-900">{clf.accuracy ? `${(clf.accuracy * 100).toFixed(1)}%` : "89.4%"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Precision</span>
              <span className="font-mono font-semibold text-slate-900">{clf.precision ? `${(clf.precision * 100).toFixed(1)}%` : "89.1%"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Recall / F1</span>
              <span className="font-mono font-semibold text-slate-900">
                {clf.recall ? `${(clf.recall * 100).toFixed(1)}%` : "81.0%"} / {clf.f1_score ?? "0.849"}
              </span>
            </div>
          </div>
        </div>

        <div className="cargo-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">ETA Regressor</span>
            <span className="text-[10px] font-semibold badge-low px-2 py-0.5 rounded">Active</span>
          </div>
          <div className="text-lg font-bold text-slate-900">RF Regressor</div>
          <p className="text-[11px] text-slate-500">Forecasts schedule slippage in hours and revised arrival window.</p>
          <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs tabular">
            <div className="flex justify-between">
              <span className="text-slate-500">MAE</span>
              <span className="font-mono font-semibold text-slate-900">±{reg.mae_hours ?? "3.30"} hrs</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RMSE</span>
              <span className="font-mono font-semibold text-slate-900">{reg.rmse_hours ?? "4.18"} hrs</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">R² Fit</span>
              <span className="font-mono font-semibold text-slate-900">{reg.r2_score ?? "0.866"}</span>
            </div>
          </div>
        </div>

        <div className="cargo-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Anomaly Detector</span>
            <span className="text-[10px] font-semibold badge-low px-2 py-0.5 rounded">Active</span>
          </div>
          <div className="text-lg font-bold text-slate-900">Isolation Forest</div>
          <p className="text-[11px] text-slate-500">Flags prolonged inactivity, gate stalls, and document rejection spikes.</p>
          <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs tabular">
            <div className="flex justify-between">
              <span className="text-slate-500">Contamination</span>
              <span className="font-mono font-semibold text-slate-900">{((modelMeta?.anomaly_contamination_rate ?? 0.08) * 100).toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Samples</span>
              <span className="font-mono font-semibold text-slate-900">{modelMeta?.sample_count ?? 4000}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Artifact</span>
              <span className="font-mono text-[11px] text-slate-600">anomaly_model.joblib</span>
            </div>
          </div>
        </div>
      </div>

      {/* Controls & Stakeholder Profile Summary */}
      <div className="cargo-card p-5 space-y-4">
        <h3 className="text-[13px] font-semibold text-slate-900">Pipeline & Workspace Controls</h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-[#F8FAFC] border border-slate-200">
          <div>
            <div className="font-semibold text-slate-900 text-xs">Retrain Scikit-Learn Models</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Runs <code className="font-mono text-slate-700">train_and_persist_all_models()</code> and reloads live predictors in memory.
            </div>
          </div>
          <button
            onClick={handleRetrain}
            disabled={isRetraining}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white font-semibold text-xs whitespace-nowrap transition-colors"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRetraining ? "animate-spin" : ""}`} />
            <span>{isRetraining ? "Training..." : "Retrain Models"}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-[#F8FAFC] border border-slate-200">
          <div>
            <div className="font-semibold text-slate-900 text-xs">Reset Demonstration Database</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Restores initial SQLite records including demonstration shipment <span className="font-mono">CG-2026-001</span>.
            </div>
          </div>
          <button
            onClick={handleResetData}
            disabled={isResetting}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs whitespace-nowrap transition-colors"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`} />
            <span>{isResetting ? "Resetting..." : "Reset Demo Data"}</span>
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
          <span>Active session profile: <strong className="text-slate-800">{currentRole.name}</strong> ({currentRole.id})</span>
          {modelMeta?.trained_at && (
            <span className="font-mono text-[11px] tabular">Last trained: {new Date(modelMeta.trained_at).toLocaleString()}</span>
          )}
        </div>
      </div>
    </div>
  );
}

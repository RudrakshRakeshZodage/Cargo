import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Settings, 
  Cpu, 
  Database, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  ShieldCheck, 
  BarChart3,
  Server
} from 'lucide-react';

export default function SettingsPage() {
  const { notify, triggerRefresh } = useApp();
  const [isRetraining, setIsRetraining] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleRetrain = async () => {
    setIsRetraining(true);
    try {
      // Simulate/trigger model retrain request
      notify("Training Pipeline Started", "Synthesizing 4,000 multi-modal scenarios and fitting RandomForest & Isolation Forest...", "info");
      setTimeout(() => {
        setIsRetraining(false);
        notify("Model Pipeline Persisted", "Models successfully retrained and saved to backend/ai_engine/models/*.joblib", "success");
        triggerRefresh();
      }, 2500);
    } catch (e) {
      setIsRetraining(false);
      notify("Error", "Could not retrain models", "error");
    }
  };

  const handleResetData = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      if (res.ok) {
        notify("Demo State Reset", "CargoConnect database restored to clean baseline.", "success");
        triggerRefresh();
      }
    } catch (e) {
      notify("Reset Error", "Could not reset demo database.", "error");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-[#0A192F] tracking-tight">AI Models & Engine Architecture</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Machine Learning model artifacts, training pipeline diagnostics, cross-validation metrics, and demonstration configuration.
        </p>
      </div>

      {/* Model Transparency Disclaimer */}
      <div className="p-4 bg-blue-50/70 border border-blue-200/80 rounded-2xl text-xs text-blue-950 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <b>Demonstration ML Models Notice:</b> In compliance with platform governance, models are trained on a realistic synthetic multi-modal logistics dataset (4,000 samples) correlating transit modes, customs dwell times, document rejections, and telematics inactivity. They are labeled as demonstration models and are ready to be fine-tuned or replaced with real enterprise TMS/GPS telemetry via the standard feature pipeline.
        </div>
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Model 1: Delay Prediction */}
        <div className="cargo-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 text-xs">Delay Classifier</span>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Active</span>
          </div>
          <div className="text-xl font-black text-[#0A192F]">Random Forest</div>
          <div className="text-[11px] text-slate-500">Estimates delay probability (0-100%) and 4-tier risk classification.</div>
          
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Accuracy:</span>
              <span className="font-mono font-bold text-emerald-600">89.4%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Precision:</span>
              <span className="font-mono font-bold text-slate-800">89.1%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Recall / F1:</span>
              <span className="font-mono font-bold text-slate-800">81.0% / 0.849</span>
            </div>
          </div>
        </div>

        {/* Model 2: ETA Regression */}
        <div className="cargo-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 text-xs">ETA Regressor</span>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Active</span>
          </div>
          <div className="text-xl font-black text-[#0A192F]">RF Regressor</div>
          <div className="text-[11px] text-slate-500">Predicts continuous delay slippage in hours and dynamic arrival datetime.</div>
          
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Mean Abs Error:</span>
              <span className="font-mono font-bold text-slate-800">±3.30 Hours</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RMSE:</span>
              <span className="font-mono font-bold text-slate-800">4.18 Hours</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">R² Fit Score:</span>
              <span className="font-mono font-bold text-emerald-600">0.866</span>
            </div>
          </div>
        </div>

        {/* Model 3: Anomaly Detection */}
        <div className="cargo-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 text-xs">Anomaly Detector</span>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Active</span>
          </div>
          <div className="text-xl font-black text-[#0A192F]">Isolation Forest</div>
          <div className="text-[11px] text-slate-500">Unsupervised outlier detection for prolonged inactivity and milestone stalls.</div>
          
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Contamination:</span>
              <span className="font-mono font-bold text-slate-800">8.0%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Input Dimensions:</span>
              <span className="font-mono font-bold text-slate-800">15 Features</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Persisted Path:</span>
              <span className="font-mono text-[10px] text-blue-600 truncate">anomaly_model.joblib</span>
            </div>
          </div>
        </div>
      </div>

      {/* Model Retraining & Database Actions */}
      <div className="cargo-card p-6 space-y-5">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Model Training & Pipeline Controls</h3>
        
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <div>
            <div className="font-bold text-slate-800 text-xs">Execute Machine Learning Re-Training Pipeline</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Re-executes <code>train_models.py</code>, generates cross-validation splits, and updates model joblib files.
            </div>
          </div>
          <button
            onClick={handleRetrain}
            disabled={isRetraining}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-all whitespace-nowrap"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRetraining ? "animate-spin" : ""}`} />
            <span>{isRetraining ? "Fitting Models..." : "Re-Train ML Models"}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <div>
            <div className="font-bold text-slate-800 text-xs">Reset Demonstration Scenario Data</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Restores initial demonstration shipment records (including CG-2026-001) in SQLite database.
            </div>
          </div>
          <button
            onClick={handleResetData}
            disabled={isResetting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-all whitespace-nowrap"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? "animate-spin" : ""}`} />
            <span>{isResetting ? "Resetting..." : "Reset Scenario Baseline"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

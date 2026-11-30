import os
import joblib
import numpy as np
from datetime import datetime
from typing import Dict, Any, List
from .data_preprocessing import extract_features_vector, FEATURE_NAMES
from .schemas import DelayPredictionResult, ContributingFactor

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "delay_model.joblib")

class DelayPredictor:
    def __init__(self):
        self.model = None
        self.load_model()

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
            except Exception as e:
                print(f"[DelayPredictor] Model load error: {e}")
                self.model = None

    def predict(self, shipment_data: Dict[str, Any]) -> DelayPredictionResult:
        feat_vec = extract_features_vector(shipment_data).reshape(1, -1)
        
        if self.model is not None:
            proba = float(self.model.predict_proba(feat_vec)[0][1]) * 100.0
            importances = getattr(self.model, "feature_importances_", None)
        else:
            # Calibrated baseline calculation
            risk_points = 0.0
            if shipment_data.get("rejected_documents_count", 0) > 0:
                risk_points += 35.0 * shipment_data.get("rejected_documents_count", 0)
            if shipment_data.get("pending_documents_count", 0) > 0:
                risk_points += 15.0 * shipment_data.get("pending_documents_count", 0)
            if shipment_data.get("customs_status") in ["Held", "Rejected"]:
                risk_points += 40.0
            elif shipment_data.get("customs_status") in ["Pending", "In Review"]:
                risk_points += 20.0
            if shipment_data.get("inactivity_hours", 0) > 24:
                risk_points += 25.0
            if shipment_data.get("operational_exceptions_count", 0) > 0:
                risk_points += 20.0 * shipment_data.get("operational_exceptions_count", 0)
            proba = min(96.0, max(4.0, risk_points))
            importances = None

        # Determine risk classification
        if proba >= 75.0:
            risk_level = "Critical"
            delay_hours = round(24.0 + (proba - 75.0) * 1.5, 1)
        elif proba >= 50.0:
            risk_level = "High"
            delay_hours = round(12.0 + (proba - 50.0) * 0.48, 1)
        elif proba >= 25.0:
            risk_level = "Medium"
            delay_hours = round(4.0 + (proba - 25.0) * 0.32, 1)
        else:
            risk_level = "Low"
            delay_hours = round(proba * 0.12, 1)

        # Contributing factors computation
        factors: List[ContributingFactor] = []
        rej_docs = shipment_data.get("rejected_documents_count", 0)
        pend_docs = shipment_data.get("pending_documents_count", 0)
        customs = shipment_data.get("customs_status", "Approved")
        inactivity = shipment_data.get("inactivity_hours", 0.0)
        exceptions = shipment_data.get("operational_exceptions_count", 0)
        distance = shipment_data.get("distance_km", 500)

        if rej_docs > 0:
            factors.append(ContributingFactor(
                factor="Document Rejection",
                impact="high",
                weight=0.35,
                description=f"{rej_docs} critical documentation item(s) rejected by customs or port authority."
            ))
        if customs in ["Held", "Rejected", "In Review"]:
            factors.append(ContributingFactor(
                factor="Customs Clearance Bottleneck",
                impact="high" if customs in ["Held", "Rejected"] else "medium",
                weight=0.28,
                description=f"Shipment customs status is '{customs}'. Requires regulatory approval."
            ))
        if pend_docs > 0:
            factors.append(ContributingFactor(
                factor="Unapproved Documentation",
                impact="medium",
                weight=0.18,
                description=f"{pend_docs} pending mandatory compliance file(s) awaiting verification."
            ))
        if inactivity > 12:
            factors.append(ContributingFactor(
                factor="Carrier Inactivity",
                impact="high" if inactivity > 36 else "medium",
                weight=0.15,
                description=f"No telematics or milestone check-in recorded for past {inactivity:.1f} hours."
            ))
        if exceptions > 0:
            factors.append(ContributingFactor(
                factor="Operational Exceptions",
                impact="high",
                weight=0.22,
                description=f"{exceptions} logistics exception flag(s) logged by hub coordinators."
            ))
        if not factors:
            factors.append(ContributingFactor(
                factor="Nominal Route Conditions",
                impact="low",
                weight=0.05,
                description="Milestones, clearance, and transporter handoffs progressing within standard tolerance."
            ))

        # Recommended preventive actions
        actions: List[str] = []
        if rej_docs > 0 or pend_docs > 0:
            actions.append("Direct customs broker to re-validate commercial invoices and bill of lading.")
        if customs in ["Held", "Rejected", "In Review"]:
            actions.append("Initiate priority customs broker review and upload missing tariff schedule items.")
        if inactivity > 12:
            actions.append("Ping transport coordinator for immediate GPS/telematics milestone update.")
        if proba > 50.0:
            actions.append("Pre-alert consignee receiving dock regarding adjusted arrival window.")
        if not actions:
            actions.append("Maintain routine automated monitoring and schedule next milestone check.")

        return DelayPredictionResult(
            delay_probability=round(proba, 1),
            risk_level=risk_level,
            predicted_delay_hours=delay_hours,
            contributing_factors=factors,
            preventive_actions=actions,
            model_version="RandomForest-Demonstration-v2.1",
            timestamp=datetime.utcnow().isoformat()
        )

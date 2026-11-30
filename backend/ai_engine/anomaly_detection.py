import os
import joblib
import numpy as np
from datetime import datetime
from typing import Dict, Any, List
from .data_preprocessing import extract_features_vector
from .schemas import AnomalyDetectionResult, AnomalyItem

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "anomaly_model.joblib")

class AnomalyDetector:
    def __init__(self):
        self.model = None
        self.load_model()

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
            except Exception as e:
                print(f"[AnomalyDetector] Model load error: {e}")
                self.model = None

    def detect(self, shipment_data: Dict[str, Any]) -> AnomalyDetectionResult:
        feat_vec = extract_features_vector(shipment_data).reshape(1, -1)
        
        is_model_anomaly = False
        raw_score = 0.5
        if self.model is not None:
            # IsolationForest predict returns -1 for outlier/anomaly, 1 for inlier
            pred = self.model.predict(feat_vec)[0]
            is_model_anomaly = (pred == -1)
            raw_score = float(self.model.decision_function(feat_vec)[0])

        anomalies: List[AnomalyItem] = []
        now_str = datetime.utcnow().isoformat()
        
        inactivity = float(shipment_data.get("inactivity_hours", 0))
        rej_docs = int(shipment_data.get("rejected_documents_count", 0))
        customs_duration = float(shipment_data.get("customs_duration_hours", 0))
        customs_status = shipment_data.get("customs_status", "Approved")
        exceptions = int(shipment_data.get("operational_exceptions_count", 0))
        remaining_tasks = int(shipment_data.get("remaining_tasks_count", 0))
        status = shipment_data.get("current_status", "Booked")

        # 1. Unexpected shipment inactivity
        if inactivity >= 36:
            anomalies.append(AnomalyItem(
                anomaly_id="ANOM-INACT-01",
                type="Prolonged Inactivity",
                severity="Critical" if inactivity > 48 else "High",
                score=0.88,
                description=f"Zero milestone updates or telematics pings for {inactivity:.0f} hours while marked '{status}'.",
                suggested_action="Issue automated carrier check-in request and escalate to Fleet Ops Manager.",
                detected_at=now_str
            ))
        elif inactivity >= 18:
            anomalies.append(AnomalyItem(
                anomaly_id="ANOM-INACT-02",
                type="Telemetry Gap",
                severity="Medium",
                score=0.55,
                description=f"No telematics beacon received in {inactivity:.0f} hours.",
                suggested_action="Verify transporter API connection and signal gateway health.",
                detected_at=now_str
            ))

        # 2. Repeated document rejections
        if rej_docs >= 2:
            anomalies.append(AnomalyItem(
                anomaly_id="ANOM-DOC-REJ-01",
                type="Repeated Document Rejection",
                severity="High",
                score=0.82,
                description=f"{rej_docs} compliance documents failed customs or agent inspection consecutively.",
                suggested_action="Lock automated submission and arrange direct broker consultation to reconcile HSN/Incoterms.",
                detected_at=now_str
            ))

        # 3. Unusually long customs clearance
        if customs_duration > 48 and customs_status in ["Pending", "In Review", "Held"]:
            anomalies.append(AnomalyItem(
                anomaly_id="ANOM-CUST-STALL-01",
                type="Customs Clearance Stall",
                severity="Critical" if customs_status == "Held" else "High",
                score=0.91,
                description=f"Shipment has been under customs inspection for {customs_duration:.0f} hours, exceeding standard threshold (24h).",
                suggested_action="Submit urgent inquiry to customs authority liaison and provide commercial bond guarantee.",
                detected_at=now_str
            ))

        # 4. Operational exceptions
        if exceptions > 0:
            anomalies.append(AnomalyItem(
                anomaly_id="ANOM-EXC-01",
                type="Operational Discrepancy",
                severity="High" if exceptions > 1 else "Medium",
                score=0.75,
                description=f"{exceptions} operational exception flag(s) logged by handling depot.",
                suggested_action="Inspect warehouse scan logs and verify physical container seal integrity.",
                detected_at=now_str
            ))

        # 5. Abnormal task completion pattern
        if status in ["In Transit", "Out for Delivery"] and remaining_tasks >= 4:
            anomalies.append(AnomalyItem(
                anomaly_id="ANOM-TASK-OUTOFORDER",
                type="Premature Dispatch Divergence",
                severity="Medium",
                score=0.62,
                description=f"Shipment advanced to '{status}' while {remaining_tasks} prerequisite tasks remain incomplete.",
                suggested_action="Require supervisor sign-off on outstanding origin tasks.",
                detected_at=now_str
            ))

        is_anomaly = (len(anomalies) > 0) or is_model_anomaly
        score_val = round(max([a.score for a in anomalies]) if anomalies else (0.15 if not is_model_anomaly else 0.65), 2)

        return AnomalyDetectionResult(
            is_anomaly=is_anomaly,
            anomaly_score=score_val,
            anomalies=anomalies,
            total_anomalies=len(anomalies)
        )

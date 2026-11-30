import os
import joblib
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, Any
from .data_preprocessing import extract_features_vector
from .schemas import ETAPredictionResult

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "eta_model.joblib")

class ETAPredictor:
    def __init__(self):
        self.model = None
        self.load_model()

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
            except Exception as e:
                print(f"[ETAPredictor] Model load error: {e}")
                self.model = None

    def predict(self, shipment_data: Dict[str, Any], original_eta_str: str) -> ETAPredictionResult:
        try:
            original_eta_dt = datetime.fromisoformat(original_eta_str.replace("Z", "+00:00"))
        except Exception:
            original_eta_dt = datetime.utcnow() + timedelta(days=2)

        feat_vec = extract_features_vector(shipment_data).reshape(1, -1)
        
        # Regression prediction for delay delta in hours
        if self.model is not None:
            predicted_delta_hours = float(self.model.predict(feat_vec)[0])
        else:
            # Physics & logistics heuristic base
            mode = shipment_data.get("transport_mode", "Road")
            distance = float(shipment_data.get("distance_km", 600))
            rej_docs = shipment_data.get("rejected_documents_count", 0)
            customs_status = shipment_data.get("customs_status", "Approved")
            exceptions = shipment_data.get("operational_exceptions_count", 0)
            inactivity = float(shipment_data.get("inactivity_hours", 0))

            delta = 0.0
            if rej_docs > 0:
                delta += 18.0 * rej_docs
            if customs_status in ["Held", "Rejected"]:
                delta += 24.0
            elif customs_status in ["Pending", "In Review"]:
                delta += 6.0
            if inactivity > 12:
                delta += inactivity * 0.75
            if exceptions > 0:
                delta += exceptions * 8.0

            predicted_delta_hours = max(-4.0, delta)

        predicted_eta_dt = original_eta_dt + timedelta(hours=predicted_delta_hours)
        
        confidence_range = round(1.5 + abs(predicted_delta_hours) * 0.12, 1)
        confidence_pct = max(70.0, round(97.0 - abs(predicted_delta_hours) * 0.6, 1))

        if predicted_delta_hours > 6.0:
            progress_status = "Delayed Expected"
        elif predicted_delta_hours < -2.0:
            progress_status = "Ahead of Schedule"
        else:
            progress_status = "On Schedule"

        return ETAPredictionResult(
            original_eta=original_eta_dt.isoformat(),
            predicted_eta=predicted_eta_dt.isoformat(),
            eta_diff_hours=round(predicted_delta_hours, 1),
            confidence_range_hours=confidence_range,
            confidence_level_pct=confidence_pct,
            progress_status=progress_status,
            timestamp=datetime.utcnow().isoformat()
        )

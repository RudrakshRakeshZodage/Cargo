import numpy as np
import pandas as pd
from typing import Dict, Any, List

TRANSPORT_MODES = ["Ocean", "Air", "Road", "Rail"]
STATUS_OPTIONS = ["Booked", "Cargo Received", "Customs Clearance", "In Transit", "Out for Delivery", "Delivered", "Delayed"]
CUSTOMS_STATUSES = ["Pending", "In Review", "Approved", "Held", "Rejected"]

FEATURE_NAMES = [
    "distance_km",
    "mode_Ocean",
    "mode_Air",
    "mode_Road",
    "mode_Rail",
    "status_progress",
    "remaining_tasks_count",
    "pending_documents_count",
    "rejected_documents_count",
    "historical_route_delay_avg_hours",
    "customs_held_or_rejected",
    "customs_duration_hours",
    "operational_exceptions_count",
    "inactivity_hours",
    "current_progress_pct"
]

def map_status_progress(status: str) -> float:
    mapping = {
        "Booked": 0.1,
        "Cargo Received": 0.25,
        "Customs Clearance": 0.45,
        "In Transit": 0.70,
        "Out for Delivery": 0.90,
        "Delivered": 1.0,
        "Delayed": 0.50
    }
    return mapping.get(status, 0.3)

def extract_features_vector(data: Dict[str, Any]) -> np.ndarray:
    """
    Transforms raw shipment input dictionary into a 15-dimensional numeric feature vector.
    """
    mode = data.get("transport_mode", "Road")
    status = data.get("current_status", "Booked")
    customs_status = data.get("customs_status", "Pending")

    vec = [
        float(data.get("distance_km", 500.0)),
        1.0 if mode == "Ocean" else 0.0,
        1.0 if mode == "Air" else 0.0,
        1.0 if mode == "Road" else 0.0,
        1.0 if mode == "Rail" else 0.0,
        map_status_progress(status),
        float(data.get("remaining_tasks_count", 0)),
        float(data.get("pending_documents_count", 0)),
        float(data.get("rejected_documents_count", 0)),
        float(data.get("historical_route_delay_avg_hours", 2.0)),
        1.0 if customs_status in ["Held", "Rejected"] else (0.5 if customs_status in ["Pending", "In Review"] else 0.0),
        float(data.get("customs_duration_hours", 0.0)),
        float(data.get("operational_exceptions_count", 0)),
        float(data.get("inactivity_hours", 0.0)),
        float(data.get("current_progress_pct", 0.0)) / 100.0
    ]
    return np.array(vec, dtype=np.float32)

def extract_features_df(records: List[Dict[str, Any]]) -> pd.DataFrame:
    vectors = [extract_features_vector(r) for r in records]
    return pd.DataFrame(vectors, columns=FEATURE_NAMES)

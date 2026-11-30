from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class ShipmentMLFeatures(BaseModel):
    shipment_id: str
    origin: str
    destination: str
    transport_mode: str  # Ocean, Air, Road, Rail
    distance_km: float
    current_status: str  # Booked, Cargo Received, Customs Clearance, In Transit, Out for Delivery, Delivered, Delayed
    remaining_tasks_count: int = 0
    pending_documents_count: int = 0
    rejected_documents_count: int = 0
    historical_route_delay_avg_hours: float = 0.0
    customs_status: str = "Pending"  # Pending, In Review, Approved, Held, Rejected
    customs_duration_hours: float = 0.0
    operational_exceptions_count: int = 0
    inactivity_hours: float = 0.0
    est_duration_hours: float = 48.0
    current_progress_pct: float = 0.0

class ContributingFactor(BaseModel):
    factor: str
    impact: str  # "high", "medium", "low"
    weight: float
    description: str

class DelayPredictionResult(BaseModel):
    delay_probability: float  # 0 to 100%
    risk_level: str  # Low, Medium, High, Critical
    predicted_delay_hours: float
    contributing_factors: List[ContributingFactor]
    preventive_actions: List[str]
    model_version: str = "RF-Classifier-v2.1"
    timestamp: str

class ETAPredictionResult(BaseModel):
    original_eta: str
    predicted_eta: str
    eta_diff_hours: float
    confidence_range_hours: float  # +/- hours
    confidence_level_pct: float
    progress_status: str
    timestamp: str

class AnomalyItem(BaseModel):
    anomaly_id: str
    type: str  # "Inactivity", "Customs Stalled", "Document Rejection Spike", "Milestone Divergence"
    severity: str  # "Low", "Medium", "High", "Critical"
    score: float
    description: str
    suggested_action: str
    detected_at: str

class AnomalyDetectionResult(BaseModel):
    is_anomaly: bool
    anomaly_score: float  # -1 to 1 or 0 to 1
    anomalies: List[AnomalyItem]
    total_anomalies: int

class RecommendationItem(BaseModel):
    id: str
    title: str
    action_type: str  # "NOTIFY_BROKER", "RESCHEDULE_CARRIER", "RE_UPLOAD_DOC", "REMIND_STAKEHOLDER", "EXPEDITE_TASK"
    priority: str  # "Low", "Medium", "High", "Critical"
    explanation: str
    target_role: str
    action_label: str
    action_payload: Dict[str, Any] = {}

class ComprehensiveAIAnalysis(BaseModel):
    shipment_id: str
    risk_score: float  # 0 - 100
    risk_level: str  # Low, Medium, High, Critical
    delay_prediction: DelayPredictionResult
    eta_prediction: ETAPredictionResult
    anomaly_detection: AnomalyDetectionResult
    recommendations: List[RecommendationItem]
    analyzed_at: str

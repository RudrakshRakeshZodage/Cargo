from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

class TaskBase(BaseModel):
    title: str
    assigned_role: str
    priority: str = "Medium"
    due_date: Optional[datetime] = None

class TaskCreate(TaskBase):
    shipment_id: str

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None
    assigned_role: Optional[str] = None
    completed_at: Optional[datetime] = None

class TaskOut(TaskBase):
    id: str
    shipment_id: str
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class DocumentBase(BaseModel):
    document_type: str
    filename: str
    file_size: str = "1.5 MB"
    uploaded_by_role: str = "Customs Broker"

class DocumentCreate(DocumentBase):
    shipment_id: str
    extracted_text: Optional[str] = ""

class DocumentAction(BaseModel):
    status: str  # Approved, Rejected, In Review
    rejection_reason: Optional[str] = None
    actor_role: str = "Customs Broker"

class DocumentOut(DocumentBase):
    id: str
    shipment_id: str
    file_url: str
    status: str
    version: int
    validation_status: str
    confidence_score: float
    extracted_fields_json: str
    rejection_reason: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class TimelineEventOut(BaseModel):
    id: str
    shipment_id: str
    event_type: str
    title: str
    description: str
    actor_role: str
    actor_name: str
    metadata_json: str
    created_at: datetime

    class Config:
        from_attributes = True

class AIAnalysisHistoryOut(BaseModel):
    id: str
    shipment_id: str
    risk_score: float
    risk_level: str
    delay_probability: float
    predicted_delay_hours: float
    original_eta: datetime
    predicted_eta: datetime
    analyzed_at: datetime

    class Config:
        from_attributes = True

class ShipmentBase(BaseModel):
    id: str
    title: str
    origin: str
    destination: str
    transport_mode: str = "Ocean"
    status: str = "Booked"
    current_location: str = "Origin Terminal"
    progress_pct: float = 15.0
    distance_km: float = 1200.0
    weight_kg: float = 5000.0
    volume_cbm: float = 24.0
    consignee_name: str = "Global Tech Imports B.V."
    shipper_name: str = "Apex Precision Manufacturing Ltd."
    carrier_name: str = "Maersk Intermodal Line"
    departure_date: datetime
    estimated_delivery: datetime

class ShipmentCreate(ShipmentBase):
    pass

class ShipmentStatusUpdate(BaseModel):
    status: str
    current_location: Optional[str] = None
    progress_pct: Optional[float] = None
    actor_role: str = "Freight Forwarder"
    notes: Optional[str] = None

class ShipmentOut(ShipmentBase):
    actual_delivery: Optional[datetime] = None
    customs_status: str
    customs_duration_hours: float
    inactivity_hours: float
    operational_exceptions_count: int
    risk_score: float
    risk_level: str
    delay_probability: float
    predicted_delay_hours: float
    predicted_eta: Optional[datetime] = None
    last_ai_analysis: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    tasks: List[TaskOut] = []
    documents: List[DocumentOut] = []
    timeline_events: List[TimelineEventOut] = []
    ai_analyses: List[AIAnalysisHistoryOut] = []

    class Config:
        from_attributes = True

class ChatQueryRequest(BaseModel):
    message: str
    user_role: str = "Freight Forwarder"
    shipment_id: Optional[str] = None

class ChatActionSuggestion(BaseModel):
    label: str
    action_type: str
    target_id: Optional[str] = None
    payload: Dict[str, Any] = {}

class ChatQueryResponse(BaseModel):
    reply: str
    relevant_shipment_ids: List[str] = []
    suggestions: List[str] = []
    actions: List[ChatActionSuggestion] = []
    data_source: str = "CargoConnect Database & Real-time AI Engine"

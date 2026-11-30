import json
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from .database import Base

class Shipment(Base):
    __tablename__ = "shipments"

    id = Column(String(50), primary_key=True, index=True)  # e.g. CG-2026-001
    title = Column(String(200), nullable=False)
    origin = Column(String(100), nullable=False)
    destination = Column(String(100), nullable=False)
    transport_mode = Column(String(50), default="Ocean")  # Ocean, Air, Road, Rail
    status = Column(String(50), default="Booked")  # Booked, Cargo Received, Customs Clearance, In Transit, Out for Delivery, Delivered, Delayed
    current_location = Column(String(100), default="Origin Terminal")
    progress_pct = Column(Float, default=15.0)
    distance_km = Column(Float, default=1200.0)
    weight_kg = Column(Float, default=5000.0)
    volume_cbm = Column(Float, default=24.0)
    consignee_name = Column(String(150), default="Global Tech Imports B.V.")
    shipper_name = Column(String(150), default="Apex Precision Manufacturing Ltd.")
    carrier_name = Column(String(150), default="Maersk Intermodal Line")
    
    departure_date = Column(DateTime, default=datetime.utcnow)
    estimated_delivery = Column(DateTime, default=datetime.utcnow)
    actual_delivery = Column(DateTime, nullable=True)

    # Operational & AI indicators
    customs_status = Column(String(50), default="Pending")  # Pending, In Review, Approved, Held, Rejected
    customs_duration_hours = Column(Float, default=0.0)
    inactivity_hours = Column(Float, default=0.0)
    operational_exceptions_count = Column(Integer, default=0)

    # AI Prediction cached snapshot
    risk_score = Column(Float, default=20.0)
    risk_level = Column(String(20), default="Low")  # Low, Medium, High, Critical
    delay_probability = Column(Float, default=15.0)
    predicted_delay_hours = Column(Float, default=0.0)
    predicted_eta = Column(DateTime, nullable=True)
    last_ai_analysis = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    tasks = relationship("ShipmentTask", back_populates="shipment", cascade="all, delete-orphan")
    documents = relationship("ShipmentDocument", back_populates="shipment", cascade="all, delete-orphan")
    timeline_events = relationship("ShipmentTimelineEvent", back_populates="shipment", cascade="all, delete-orphan", order_by="desc(ShipmentTimelineEvent.created_at)")
    ai_analyses = relationship("ShipmentAIAnalysisRecord", back_populates="shipment", cascade="all, delete-orphan", order_by="desc(ShipmentAIAnalysisRecord.analyzed_at)")

class ShipmentTask(Base):
    __tablename__ = "shipment_tasks"

    id = Column(String(50), primary_key=True)
    shipment_id = Column(String(50), ForeignKey("shipments.id"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    assigned_role = Column(String(50), default="Freight Forwarder")  # Exporter, Freight Forwarder, Customs Broker, Transporter, Consignee
    status = Column(String(50), default="Pending")  # Pending, In Progress, Completed, Blocked
    priority = Column(String(20), default="Medium")  # Low, Medium, High, Urgent
    due_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    shipment = relationship("Shipment", back_populates="tasks")

class ShipmentDocument(Base):
    __tablename__ = "shipment_documents"

    id = Column(String(50), primary_key=True)
    shipment_id = Column(String(50), ForeignKey("shipments.id"), nullable=False, index=True)
    document_type = Column(String(100), nullable=False)  # Commercial Invoice, Bill of Lading, etc.
    filename = Column(String(255), nullable=False)
    file_url = Column(String(500), default="/sample_docs/doc.pdf")
    file_size = Column(String(50), default="1.8 MB")
    uploaded_by_role = Column(String(50), default="Customs Broker")
    status = Column(String(50), default="Pending")  # Pending, In Review, Approved, Rejected
    version = Column(Integer, default=1)
    validation_status = Column(String(50), default="Verified")  # Verified, Attention Needed, Action Required
    confidence_score = Column(Float, default=0.92)
    extracted_fields_json = Column(Text, default="{}")
    rejection_reason = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    shipment = relationship("Shipment", back_populates="documents")

class ShipmentTimelineEvent(Base):
    __tablename__ = "shipment_timeline_events"

    id = Column(String(50), primary_key=True)
    shipment_id = Column(String(50), ForeignKey("shipments.id"), nullable=False, index=True)
    event_type = Column(String(50), default="STATUS_CHANGE")
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    actor_role = Column(String(50), default="System")
    actor_name = Column(String(100), default="CargoConnect Bot")
    metadata_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)

    shipment = relationship("Shipment", back_populates="timeline_events")

class ShipmentAIAnalysisRecord(Base):
    __tablename__ = "shipment_ai_analyses"

    id = Column(String(50), primary_key=True)
    shipment_id = Column(String(50), ForeignKey("shipments.id"), nullable=False, index=True)
    risk_score = Column(Float, nullable=False)
    risk_level = Column(String(20), nullable=False)
    delay_probability = Column(Float, nullable=False)
    predicted_delay_hours = Column(Float, nullable=False)
    original_eta = Column(DateTime, nullable=False)
    predicted_eta = Column(DateTime, nullable=False)
    anomalies_json = Column(Text, default="[]")
    recommendations_json = Column(Text, default="[]")
    contributing_factors_json = Column(Text, default="[]")
    preventive_actions_json = Column(Text, default="[]")
    analyzed_at = Column(DateTime, default=datetime.utcnow)

    shipment = relationship("Shipment", back_populates="ai_analyses")

import json
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Shipment, ShipmentTimelineEvent, ShipmentTask, ShipmentDocument
from ..schemas import ShipmentOut, ShipmentCreate, ShipmentStatusUpdate
from ..ai_engine.inference import ai_service

router = APIRouter(prefix="/api/shipments", tags=["shipments"])

@router.get("", response_model=List[ShipmentOut])
def list_shipments(
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    transport_mode: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Shipment)
    if status and status != "All":
        query = query.filter(Shipment.status == status)
    if risk_level and risk_level != "All":
        query = query.filter(Shipment.risk_level == risk_level)
    if transport_mode and transport_mode != "All":
        query = query.filter(Shipment.transport_mode == transport_mode)
    if search:
        search_fmt = f"%{search}%"
        query = query.filter(
            (Shipment.id.ilike(search_fmt)) |
            (Shipment.title.ilike(search_fmt)) |
            (Shipment.origin.ilike(search_fmt)) |
            (Shipment.destination.ilike(search_fmt)) |
            (Shipment.carrier_name.ilike(search_fmt))
        )
    return query.order_by(Shipment.created_at.desc()).all()

@router.get("/{shipment_id}", response_model=ShipmentOut)
def get_shipment(shipment_id: str, db: Session = Depends(get_db)):
    shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail=f"Shipment {shipment_id} not found")
    return shipment

@router.post("", response_model=ShipmentOut)
def create_shipment(payload: ShipmentCreate, db: Session = Depends(get_db)):
    existing = db.query(Shipment).filter(Shipment.id == payload.id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Shipment ID {payload.id} already exists")

    shipment = Shipment(
        id=payload.id,
        title=payload.title,
        origin=payload.origin,
        destination=payload.destination,
        transport_mode=payload.transport_mode,
        status=payload.status,
        current_location=payload.current_location,
        progress_pct=payload.progress_pct,
        distance_km=payload.distance_km,
        weight_kg=payload.weight_kg,
        volume_cbm=payload.volume_cbm,
        consignee_name=payload.consignee_name,
        shipper_name=payload.shipper_name,
        carrier_name=payload.carrier_name,
        departure_date=payload.departure_date,
        estimated_delivery=payload.estimated_delivery,
        customs_status="Pending",
        risk_score=18.0,
        risk_level="Low",
        delay_probability=12.0
    )
    db.add(shipment)
    db.flush()

    # Create initial timeline event
    evt = ShipmentTimelineEvent(
        id=str(uuid.uuid4()),
        shipment_id=shipment.id,
        event_type="BOOKING_CREATED",
        title="Shipment Booking Created",
        description=f"Consignment booked from {shipment.origin} to {shipment.destination} via {shipment.transport_mode}.",
        actor_role="Exporter",
        actor_name=shipment.shipper_name
    )
    db.add(evt)

    # Initial default operational tasks
    init_tasks = [
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id=shipment.id,
            title="Upload Export Declaration & Commercial Invoice",
            assigned_role="Exporter",
            status="Pending",
            priority="High",
            due_date=payload.departure_date
        ),
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id=shipment.id,
            title="Confirm Vessel/Flight Space Booking",
            assigned_role="Freight Forwarder",
            status="In Progress",
            priority="Medium",
            due_date=payload.departure_date
        ),
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id=shipment.id,
            title="Customs Regulatory Clearance",
            assigned_role="Customs Broker",
            status="Pending",
            priority="High",
            due_date=payload.departure_date
        )
    ]
    for t in init_tasks:
        db.add(t)

    db.commit()
    db.refresh(shipment)
    return shipment

@router.patch("/{shipment_id}/status", response_model=ShipmentOut)
def update_shipment_status(
    shipment_id: str,
    payload: ShipmentStatusUpdate,
    db: Session = Depends(get_db)
):
    shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")

    old_status = shipment.status
    shipment.status = payload.status
    if payload.current_location:
        shipment.current_location = payload.current_location
    if payload.progress_pct is not None:
        shipment.progress_pct = payload.progress_pct

    # Auto-adjust customs status if moving past clearance
    if payload.status in ["In Transit", "Out for Delivery", "Delivered"]:
        if shipment.customs_status in ["Pending", "In Review"]:
            shipment.customs_status = "Approved"

    if payload.status == "Delivered":
        shipment.actual_delivery = datetime.utcnow()
        shipment.progress_pct = 100.0

    # Record Timeline Event
    note_txt = f" ({payload.notes})" if payload.notes else ""
    evt = ShipmentTimelineEvent(
        id=str(uuid.uuid4()),
        shipment_id=shipment.id,
        event_type="STATUS_CHANGE",
        title=f"Status Changed: {old_status} → {payload.status}",
        description=f"Updated by {payload.actor_role}. Current Location: {shipment.current_location}{note_txt}",
        actor_role=payload.actor_role,
        actor_name=f"{payload.actor_role} Representative"
    )
    db.add(evt)
    db.commit()
    db.refresh(shipment)
    return shipment

@router.delete("/{shipment_id}")
def delete_shipment(shipment_id: str, db: Session = Depends(get_db)):
    shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    db.delete(shipment)
    db.commit()
    return {"message": f"Shipment {shipment_id} deleted successfully"}

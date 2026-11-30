import json
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Shipment, ShipmentDocument, ShipmentTimelineEvent
from ..schemas import DocumentOut, DocumentAction
from ..ai_engine.document_assistant import DocumentAssistant
from ..ai_engine.inference import ai_service

router = APIRouter(prefix="/api/documents", tags=["documents"])
doc_assistant = DocumentAssistant()

@router.get("/shipment/{shipment_id}", response_model=List[DocumentOut])
def list_shipment_documents(shipment_id: str, db: Session = Depends(get_db)):
    return db.query(ShipmentDocument).filter(ShipmentDocument.shipment_id == shipment_id).order_by(ShipmentDocument.created_at.desc()).all()

@router.post("/upload", response_model=DocumentOut)
def upload_document(
    shipment_id: str = Form(...),
    document_type: str = Form(...),
    filename: str = Form(...),
    file_size: str = Form("1.8 MB"),
    uploaded_by_role: str = Form("Customs Broker"),
    extracted_text: Optional[str] = Form(""),
    db: Session = Depends(get_db)
):
    shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")

    # Run AI Document Assistant Intelligence
    shipment_dict = {
        "shipment_id": shipment.id,
        "weight_kg": shipment.weight_kg,
        "consignee_name": shipment.consignee_name,
        "shipper_name": shipment.shipper_name
    }
    ai_audit = doc_assistant.analyze_document(filename, extracted_text or "", shipment_dict)

    # Check if a document of this type already exists to increment version
    existing_doc = db.query(ShipmentDocument).filter(
        ShipmentDocument.shipment_id == shipment_id,
        ShipmentDocument.document_type == document_type
    ).order_by(ShipmentDocument.version.desc()).first()

    next_version = (existing_doc.version + 1) if existing_doc else 1

    doc = ShipmentDocument(
        id=str(uuid.uuid4()),
        shipment_id=shipment.id,
        document_type=ai_audit["document_type"] or document_type,
        filename=filename,
        file_url=f"/docs/{shipment_id}/{filename}",
        file_size=file_size,
        uploaded_by_role=uploaded_by_role,
        status="In Review" if ai_audit["requires_attention"] else "Pending",
        version=next_version,
        validation_status=ai_audit["validation_status"],
        confidence_score=ai_audit["confidence_score"],
        extracted_fields_json=json.dumps(ai_audit["extracted_fields"]),
        rejection_reason=None
    )
    db.add(doc)

    # Add timeline event
    evt = ShipmentTimelineEvent(
        id=str(uuid.uuid4()),
        shipment_id=shipment.id,
        event_type="DOC_UPLOADED",
        title=f"Document Uploaded: {doc.document_type} (v{next_version})",
        description=f"Uploaded by {uploaded_by_role}. AI Validation Status: {doc.validation_status} ({doc.confidence_score*100:.0f}% confidence).",
        actor_role=uploaded_by_role,
        actor_name=f"{uploaded_by_role} Agent",
        metadata_json=json.dumps({"document_id": doc.id, "validation_status": doc.validation_status})
    )
    db.add(evt)
    db.commit()
    db.refresh(doc)
    return doc

@router.post("/{document_id}/action", response_model=DocumentOut)
def document_action(
    document_id: str,
    action: DocumentAction,
    db: Session = Depends(get_db)
):
    doc = db.query(ShipmentDocument).filter(ShipmentDocument.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    shipment = db.query(Shipment).filter(Shipment.id == doc.shipment_id).first()
    old_status = doc.status
    doc.status = action.status

    if action.status == "Rejected":
        doc.rejection_reason = action.rejection_reason or "Document validation failed compliance check."
        doc.validation_status = "Action Required"
        evt_type = "DOC_REJECTED"
        evt_title = f"Document Rejected: {doc.document_type}"
        evt_desc = f"Rejected by {action.actor_role}. Reason: {doc.rejection_reason}"
    else:
        doc.rejection_reason = None
        doc.validation_status = "Verified"
        evt_type = "DOC_APPROVED"
        evt_title = f"Document Approved: {doc.document_type}"
        evt_desc = f"Approved and signed off by {action.actor_role}."

    evt = ShipmentTimelineEvent(
        id=str(uuid.uuid4()),
        shipment_id=doc.shipment_id,
        event_type=evt_type,
        title=evt_title,
        description=evt_desc,
        actor_role=action.actor_role,
        actor_name=f"{action.actor_role} Officer"
    )
    db.add(evt)

    # If this was a customs document and approved, check if all customs docs are approved
    if doc.document_type in ["Customs Declaration", "Commercial Invoice", "Bill of Lading"] and action.status == "Approved":
        pending_customs = db.query(ShipmentDocument).filter(
            ShipmentDocument.shipment_id == doc.shipment_id,
            ShipmentDocument.status != "Approved"
        ).count()
        if pending_customs == 0 and shipment:
            shipment.customs_status = "Approved"

    db.commit()
    db.refresh(doc)
    return doc

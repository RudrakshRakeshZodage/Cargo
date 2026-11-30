import json
import uuid
from datetime import datetime, timedelta
from .database import engine, Base, SessionLocal
from .models import Shipment, ShipmentTask, ShipmentDocument, ShipmentTimelineEvent, ShipmentAIAnalysisRecord

def seed_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    now = datetime.utcnow()

    # ==========================================
    # 1. CORE DEMO SHIPMENT: CG-2026-001
    # ==========================================
    cg001 = Shipment(
        id="CG-2026-001",
        title="High-Precision Semiconductor Fab Equipment",
        origin="Shanghai, CN",
        destination="Rotterdam, NL",
        transport_mode="Ocean",
        status="Customs Clearance",
        current_location="Shanghai Yangshan Terminal Gate 4",
        progress_pct=35.0,
        distance_km=19850.0,
        weight_kg=14200.0,
        volume_cbm=48.5,
        consignee_name="EuroTech Microelectronics B.V.",
        shipper_name="Apex Nanotech Fabrication Ltd.",
        carrier_name="Ocean Alliance / CSCL Globe",
        departure_date=now - timedelta(days=2),
        estimated_delivery=now + timedelta(days=22),
        customs_status="In Review",
        customs_duration_hours=28.0,
        inactivity_hours=8.0,
        operational_exceptions_count=1,
        risk_score=68.5,
        risk_level="High",
        delay_probability=72.0,
        predicted_delay_hours=18.5,
        predicted_eta=now + timedelta(days=22, hours=18),
        last_ai_analysis=now - timedelta(hours=1)
    )
    db.add(cg001)

    # Documents for CG-2026-001
    doc_inv = ShipmentDocument(
        id=str(uuid.uuid4()),
        shipment_id="CG-2026-001",
        document_type="Commercial Invoice",
        filename="Commercial_Invoice_INV-8921.pdf",
        file_url="/sample_docs/Commercial_Invoice_INV-8921.pdf",
        file_size="2.4 MB",
        uploaded_by_role="Customs Broker",
        status="In Review",
        version=1,
        validation_status="Attention Needed",
        confidence_score=0.74,
        extracted_fields_json=json.dumps({
            "invoice_number": "INV-8921",
            "invoice_date": "2026-11-26",
            "seller_name": "Apex Nanotech Fabrication Ltd.",
            "buyer_name": "EuroTech Microelectronics B.V.",
            "total_amount": 1845000.0,
            "currency": "USD",
            "incoterms": "Missing",
            "declared_weight_kg": 13900.0
        }),
        rejection_reason=None,
        created_at=now - timedelta(hours=14)
    )
    
    doc_bol = ShipmentDocument(
        id=str(uuid.uuid4()),
        shipment_id="CG-2026-001",
        document_type="Bill of Lading",
        filename="Master_BOL_OAN-99201.pdf",
        file_url="/sample_docs/Master_BOL_OAN-99201.pdf",
        file_size="1.9 MB",
        uploaded_by_role="Freight Forwarder",
        status="Approved",
        version=1,
        validation_status="Verified",
        confidence_score=0.98,
        extracted_fields_json=json.dumps({
            "bl_number": "OAN-99201",
            "shipper": "Apex Nanotech Fabrication Ltd.",
            "consignee": "EuroTech Microelectronics B.V.",
            "port_of_loading": "Shanghai Yangshan, CN",
            "port_of_discharge": "Rotterdam Maasvlakte, NL",
            "declared_weight_kg": 14200.0
        }),
        rejection_reason=None,
        created_at=now - timedelta(hours=22)
    )
    db.add_all([doc_inv, doc_bol])

    # Tasks for CG-2026-001
    tasks_001 = [
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            title="Export Booking & Packing Manifest",
            assigned_role="Exporter",
            status="Completed",
            priority="High",
            due_date=now - timedelta(days=2),
            completed_at=now - timedelta(days=2)
        ),
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            title="Carrier Vessel Slot Reservation",
            assigned_role="Freight Forwarder",
            status="Completed",
            priority="Medium",
            due_date=now - timedelta(days=1),
            completed_at=now - timedelta(days=1)
        ),
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            title="Resolve Commercial Invoice Incoterms & Customs Approval",
            assigned_role="Customs Broker",
            status="Pending",
            priority="Urgent",
            due_date=now + timedelta(hours=8)
        ),
        ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            title="Execute Terminal Gate Handoff & Dispatch In-Transit",
            assigned_role="Transporter",
            status="Pending",
            priority="High",
            due_date=now + timedelta(hours=18)
        )
    ]
    for t in tasks_001:
        db.add(t)

    # Timeline events for CG-2026-001
    timeline_001 = [
        ShipmentTimelineEvent(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            event_type="BOOKING_CREATED",
            title="Consignment Created by Exporter",
            description="Apex Nanotech Fabrication Ltd. initiated export booking for high-precision lithography parts.",
            actor_role="Exporter",
            actor_name="Apex Logistics Desk",
            created_at=now - timedelta(days=2, hours=4)
        ),
        ShipmentTimelineEvent(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            event_type="STATUS_CHANGE",
            title="Freight Forwarder Accepted Cargo",
            description="Forwarder verified slot allocation aboard CSCL Globe.",
            actor_role="Freight Forwarder",
            actor_name="Apex Intermodal Partner",
            created_at=now - timedelta(days=1, hours=10)
        ),
        ShipmentTimelineEvent(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            event_type="DOC_UPLOADED",
            title="Customs Documentation Lodged",
            description="Customs Broker uploaded Commercial_Invoice_INV-8921.pdf.",
            actor_role="Customs Broker",
            actor_name="Sinotrans Customs Desk",
            created_at=now - timedelta(hours=14)
        ),
        ShipmentTimelineEvent(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            event_type="AI_ANALYSIS",
            title="AI Document Intelligence Flagged Missing Field",
            description="AI Assistant detected missing Incoterms specification and 300kg weight delta vs booking.",
            actor_role="CargoAI Engine",
            actor_name="DocAssistant v2.1",
            created_at=now - timedelta(hours=13, minutes=50)
        )
    ]
    for ev in timeline_001:
        db.add(ev)

    # Seed historical AI analysis trend points for CG-2026-001
    history_001 = [
        (now - timedelta(days=2), 18.0, "Low", 14.0, 0.0),
        (now - timedelta(days=1, hours=6), 34.0, "Medium", 31.0, 6.0),
        (now - timedelta(hours=13), 58.0, "High", 61.5, 14.0),
        (now - timedelta(hours=1), 68.5, "High", 72.0, 18.5),
    ]
    for ts, r_score, r_lvl, d_prob, d_hrs in history_001:
        db.add(ShipmentAIAnalysisRecord(
            id=str(uuid.uuid4()),
            shipment_id="CG-2026-001",
            risk_score=r_score,
            risk_level=r_lvl,
            delay_probability=d_prob,
            predicted_delay_hours=d_hrs,
            original_eta=cg001.estimated_delivery,
            predicted_eta=cg001.estimated_delivery + timedelta(hours=d_hrs),
            analyzed_at=ts
        ))

    # ==========================================
    # 2. ADDITIONAL REALISTIC SHIPMENTS
    # ==========================================
    shipments_data = [
        {
            "id": "CG-2026-002",
            "title": "Aviation Turbine Replacement Rotor & Spares",
            "origin": "Frankfurt, DE",
            "destination": "New York, USA",
            "transport_mode": "Air",
            "status": "In Transit",
            "current_location": "Mid-Atlantic Corridor (FL380)",
            "progress_pct": 68.0,
            "distance_km": 6200.0,
            "weight_kg": 3400.0,
            "volume_cbm": 12.0,
            "consignee_name": "Lufthansa Technik North America",
            "shipper_name": "Rolls-Royce Aerotech GmbH",
            "carrier_name": "Lufthansa Cargo / Flight LH8220",
            "departure_date": now - timedelta(hours=8),
            "estimated_delivery": now + timedelta(hours=10),
            "customs_status": "Approved",
            "customs_duration_hours": 4.0,
            "inactivity_hours": 1.0,
            "operational_exceptions_count": 0,
            "risk_score": 14.0,
            "risk_level": "Low",
            "delay_probability": 8.0,
            "predicted_delay_hours": -0.5
        },
        {
            "id": "CG-2026-003",
            "title": "Industrial Heavy Induction Motors & Drives",
            "origin": "Yokohama, JP",
            "destination": "Hamburg, DE",
            "transport_mode": "Ocean",
            "status": "Delayed",
            "current_location": "Suez Canal Anchor Point 2",
            "progress_pct": 52.0,
            "distance_km": 18200.0,
            "weight_kg": 28400.0,
            "volume_cbm": 72.0,
            "consignee_name": "Siemens Mobility AG",
            "shipper_name": "Yaskawa Electric Corp",
            "carrier_name": "ONE Network Express / ONE Apus",
            "departure_date": now - timedelta(days=12),
            "estimated_delivery": now + timedelta(days=8),
            "customs_status": "Held",
            "customs_duration_hours": 58.0,
            "inactivity_hours": 42.0,
            "operational_exceptions_count": 2,
            "risk_score": 86.0,
            "risk_level": "Critical",
            "delay_probability": 88.0,
            "predicted_delay_hours": 26.5
        },
        {
            "id": "CG-2026-004",
            "title": "Temperature-Controlled Pharmaceutical Vaccines",
            "origin": "Zurich, CH",
            "destination": "Singapore, SG",
            "transport_mode": "Air",
            "status": "In Transit",
            "current_location": "Changi Air Logistics Hub Ramp",
            "progress_pct": 88.0,
            "distance_km": 10300.0,
            "weight_kg": 1850.0,
            "volume_cbm": 8.2,
            "consignee_name": "SingHealth BioDistribution Ltd",
            "shipper_name": "Novartis Pharma AG",
            "carrier_name": "Singapore Airlines Cargo / SQ7312",
            "departure_date": now - timedelta(hours=18),
            "estimated_delivery": now + timedelta(hours=6),
            "customs_status": "Approved",
            "customs_duration_hours": 3.0,
            "inactivity_hours": 0.5,
            "operational_exceptions_count": 0,
            "risk_score": 11.0,
            "risk_level": "Low",
            "delay_probability": 5.0,
            "predicted_delay_hours": 0.0
        },
        {
            "id": "CG-2026-005",
            "title": "Automotive Stamping Steel Coils",
            "origin": "Chicago, USA",
            "destination": "Monterrey, MX",
            "transport_mode": "Rail",
            "status": "Cargo Received",
            "current_location": "BNSF Rail Classification Yard, Texas",
            "progress_pct": 28.0,
            "distance_km": 2400.0,
            "weight_kg": 46000.0,
            "volume_cbm": 34.0,
            "consignee_name": "Nemak Automotive S.A. de C.V.",
            "shipper_name": "United States Steel Corp",
            "carrier_name": "Ferromex Rail Transport",
            "departure_date": now - timedelta(days=1),
            "estimated_delivery": now + timedelta(days=4),
            "customs_status": "Pending",
            "customs_duration_hours": 12.0,
            "inactivity_hours": 18.0,
            "operational_exceptions_count": 0,
            "risk_score": 46.0,
            "risk_level": "Medium",
            "delay_probability": 42.0,
            "predicted_delay_hours": 6.0
        },
        {
            "id": "CG-2026-006",
            "title": "Photovoltaic Solar Inverters & Cells",
            "origin": "Ningbo, CN",
            "destination": "Long Beach, USA",
            "transport_mode": "Ocean",
            "status": "In Transit",
            "current_location": "Pacific Trans-Route Waypoint 9",
            "progress_pct": 62.0,
            "distance_km": 11200.0,
            "weight_kg": 19500.0,
            "volume_cbm": 55.0,
            "consignee_name": "NextEra Energy Systems Inc",
            "shipper_name": "Trina Solar Co Ltd",
            "carrier_name": "COSCO Shipping Lines / CS Star",
            "departure_date": now - timedelta(days=8),
            "estimated_delivery": now + timedelta(days=9),
            "customs_status": "Approved",
            "customs_duration_hours": 16.0,
            "inactivity_hours": 6.0,
            "operational_exceptions_count": 0,
            "risk_score": 32.0,
            "risk_level": "Medium",
            "delay_probability": 28.0,
            "predicted_delay_hours": 2.5
        },
        {
            "id": "CG-2026-007",
            "title": "Smart Consumer IoT Audio Devices",
            "origin": "Dallas, USA",
            "destination": "Atlanta, USA",
            "transport_mode": "Road",
            "status": "Delivered",
            "current_location": "Atlanta Distribution Center Dock 12",
            "progress_pct": 100.0,
            "distance_km": 1250.0,
            "weight_kg": 2100.0,
            "volume_cbm": 15.0,
            "consignee_name": "Target Logistics Direct Hub",
            "shipper_name": "Bose Global Distribution",
            "carrier_name": "Old Dominion Freight Line",
            "departure_date": now - timedelta(days=3),
            "estimated_delivery": now - timedelta(hours=4),
            "actual_delivery": now - timedelta(hours=3),
            "customs_status": "Approved",
            "customs_duration_hours": 0.0,
            "inactivity_hours": 0.0,
            "operational_exceptions_count": 0,
            "risk_score": 8.0,
            "risk_level": "Low",
            "delay_probability": 2.0,
            "predicted_delay_hours": -1.2
        }
    ]

    for item in shipments_data:
        s = Shipment(
            id=item["id"],
            title=item["title"],
            origin=item["origin"],
            destination=item["destination"],
            transport_mode=item["transport_mode"],
            status=item["status"],
            current_location=item["current_location"],
            progress_pct=item["progress_pct"],
            distance_km=item["distance_km"],
            weight_kg=item["weight_kg"],
            volume_cbm=item["volume_cbm"],
            consignee_name=item["consignee_name"],
            shipper_name=item["shipper_name"],
            carrier_name=item["carrier_name"],
            departure_date=item["departure_date"],
            estimated_delivery=item["estimated_delivery"],
            actual_delivery=item.get("actual_delivery"),
            customs_status=item["customs_status"],
            customs_duration_hours=item["customs_duration_hours"],
            inactivity_hours=item["inactivity_hours"],
            operational_exceptions_count=item["operational_exceptions_count"],
            risk_score=item["risk_score"],
            risk_level=item["risk_level"],
            delay_probability=item["delay_probability"],
            predicted_delay_hours=item["predicted_delay_hours"],
            predicted_eta=item["estimated_delivery"] + timedelta(hours=item["predicted_delay_hours"]),
            last_ai_analysis=now - timedelta(hours=2)
        )
        db.add(s)

        # Add a couple tasks and a document for each
        t1 = ShipmentTask(
            id=str(uuid.uuid4()),
            shipment_id=s.id,
            title="Consignment Clearance Check",
            assigned_role="Freight Forwarder",
            status="Completed" if s.status in ["In Transit", "Delivered"] else "In Progress",
            priority="Medium",
            due_date=s.departure_date
        )
        db.add(t1)

        d1 = ShipmentDocument(
            id=str(uuid.uuid4()),
            shipment_id=s.id,
            document_type="Bill of Lading" if s.transport_mode == "Ocean" else ("Air Waybill" if s.transport_mode == "Air" else "Consignment Note"),
            filename=f"Transport_Document_{s.id}.pdf",
            file_url=f"/sample_docs/{s.id}_doc.pdf",
            file_size="1.4 MB",
            uploaded_by_role="Freight Forwarder",
            status="Approved" if s.risk_level != "Critical" else "In Review",
            version=1,
            validation_status="Verified" if s.risk_level != "Critical" else "Attention Needed",
            confidence_score=0.95 if s.risk_level != "Critical" else 0.70,
            extracted_fields_json=json.dumps({"carrier": s.carrier_name, "mode": s.transport_mode})
        )
        db.add(d1)

        ev = ShipmentTimelineEvent(
            id=str(uuid.uuid4()),
            shipment_id=s.id,
            event_type="STATUS_CHANGE",
            title=f"Shipment Status: {s.status}",
            description=f"Recorded at {s.current_location}.",
            actor_role="Transporter",
            actor_name=s.carrier_name,
            created_at=s.departure_date + timedelta(hours=4)
        )
        db.add(ev)

        # Baseline + recent AI risk snapshot for each shipment
        db.add(ShipmentAIAnalysisRecord(
            id=str(uuid.uuid4()),
            shipment_id=s.id,
            risk_score=max(8.0, round(s.risk_score * 0.55, 1)),
            risk_level="Low" if s.risk_score * 0.55 < 25 else "Medium",
            delay_probability=max(5.0, round(s.delay_probability * 0.6, 1)),
            predicted_delay_hours=max(0.0, round(s.predicted_delay_hours * 0.4, 1)),
            original_eta=s.estimated_delivery,
            predicted_eta=s.estimated_delivery + timedelta(hours=max(0.0, s.predicted_delay_hours * 0.4)),
            analyzed_at=s.departure_date + timedelta(hours=2)
        ))
        db.add(ShipmentAIAnalysisRecord(
            id=str(uuid.uuid4()),
            shipment_id=s.id,
            risk_score=s.risk_score,
            risk_level=s.risk_level,
            delay_probability=s.delay_probability,
            predicted_delay_hours=s.predicted_delay_hours,
            original_eta=s.estimated_delivery,
            predicted_eta=s.predicted_eta,
            analyzed_at=now - timedelta(hours=2)
        ))

    db.commit()
    db.close()
    print("[Database] Seeded realistic CargoConnect demonstration records successfully.")

if __name__ == "__main__":
    seed_database()

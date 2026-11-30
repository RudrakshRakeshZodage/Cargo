import uuid
from typing import Dict, Any, List
from .schemas import RecommendationItem

class RecommendationEngine:
    def generate_recommendations(self, shipment_data: Dict[str, Any], risk_level: str) -> List[RecommendationItem]:
        recs: List[RecommendationItem] = []
        shipment_id = shipment_data.get("shipment_id", "CG-UNKNOWN")
        customs_status = shipment_data.get("customs_status", "Approved")
        pending_docs = int(shipment_data.get("pending_documents_count", 0))
        rej_docs = int(shipment_data.get("rejected_documents_count", 0))
        inactivity = float(shipment_data.get("inactivity_hours", 0))
        status = shipment_data.get("current_status", "Booked")
        remaining_tasks = int(shipment_data.get("remaining_tasks_count", 0))

        # 1. Customs documentation pending or rejected
        if rej_docs > 0:
            recs.append(RecommendationItem(
                id=f"REC-{uuid.uuid4().hex[:6].upper()}",
                title="Rejected Document Reconciliation Required",
                action_type="RE_UPLOAD_DOC",
                priority="Critical",
                explanation=f"{rej_docs} document(s) were flagged or rejected. Immediate re-upload with corrected tariff classifications is required to avoid port demurrage.",
                target_role="Customs Broker",
                action_label="Upload Corrected Document",
                action_payload={"shipment_id": shipment_id, "action": "open_upload_modal", "category": "customs"}
            ))
        elif pending_docs > 0 or customs_status in ["Pending", "In Review"]:
            recs.append(RecommendationItem(
                id=f"REC-{uuid.uuid4().hex[:6].upper()}",
                title="Customs Documentation Verification Pending",
                action_type="NOTIFY_BROKER",
                priority="High",
                explanation=f"Customs clearance is '{customs_status}' with {pending_docs} document(s) awaiting approval. Notify the licensed customs broker to expedite filing.",
                target_role="Customs Broker",
                action_label="Notify Customs Broker",
                action_payload={"shipment_id": shipment_id, "action": "notify_stakeholder", "target_role": "Customs Broker"}
            ))

        # 2. Delay risk increasing
        if risk_level in ["High", "Critical"]:
            recs.append(RecommendationItem(
                id=f"REC-{uuid.uuid4().hex[:6].upper()}",
                title="Elevated Delay Risk - Re-evaluate Transport Route",
                action_type="RESCHEDULE_CARRIER",
                priority="Critical" if risk_level == "Critical" else "High",
                explanation="AI predictive model forecasts severe schedule slippage. Review transit schedule and dispatch reserve priority logistics unit.",
                target_role="Freight Forwarder",
                action_label="Review Transport Schedule",
                action_payload={"shipment_id": shipment_id, "action": "reschedule_schedule", "risk_level": risk_level}
            ))

        # 3. Transporter inactivity or missing progress update
        if inactivity > 16:
            recs.append(RecommendationItem(
                id=f"REC-{uuid.uuid4().hex[:6].upper()}",
                title="Stakeholder Progress Check-in Stalled",
                action_type="REMIND_STAKEHOLDER",
                priority="Medium",
                explanation=f"Carrier telematics inactive for {inactivity:.0f} hours. Ping driver/transporter to confirm vehicle GPS fix and current corridor waypoint.",
                target_role="Transporter",
                action_label="Send Milestone Reminder",
                action_payload={"shipment_id": shipment_id, "action": "send_reminder", "target_role": "Transporter"}
            ))

        # 4. Approaching delivery deadlines with pending tasks
        if remaining_tasks > 0 and status in ["In Transit", "Out for Delivery"]:
            recs.append(RecommendationItem(
                id=f"REC-{uuid.uuid4().hex[:6].upper()}",
                title="Prioritize Outstanding Delivery Milestones",
                action_type="EXPEDITE_TASK",
                priority="Medium",
                explanation=f"Shipment is currently {status} with {remaining_tasks} uncompleted coordination task(s). Auto-prioritize terminal handoff checklist.",
                target_role="Freight Forwarder",
                action_label="Prioritize Tasks",
                action_payload={"shipment_id": shipment_id, "action": "prioritize_tasks"}
            ))

        # Fallback nominal recommendation if all healthy
        if not recs:
            recs.append(RecommendationItem(
                id=f"REC-{uuid.uuid4().hex[:6].upper()}",
                title="Nominal Schedule Optimization",
                action_type="NOMINAL_MONITORING",
                priority="Low",
                explanation="Operations are performing within standard tolerances. Continue real-time automated tracking.",
                target_role="All",
                action_label="Confirm Schedule Integrity",
                action_payload={"shipment_id": shipment_id, "action": "audit_confirm"}
            ))

        return recs

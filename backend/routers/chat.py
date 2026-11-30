import re
from datetime import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Shipment, ShipmentTask, ShipmentDocument, ShipmentTimelineEvent
from ..schemas import ChatQueryRequest, ChatQueryResponse, ChatActionSuggestion

router = APIRouter(prefix="/api/chat", tags=["chat"])

@router.post("/query", response_model=ChatQueryResponse)
def query_cargo_ai(payload: ChatQueryRequest, db: Session = Depends(get_db)):
    raw_query = payload.message.strip().lower()
    role = payload.user_role
    relevant_ids = []
    actions = []
    suggestions = [
        "Which shipments are at high risk?",
        "Which shipments are likely to be delayed?",
        "Show all pending customs approvals.",
        "Which shipments have missing documents?",
        "What is the predicted ETA of CG-2026-001?",
        "Which tasks are overdue?",
        "What should I prioritize today?"
    ]

    # Check for specific shipment ID pattern (e.g., CG-2026-001 or similar)
    shipment_id_match = re.search(r'cg[-_]?\d{4}[-_]?\d{3}', raw_query, re.IGNORECASE)
    
    # 1. SPECIFIC SHIPMENT QUERY (e.g. "What is the predicted ETA of CG-2026-001?")
    if shipment_id_match or payload.shipment_id:
        target_id = (shipment_id_match.group(0).upper() if shipment_id_match else payload.shipment_id).replace("_", "-")
        target_shipment = db.query(Shipment).filter(Shipment.id.ilike(f"%{target_id}%")).first()
        
        if target_shipment:
            relevant_ids.append(target_shipment.id)
            orig_eta_str = target_shipment.estimated_delivery.strftime("%b %d, %Y %H:%M UTC")
            pred_eta_str = target_shipment.predicted_eta.strftime("%b %d, %Y %H:%M UTC") if target_shipment.predicted_eta else orig_eta_str
            
            diff_text = f"+{target_shipment.predicted_delay_hours:.1f} hrs" if target_shipment.predicted_delay_hours > 0 else "On schedule"
            
            reply = (
                f"**Shipment {target_shipment.id} Intelligence Overview:**\n"
                f"- **Route**: {target_shipment.origin} ➔ {target_shipment.destination} ({target_shipment.transport_mode})\n"
                f"- **Current Status**: `{target_shipment.status}` at *{target_shipment.current_location}*\n"
                f"- **Original Schedule ETA**: {orig_eta_str}\n"
                f"- **AI Predicted Arrival**: {pred_eta_str} ({diff_text})\n"
                f"- **Risk Classification**: `{target_shipment.risk_level}` (Composite Score: {target_shipment.risk_score:.0f}/100)\n"
                f"- **Delay Probability**: {target_shipment.delay_probability:.0f}%\n"
                f"- **Customs Status**: `{target_shipment.customs_status}`\n\n"
            )
            
            if target_shipment.risk_level in ["High", "Critical"]:
                reply += "⚠️ **Action Required**: This shipment exhibits elevated delay risk. Consider re-evaluating route telematics or clearing pending documentation."
                actions.append(ChatActionSuggestion(
                    label=f"Open AI Analysis for {target_shipment.id}",
                    action_type="NAVIGATE_SHIPMENT_AI",
                    target_id=target_shipment.id
                ))
            else:
                reply += "✅ Operations are currently tracking within normal operational thresholds."
                actions.append(ChatActionSuggestion(
                    label=f"View Shipment Details ({target_shipment.id})",
                    action_type="NAVIGATE_SHIPMENT",
                    target_id=target_shipment.id
                ))
            
            return ChatQueryResponse(
                reply=reply,
                relevant_shipment_ids=relevant_ids,
                suggestions=["Which shipments are likely to be delayed?", "Show all pending customs approvals.", "Which tasks are overdue?"],
                actions=actions
            )

    # 2. HIGH RISK SHIPMENTS QUERY
    if "high risk" in raw_query or "critical risk" in raw_query or "highest risk" in raw_query or "risk" in raw_query and "which" in raw_query:
        high_risk_list = db.query(Shipment).filter(Shipment.risk_level.in_(["High", "Critical"])).order_by(Shipment.risk_score.desc()).all()
        if high_risk_list:
            items_text = []
            for s in high_risk_list:
                relevant_ids.append(s.id)
                items_text.append(
                    f"- **[{s.id}]** ({s.origin} ➔ {s.destination}): **{s.risk_level} Risk** ({s.risk_score:.0f}/100) — "
                    f"Delay probability {s.delay_probability:.0f}%, status `{s.status}`"
                )
                actions.append(ChatActionSuggestion(
                    label=f"Inspect {s.id}",
                    action_type="NAVIGATE_SHIPMENT_AI",
                    target_id=s.id
                ))
            reply = (
                f"Found **{len(high_risk_list)} active shipment(s)** categorized as **High or Critical Risk**:\n\n" +
                "\n".join(items_text) +
                "\n\n**Recommendation:** Prioritize regulatory document sign-offs and verify transporter GPS status on these routes."
            )
        else:
            reply = "Great news! Currently, **zero active shipments** are flagged with High or Critical risk. All active shipments are operating in Low or Medium risk parameters."

        return ChatQueryResponse(reply=reply, relevant_shipment_ids=relevant_ids, suggestions=suggestions, actions=actions)

    # 3. LIKELY TO BE DELAYED QUERY
    if "delay" in raw_query or "delayed" in raw_query or "slippage" in raw_query:
        delayed_list = db.query(Shipment).filter(Shipment.delay_probability >= 35.0).order_by(Shipment.delay_probability.desc()).all()
        if delayed_list:
            items_text = []
            for s in delayed_list:
                relevant_ids.append(s.id)
                items_text.append(
                    f"- **[{s.id}]** ({s.transport_mode}): **{s.delay_probability:.0f}% chance of delay**, "
                    f"predicted slippage **+{s.predicted_delay_hours:.1f} hours** (Status: `{s.status}`)"
                )
                actions.append(ChatActionSuggestion(
                    label=f"View Schedule ({s.id})",
                    action_type="NAVIGATE_SHIPMENT",
                    target_id=s.id
                ))
            reply = (
                f"The AI Delay Prediction Model flags **{len(delayed_list)} shipment(s)** with significant probability of arrival delay:\n\n" +
                "\n".join(items_text) +
                "\n\nPreventive logistics intervention is advised before consignee handoff."
            )
        else:
            reply = "All active shipments are forecasted to arrive on or before scheduled delivery dates."

        return ChatQueryResponse(reply=reply, relevant_shipment_ids=relevant_ids, suggestions=suggestions, actions=actions)

    # 4. PENDING CUSTOMS APPROVALS
    if "customs" in raw_query:
        customs_shipments = db.query(Shipment).filter(Shipment.customs_status.in_(["Pending", "In Review", "Held", "Rejected"])).all()
        pending_customs_docs = db.query(ShipmentDocument).filter(
            ShipmentDocument.document_type.in_(["Customs Declaration", "Commercial Invoice", "Bill of Lading"]),
            ShipmentDocument.status.in_(["Pending", "In Review", "Rejected"])
        ).all()

        items = []
        for s in customs_shipments:
            relevant_ids.append(s.id)
            items.append(f"- **{s.id}** ({s.origin} ➔ {s.destination}): Customs `{s.customs_status}` (Active for {s.customs_duration_hours:.0f} hrs)")
            actions.append(ChatActionSuggestion(
                label=f"Customs Docs for {s.id}",
                action_type="NAVIGATE_DOCS",
                target_id=s.id
            ))

        reply = (
            f"**Customs Status Summary:**\n"
            f"- **{len(customs_shipments)} shipment(s)** awaiting customs clearance completion.\n"
            f"- **{len(pending_customs_docs)} regulatory document(s)** pending review or verification.\n\n" +
            ("\n".join(items) if items else "No shipments are currently held up in customs.")
        )
        return ChatQueryResponse(reply=reply, relevant_shipment_ids=relevant_ids, suggestions=suggestions, actions=actions)

    # 5. MISSING OR REJECTED DOCUMENTS
    if "missing" in raw_query or "document" in raw_query or "docs" in raw_query or "rejected" in raw_query:
        problem_docs = db.query(ShipmentDocument).filter(ShipmentDocument.status.in_(["Pending", "In Review", "Rejected"])).all()
        if problem_docs:
            doc_items = []
            for d in problem_docs:
                relevant_ids.append(d.shipment_id)
                doc_items.append(
                    f"- **{d.document_type}** for `{d.shipment_id}` — Status: `{d.status}` "
                    f"({d.validation_status})"
                    + (f" *Reason: {d.rejection_reason}*" if d.rejection_reason else "")
                )
                actions.append(ChatActionSuggestion(
                    label=f"Upload/Fix for {d.shipment_id}",
                    action_type="NAVIGATE_DOCS",
                    target_id=d.shipment_id
                ))
            reply = (
                f"**Document Intelligence Audit:**\n"
                f"Identified **{len(problem_docs)} document(s)** requiring action across shipments:\n\n" +
                "\n".join(doc_items[:6])
            )
        else:
            reply = "All required compliance documents across active shipments have been verified and approved."
        return ChatQueryResponse(reply=reply, relevant_shipment_ids=relevant_ids, suggestions=suggestions, actions=actions)

    # 6. OVERDUE TASKS / PRIORITIZE TODAY
    if "task" in raw_query or "prioritize" in raw_query or "today" in raw_query or "overdue" in raw_query:
        pending_tasks = db.query(ShipmentTask).filter(ShipmentTask.status != "Completed").order_by(ShipmentTask.due_date.asc()).limit(6).all()
        if pending_tasks:
            t_items = []
            for t in pending_tasks:
                relevant_ids.append(t.shipment_id)
                t_items.append(f"- **{t.title}** (`{t.shipment_id}`) — Assigned to: **{t.assigned_role}** | Priority: `{t.priority}`")
                actions.append(ChatActionSuggestion(
                    label=f"View Task ({t.shipment_id})",
                    action_type="NAVIGATE_TASKS",
                    target_id=t.shipment_id
                ))
            reply = (
                f"**Priority Operational Tasks Today:**\n\n" +
                "\n".join(t_items) +
                f"\n\n*Filtering as current active perspective: {role}*"
            )
        else:
            reply = "No urgent or overdue tasks currently in the backlog. Everything is up to date!"
        return ChatQueryResponse(reply=reply, relevant_shipment_ids=relevant_ids, suggestions=suggestions, actions=actions)

    # 7. SUMMARY OF LATEST ACTIVITIES
    if "activity" in raw_query or "activities" in raw_query or "summary" in raw_query or "latest" in raw_query or "recent" in raw_query:
        events = db.query(ShipmentTimelineEvent).order_by(ShipmentTimelineEvent.created_at.desc()).limit(5).all()
        e_items = []
        for e in events:
            relevant_ids.append(e.shipment_id)
            time_str = e.created_at.strftime("%H:%M")
            e_items.append(f"- `[{time_str}]` **{e.shipment_id}**: {e.title} *({e.actor_role})*")
        
        reply = (
            f"**Latest Operational Activities Timeline:**\n\n" +
            "\n".join(e_items) +
            "\n\nReal-time audit records are updated synchronously across all collaborating stakeholders."
        )
        return ChatQueryResponse(reply=reply, relevant_shipment_ids=relevant_ids, suggestions=suggestions, actions=actions)

    # DEFAULT CONTEXTUAL FALLBACK
    shipments_count = db.query(Shipment).count()
    high_count = db.query(Shipment).filter(Shipment.risk_level.in_(["High", "Critical"])).count()
    
    reply = (
        f"Hello! I am **CargoAI**, your logistics intelligence assistant.\n\n"
        f"I am actively monitoring **{shipments_count} shipments** in the CargoConnect database. Currently, **{high_count} shipment(s)** are flagged with elevated operational risk.\n\n"
        f"You can ask me questions about shipment ETAs, delays, customs status, missing documents, or priority tasks."
    )
    return ChatQueryResponse(
        reply=reply,
        relevant_shipment_ids=relevant_ids,
        suggestions=suggestions,
        actions=actions
    )

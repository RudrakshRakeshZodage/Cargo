import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import ShipmentTask, Shipment, ShipmentTimelineEvent
from ..schemas import TaskOut, TaskCreate, TaskUpdate

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

@router.get("/shipment/{shipment_id}", response_model=List[TaskOut])
def get_shipment_tasks(shipment_id: str, db: Session = Depends(get_db)):
    return db.query(ShipmentTask).filter(ShipmentTask.shipment_id == shipment_id).order_by(ShipmentTask.created_at.asc()).all()

@router.post("", response_model=TaskOut)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    shipment = db.query(Shipment).filter(Shipment.id == payload.shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")

    task = ShipmentTask(
        id=str(uuid.uuid4()),
        shipment_id=payload.shipment_id,
        title=payload.title,
        assigned_role=payload.assigned_role,
        status="Pending",
        priority=payload.priority,
        due_date=payload.due_date or datetime.utcnow()
    )
    db.add(task)

    evt = ShipmentTimelineEvent(
        id=str(uuid.uuid4()),
        shipment_id=payload.shipment_id,
        event_type="TASK_CREATED",
        title=f"New Task Assigned: {task.title}",
        description=f"Assigned to {task.assigned_role} with priority '{task.priority}'.",
        actor_role="Operations Coordinator",
        actor_name="Workflow Automation"
    )
    db.add(evt)
    db.commit()
    db.refresh(task)
    return task

@router.patch("/{task_id}", response_model=TaskOut)
def update_task(task_id: str, payload: TaskUpdate, db: Session = Depends(get_db)):
    task = db.query(ShipmentTask).filter(ShipmentTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    old_status = task.status
    if payload.status:
        task.status = payload.status
        if payload.status == "Completed":
            task.completed_at = datetime.utcnow()
    if payload.priority:
        task.priority = payload.priority
    if payload.assigned_role:
        task.assigned_role = payload.assigned_role

    if payload.status and payload.status != old_status:
        evt = ShipmentTimelineEvent(
            id=str(uuid.uuid4()),
            shipment_id=task.shipment_id,
            event_type="TASK_COMPLETED" if task.status == "Completed" else "TASK_UPDATED",
            title=f"Task {task.status}: {task.title}",
            description=f"Status transitioned from {old_status} to {task.status} by {task.assigned_role}.",
            actor_role=task.assigned_role,
            actor_name=f"{task.assigned_role} User"
        )
        db.add(evt)

    db.commit()
    db.refresh(task)
    return task

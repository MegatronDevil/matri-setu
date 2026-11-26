"""Follow-ups router for Matri-Setu."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
from datetime import date, datetime
import uuid
import models
from database import get_db
from auth import get_current_user

router = APIRouter()


class FollowUpCreate(BaseModel):
    patient_id: str
    referral_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    followup_date: date
    followup_type: str = "general"
    notes: Optional[str] = None


class FollowUpUpdate(BaseModel):
    status: Optional[str] = None
    followup_date: Optional[date] = None
    notes: Optional[str] = None
    completion_notes: Optional[str] = None
    completed_date: Optional[date] = None


def fu_to_dict(fu: models.FollowUp, db: Session) -> dict:
    patient = db.query(models.Patient).filter_by(id=fu.patient_id).first()
    assigned = db.query(models.User).filter_by(id=fu.assigned_to_id).first()
    return {
        "id": fu.id, "followup_id": fu.followup_id,
        "patient_id": fu.patient_id,
        "patient_name": patient.full_name if patient else None,
        "referral_id": fu.referral_id,
        "assigned_to_id": fu.assigned_to_id,
        "assigned_to_name": assigned.full_name if assigned else None,
        "followup_date": fu.followup_date.isoformat() if fu.followup_date else None,
        "status": fu.status, "followup_type": fu.followup_type,
        "notes": fu.notes, "completion_notes": fu.completion_notes,
        "completed_date": fu.completed_date.isoformat() if fu.completed_date else None,
        "created_at": fu.created_at.isoformat() if fu.created_at else None,
    }


@router.get("")
async def list_followups(
    status: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.FollowUp)
    if current_user.role == "asha":
        query = query.filter(models.FollowUp.assigned_to_id == current_user.id)
    elif current_user.role == "anm":
        pids = [p.id for p in db.query(models.Patient).filter_by(assigned_anm_id=current_user.id).all()]
        query = query.filter(models.FollowUp.patient_id.in_(pids))
    if status:
        query = query.filter(models.FollowUp.status == status)
    return [fu_to_dict(f, db) for f in query.order_by(models.FollowUp.followup_date.asc()).all()]


@router.post("")
async def create_followup(
    data: FollowUpCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    total = db.query(models.FollowUp).count()
    fu = models.FollowUp(
        id=str(uuid.uuid4()),
        followup_id=f"FU{(total + 1):06d}",
        patient_id=data.patient_id,
        referral_id=data.referral_id,
        assigned_to_id=data.assigned_to_id or current_user.id,
        followup_date=data.followup_date,
        status="pending",
        followup_type=data.followup_type,
        notes=data.notes,
        created_by_id=current_user.id
    )
    db.add(fu)
    db.commit()
    db.refresh(fu)
    return fu_to_dict(fu, db)


@router.put("/{followup_id}")
async def update_followup(
    followup_id: str,
    update: FollowUpUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    fu = db.query(models.FollowUp).filter(
        (models.FollowUp.id == followup_id) | (models.FollowUp.followup_id == followup_id)
    ).first()
    if not fu:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    
    if update.status:
        fu.status = update.status
    if update.followup_date:
        fu.followup_date = update.followup_date
    if update.notes:
        fu.notes = update.notes
    if update.completion_notes:
        fu.completion_notes = update.completion_notes
    if update.completed_date:
        fu.completed_date = update.completed_date
    elif update.status == "completed" and not fu.completed_date:
        fu.completed_date = datetime.utcnow().date()
    
    fu.updated_at = datetime.utcnow()
    db.commit()
    return fu_to_dict(fu, db)

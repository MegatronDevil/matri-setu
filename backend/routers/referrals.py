"""
Referrals router for Matri-Setu.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional
from pydantic import BaseModel
from datetime import datetime
import uuid
import io

import models
from database import get_db
from auth import get_current_user

router = APIRouter()


class ReferralCreate(BaseModel):
    patient_id: str
    assessment_id: Optional[str] = None
    destination_facility_id: str
    referral_reason: str
    clinical_notes: Optional[str] = None
    urgency: str = "routine"


class StatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None


def referral_to_dict(ref: models.Referral, db: Session) -> dict:
    patient = db.query(models.Patient).filter_by(id=ref.patient_id).first()
    dest = db.query(models.Facility).filter_by(id=ref.destination_facility_id).first()
    src = db.query(models.Facility).filter_by(id=ref.referring_facility_id).first()
    creator = db.query(models.User).filter_by(id=ref.created_by_id).first()
    reviewer = db.query(models.User).filter_by(id=ref.reviewed_by_id).first()
    
    # Get assessment flags
    flags = []
    if ref.assessment_id:
        afs = db.query(models.RiskAssessmentFactor).filter_by(
            assessment_id=ref.assessment_id, is_flagged=True
        ).all()
        for af in afs:
            sf = db.query(models.ScreeningFactor).filter_by(id=af.factor_id).first()
            if sf:
                flags.append({"name": sf.name, "severity": sf.severity})
    
    return {
        "id": ref.id,
        "referral_id": ref.referral_id,
        "patient_id": ref.patient_id,
        "patient_name": patient.full_name if patient else None,
        "patient_age": patient.age if patient else None,
        "patient_village": patient.village if patient else None,
        "assessment_id": ref.assessment_id,
        "referring_facility_id": ref.referring_facility_id,
        "referring_facility_name": src.name if src else None,
        "destination_facility_id": ref.destination_facility_id,
        "destination_facility_name": dest.name if dest else None,
        "destination_facility_contact": dest.contact_number if dest else None,
        "created_by_id": ref.created_by_id,
        "created_by_name": creator.full_name if creator else None,
        "referral_reason": ref.referral_reason,
        "clinical_notes": ref.clinical_notes,
        "urgency": ref.urgency,
        "status": ref.status,
        "submitted_at": ref.submitted_at.isoformat() if ref.submitted_at else None,
        "reviewed_by_name": reviewer.full_name if reviewer else None,
        "reviewed_at": ref.reviewed_at.isoformat() if ref.reviewed_at else None,
        "review_notes": ref.review_notes,
        "accepted_at": ref.accepted_at.isoformat() if ref.accepted_at else None,
        "patient_arrived_at": ref.patient_arrived_at.isoformat() if ref.patient_arrived_at else None,
        "completed_at": ref.completed_at.isoformat() if ref.completed_at else None,
        "cancellation_reason": ref.cancellation_reason,
        "qr_code_data": ref.qr_code_data,
        "created_at": ref.created_at.isoformat() if ref.created_at else None,
        "is_demo_record": ref.is_demo_record,
        "flags": flags,
    }


@router.get("")
async def list_referrals(
    status: Optional[str] = None,
    patient_id: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Referral)
    
    # Role-based filtering
    if current_user.role == "facility":
        query = query.filter(models.Referral.destination_facility_id == current_user.facility_id)
    elif current_user.role == "anm":
        query = query.filter(models.Referral.created_by_id == current_user.id)
    elif current_user.role == "asha":
        patient_ids = [p.id for p in db.query(models.Patient).filter_by(assigned_asha_id=current_user.id).all()]
        query = query.filter(models.Referral.patient_id.in_(patient_ids))
    
    if status:
        query = query.filter(models.Referral.status == status)
    if patient_id:
        query = query.filter(models.Referral.patient_id == patient_id)
    
    total = query.count()
    referrals = query.order_by(models.Referral.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "referrals": [referral_to_dict(r, db) for r in referrals]
    }


@router.post("")
async def create_referral(
    data: ReferralCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["anm", "medical_officer", "district_admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Only ANMs and above can create referrals")
    
    patient = db.query(models.Patient).filter_by(id=data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    total = db.query(models.Referral).count()
    referral_id = f"REF{(total + 1):06d}"
    
    ref = models.Referral(
        id=str(uuid.uuid4()),
        referral_id=referral_id,
        patient_id=data.patient_id,
        assessment_id=data.assessment_id,
        referring_facility_id=current_user.facility_id,
        destination_facility_id=data.destination_facility_id,
        created_by_id=current_user.id,
        referral_reason=data.referral_reason,
        clinical_notes=data.clinical_notes,
        urgency=data.urgency,
        status="submitted",
        submitted_at=datetime.utcnow(),
        qr_code_data=referral_id,  # Only opaque ID, no PHI
        is_demo_record=False
    )
    db.add(ref)
    
    # Notify medical officer
    mos = db.query(models.User).filter(
        models.User.role == "medical_officer",
        models.User.facility_id == current_user.facility_id
    ).all()
    for mo in mos:
        notif = models.Notification(
            id=str(uuid.uuid4()),
            recipient_id=mo.id,
            notification_type="referral_submitted",
            title=f"New Referral: {patient.full_name}",
            message=f"Referral {referral_id} submitted for review. Urgency: {data.urgency.upper()}",
            related_patient_id=patient.id,
            related_referral_id=ref.id,
        )
        db.add(notif)
    
    db.commit()
    db.refresh(ref)
    return referral_to_dict(ref, db)


@router.get("/{referral_id}")
async def get_referral(
    referral_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ref = db.query(models.Referral).filter(
        or_(models.Referral.id == referral_id, models.Referral.referral_id == referral_id)
    ).first()
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found")
    return referral_to_dict(ref, db)


@router.put("/{referral_id}/status")
async def update_referral_status(
    referral_id: str,
    update: StatusUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ref = db.query(models.Referral).filter(
        or_(models.Referral.id == referral_id, models.Referral.referral_id == referral_id)
    ).first()
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found")
    
    valid_transitions = {
        "submitted": ["under_review", "rejected", "cancelled"],
        "under_review": ["approved", "rejected", "cancelled"],
        "approved": ["accepted_by_facility", "cancelled"],
        "accepted_by_facility": ["patient_arrived", "cancelled"],
        "patient_arrived": ["completed", "cancelled"],
        "completed": [],
        "rejected": [],
        "cancelled": [],
        "draft": ["submitted", "cancelled"],
    }
    
    allowed = valid_transitions.get(ref.status, [])
    if update.status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot transition from '{ref.status}' to '{update.status}'. Allowed: {allowed}"
        )
    
    # Role-based status update permissions
    if update.status in ["approved", "rejected", "under_review"]:
        if current_user.role not in ["medical_officer", "district_admin", "super_admin"]:
            raise HTTPException(status_code=403, detail="Only medical officers can approve/reject referrals")
    
    if update.status in ["accepted_by_facility", "patient_arrived", "completed"]:
        if current_user.role not in ["facility", "medical_officer", "district_admin", "super_admin"]:
            raise HTTPException(status_code=403, detail="Only facility users can update arrival status")
    
    ref.status = update.status
    ref.updated_at = datetime.utcnow()
    
    if update.status in ["approved", "rejected"]:
        ref.reviewed_by_id = current_user.id
        ref.reviewed_at = datetime.utcnow()
        ref.review_notes = update.notes
    elif update.status == "accepted_by_facility":
        ref.accepted_at = datetime.utcnow()
    elif update.status == "patient_arrived":
        ref.patient_arrived_at = datetime.utcnow()
    elif update.status == "completed":
        ref.completed_at = datetime.utcnow()
    elif update.status == "cancelled":
        ref.cancelled_at = datetime.utcnow()
        ref.cancellation_reason = update.notes
    
    # Create referral review record
    review = models.ReferralReview(
        id=str(uuid.uuid4()),
        referral_id=ref.id,
        reviewed_by_id=current_user.id,
        action=update.status,
        notes=update.notes
    )
    db.add(review)
    
    # Notify relevant parties
    creator = db.query(models.User).filter_by(id=ref.created_by_id).first()
    if creator:
        notif_map = {
            "approved": ("referral_approved", "Referral Approved"),
            "rejected": ("referral_rejected", "Referral Rejected"),
            "accepted_by_facility": ("facility_ack", "Facility Acknowledged Referral"),
            "completed": ("facility_ack", "Referral Completed"),
        }
        if update.status in notif_map:
            notif_type, title = notif_map[update.status]
            notif = models.Notification(
                id=str(uuid.uuid4()),
                recipient_id=creator.id,
                notification_type=notif_type,
                title=f"{title}: {ref.referral_id}",
                message=f"Referral {ref.referral_id} status updated to: {update.status.replace('_', ' ').title()}",
                related_referral_id=ref.id
            )
            db.add(notif)
    
    db.commit()
    return referral_to_dict(ref, db)


@router.get("/{referral_id}/pdf-data")
async def get_referral_pdf_data(
    referral_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Return structured referral data for PDF generation on the frontend."""
    ref = db.query(models.Referral).filter(
        or_(models.Referral.id == referral_id, models.Referral.referral_id == referral_id)
    ).first()
    if not ref:
        raise HTTPException(status_code=404, detail="Referral not found")
    
    return referral_to_dict(ref, db)

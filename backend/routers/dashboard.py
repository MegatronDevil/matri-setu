"""Dashboard router for Matri-Setu - real database values only."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import datetime, timedelta, date
from collections import defaultdict
import models
from database import get_db
from auth import get_current_user

router = APIRouter()


@router.get("/summary")
async def get_dashboard_summary(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Build base queries based on role
    patient_q = db.query(models.Patient).filter(models.Patient.is_active == True)
    referral_q = db.query(models.Referral)
    
    if current_user.role == "asha":
        patient_q = patient_q.filter(models.Patient.assigned_asha_id == current_user.id)
    elif current_user.role == "anm":
        patient_q = patient_q.filter(models.Patient.assigned_anm_id == current_user.id)
    elif current_user.role == "facility":
        referral_q = referral_q.filter(models.Referral.destination_facility_id == current_user.facility_id)
        patient_q = patient_q.filter(models.Patient.facility_id == current_user.facility_id)
    elif current_user.role == "medical_officer" and current_user.district_id:
        patient_q = patient_q.filter(models.Patient.district_id == current_user.district_id)
    
    total_patients = patient_q.count()
    patient_ids = [p.id for p in patient_q.all()]
    
    # ANC stats
    total_anc = db.query(models.ANCVisit).filter(
        models.ANCVisit.patient_id.in_(patient_ids)
    ).count() if patient_ids else 0
    
    # Risk assessments
    assessments_q = db.query(models.RiskAssessment).filter(
        models.RiskAssessment.patient_id.in_(patient_ids)
    ) if patient_ids else db.query(models.RiskAssessment).filter(False)
    
    total_assessments = assessments_q.count()
    risk_flagged = assessments_q.filter(models.RiskAssessment.status == "risk_flagged").count()
    pending_review = assessments_q.filter(models.RiskAssessment.status == "risk_flagged").count()
    
    # Referrals
    if current_user.role in ["anm", "asha"]:
        referral_q = db.query(models.Referral).filter(models.Referral.patient_id.in_(patient_ids)) if patient_ids else db.query(models.Referral).filter(False)
    
    total_referrals = referral_q.count()
    pending_referrals = referral_q.filter(
        models.Referral.status.in_(["submitted", "under_review"])
    ).count()
    approved_referrals = referral_q.filter(
        models.Referral.status == "approved"
    ).count()
    completed_referrals = referral_q.filter(
        models.Referral.status == "completed"
    ).count()
    
    # Follow-ups
    followup_q = db.query(models.FollowUp)
    if current_user.role == "asha":
        followup_q = followup_q.filter(models.FollowUp.assigned_to_id == current_user.id)
    elif patient_ids:
        followup_q = followup_q.filter(models.FollowUp.patient_id.in_(patient_ids))
    
    pending_followups = followup_q.filter(
        models.FollowUp.status == "pending",
        models.FollowUp.followup_date <= date.today()
    ).count()
    
    # Notifications
    unread_notifications = db.query(models.Notification).filter(
        models.Notification.recipient_id == current_user.id,
        models.Notification.is_read == False
    ).count()
    
    # Monthly registrations (last 6 months)
    monthly_data = []
    for i in range(5, -1, -1):
        month_start = date.today().replace(day=1) - timedelta(days=30 * i)
        month_end = (month_start.replace(month=month_start.month % 12 + 1, day=1) if month_start.month < 12 
                     else month_start.replace(year=month_start.year + 1, month=1, day=1))
        
        count = patient_q.filter(
            models.Patient.registration_date >= month_start,
            models.Patient.registration_date < month_end
        ).count()
        monthly_data.append({
            "month": month_start.strftime("%b %Y"),
            "registrations": count
        })
    
    # Recent patients
    recent_patients = patient_q.order_by(models.Patient.created_at.desc()).limit(5).all()
    
    return {
        "role": current_user.role,
        "stats": {
            "total_patients": total_patients,
            "total_anc_visits": total_anc,
            "total_assessments": total_assessments,
            "risk_flagged": risk_flagged,
            "pending_review": pending_review,
            "total_referrals": total_referrals,
            "pending_referrals": pending_referrals,
            "approved_referrals": approved_referrals,
            "completed_referrals": completed_referrals,
            "referral_completion_rate": round(completed_referrals / total_referrals * 100, 1) if total_referrals > 0 else 0,
            "pending_followups": pending_followups,
            "unread_notifications": unread_notifications,
        },
        "monthly_registrations": monthly_data,
        "recent_patients": [
            {
                "id": p.id, "patient_id": p.patient_id,
                "full_name": p.full_name, "village": p.village,
                "registration_date": p.registration_date.isoformat() if p.registration_date else None,
            }
            for p in recent_patients
        ],
    }


@router.get("/referrals")
async def get_referral_analytics(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    referrals = db.query(models.Referral).all()
    
    status_counts = defaultdict(int)
    for r in referrals:
        status_counts[r.status] += 1
    
    # Facility-wise referrals
    facility_data = {}
    for r in referrals:
        if r.destination_facility_id:
            fac = db.query(models.Facility).filter_by(id=r.destination_facility_id).first()
            name = fac.name if fac else "Unknown"
            facility_data[name] = facility_data.get(name, 0) + 1
    
    return {
        "status_distribution": dict(status_counts),
        "facility_distribution": facility_data,
        "urgency_distribution": {
            "routine": db.query(models.Referral).filter_by(urgency="routine").count(),
            "urgent": db.query(models.Referral).filter_by(urgency="urgent").count(),
            "emergency": db.query(models.Referral).filter_by(urgency="emergency").count(),
        }
    }


@router.get("/facilities")
async def get_facility_stats(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    facilities = db.query(models.Facility).filter_by(is_active=True).all()
    result = []
    for f in facilities:
        received = db.query(models.Referral).filter_by(destination_facility_id=f.id).count()
        completed = db.query(models.Referral).filter_by(destination_facility_id=f.id, status="completed").count()
        result.append({
            "id": f.id, "name": f.name, "type": f.facility_type,
            "district": f.district_id,
            "referrals_received": received,
            "referrals_completed": completed,
            "completion_rate": round(completed / received * 100, 1) if received > 0 else 0,
        })
    return result

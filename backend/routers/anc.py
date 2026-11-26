"""
ANC Visits router for Matri-Setu.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional
from pydantic import BaseModel
from datetime import date, datetime
import uuid

import models
from database import get_db
from auth import get_current_user

router = APIRouter()


class ANCVisitCreate(BaseModel):
    patient_id: str
    visit_date: date
    visit_number: Optional[int] = None
    gestational_age_weeks: Optional[int] = None
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    pulse: Optional[int] = None
    temperature: Optional[float] = None
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    haemoglobin: Optional[float] = None
    blood_sugar_fasting: Optional[float] = None
    blood_sugar_postprandial: Optional[float] = None
    urine_albumin: Optional[str] = None
    urine_sugar: Optional[str] = None
    fetal_heart_rate: Optional[int] = None
    fundal_height_cm: Optional[float] = None
    fetal_presentation: Optional[str] = None
    oedema: Optional[str] = None
    symptoms: Optional[str] = None
    medical_conditions: Optional[str] = None
    previous_complications: Optional[str] = None
    examination_findings: Optional[str] = None
    notes: Optional[str] = None
    next_followup_date: Optional[date] = None
    tt_given: bool = False
    ifa_given: bool = False
    calcium_given: bool = False


def anc_to_dict(visit: models.ANCVisit, db: Session) -> dict:
    recorded_by = db.query(models.User).filter_by(id=visit.recorded_by_id).first()
    return {
        "id": visit.id,
        "visit_id": visit.visit_id,
        "patient_id": visit.patient_id,
        "visit_date": visit.visit_date.isoformat() if visit.visit_date else None,
        "visit_number": visit.visit_number,
        "gestational_age_weeks": visit.gestational_age_weeks,
        "bp_systolic": visit.bp_systolic,
        "bp_diastolic": visit.bp_diastolic,
        "pulse": visit.pulse,
        "temperature": visit.temperature,
        "weight_kg": visit.weight_kg,
        "height_cm": visit.height_cm,
        "haemoglobin": visit.haemoglobin,
        "blood_sugar_fasting": visit.blood_sugar_fasting,
        "blood_sugar_postprandial": visit.blood_sugar_postprandial,
        "urine_albumin": visit.urine_albumin,
        "urine_sugar": visit.urine_sugar,
        "fetal_heart_rate": visit.fetal_heart_rate,
        "fundal_height_cm": visit.fundal_height_cm,
        "fetal_presentation": visit.fetal_presentation,
        "oedema": visit.oedema,
        "symptoms": visit.symptoms,
        "medical_conditions": visit.medical_conditions,
        "previous_complications": visit.previous_complications,
        "examination_findings": visit.examination_findings,
        "notes": visit.notes,
        "next_followup_date": visit.next_followup_date.isoformat() if visit.next_followup_date else None,
        "tt_given": visit.tt_given,
        "ifa_given": visit.ifa_given,
        "calcium_given": visit.calcium_given,
        "recorded_by_id": visit.recorded_by_id,
        "recorded_by_name": recorded_by.full_name if recorded_by else None,
        "created_at": visit.created_at.isoformat() if visit.created_at else None,
        "is_demo_record": visit.is_demo_record,
    }


@router.get("")
async def list_anc_visits(
    patient_id: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.ANCVisit)
    if patient_id:
        query = query.filter(models.ANCVisit.patient_id == patient_id)
    elif current_user.role == "anm":
        # Only show visits for assigned patients
        patient_ids = [p.id for p in db.query(models.Patient).filter_by(assigned_anm_id=current_user.id).all()]
        query = query.filter(models.ANCVisit.patient_id.in_(patient_ids))
    
    visits = query.order_by(models.ANCVisit.visit_date.desc()).all()
    return [anc_to_dict(v, db) for v in visits]


@router.post("")
async def create_anc_visit(
    visit_data: ANCVisitCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    patient = db.query(models.Patient).filter_by(id=visit_data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Auto-calculate visit number
    existing_count = db.query(models.ANCVisit).filter_by(patient_id=visit_data.patient_id).count()
    visit_number = visit_data.visit_number or (existing_count + 1)
    
    total_visits = db.query(models.ANCVisit).count()
    visit = models.ANCVisit(
        id=str(uuid.uuid4()),
        visit_id=f"ANC{total_visits + 1:06d}",
        patient_id=visit_data.patient_id,
        visit_date=visit_data.visit_date,
        visit_number=visit_number,
        gestational_age_weeks=visit_data.gestational_age_weeks,
        bp_systolic=visit_data.bp_systolic,
        bp_diastolic=visit_data.bp_diastolic,
        pulse=visit_data.pulse,
        temperature=visit_data.temperature,
        weight_kg=visit_data.weight_kg,
        height_cm=visit_data.height_cm,
        haemoglobin=visit_data.haemoglobin,
        blood_sugar_fasting=visit_data.blood_sugar_fasting,
        blood_sugar_postprandial=visit_data.blood_sugar_postprandial,
        urine_albumin=visit_data.urine_albumin,
        urine_sugar=visit_data.urine_sugar,
        fetal_heart_rate=visit_data.fetal_heart_rate,
        fundal_height_cm=visit_data.fundal_height_cm,
        fetal_presentation=visit_data.fetal_presentation,
        oedema=visit_data.oedema,
        symptoms=visit_data.symptoms,
        medical_conditions=visit_data.medical_conditions,
        previous_complications=visit_data.previous_complications,
        examination_findings=visit_data.examination_findings,
        notes=visit_data.notes,
        next_followup_date=visit_data.next_followup_date,
        tt_given=visit_data.tt_given,
        ifa_given=visit_data.ifa_given,
        calcium_given=visit_data.calcium_given,
        recorded_by_id=current_user.id,
        is_demo_record=False
    )
    db.add(visit)
    db.commit()
    db.refresh(visit)
    return anc_to_dict(visit, db)


@router.get("/{visit_id}")
async def get_anc_visit(
    visit_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    visit = db.query(models.ANCVisit).filter(
        or_(models.ANCVisit.id == visit_id, models.ANCVisit.visit_id == visit_id)
    ).first()
    if not visit:
        raise HTTPException(status_code=404, detail="ANC visit not found")
    return anc_to_dict(visit, db)

"""
Patients router for Matri-Setu.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, List
from pydantic import BaseModel
from datetime import date, datetime
import uuid

import models
from database import get_db
from auth import get_current_user, ANM_AND_ABOVE, ASHA_AND_ABOVE

router = APIRouter()


def generate_patient_id(db: Session) -> str:
    count = db.query(models.Patient).count()
    return f"MS{(count + 1):06d}"


class PatientCreate(BaseModel):
    full_name: str
    age: Optional[int] = None
    date_of_birth: Optional[date] = None
    contact_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_number: Optional[str] = None
    address: Optional[str] = None
    village: Optional[str] = None
    block_id: Optional[str] = None
    district_id: Optional[str] = None
    registration_date: date
    lmp: Optional[date] = None
    edd: Optional[date] = None
    gravida: int = 1
    parity: int = 0
    previous_pregnancy_history: Optional[str] = None
    assigned_asha_id: Optional[str] = None
    assigned_anm_id: Optional[str] = None
    facility_id: Optional[str] = None
    consent_given: bool = False
    consent_date: Optional[date] = None


class PatientUpdate(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    contact_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_number: Optional[str] = None
    address: Optional[str] = None
    village: Optional[str] = None
    block_id: Optional[str] = None
    lmp: Optional[date] = None
    edd: Optional[date] = None
    gravida: Optional[int] = None
    parity: Optional[int] = None
    previous_pregnancy_history: Optional[str] = None
    assigned_asha_id: Optional[str] = None
    assigned_anm_id: Optional[str] = None


def patient_to_dict(patient: models.Patient, db: Session) -> dict:
    anc_count = db.query(models.ANCVisit).filter_by(patient_id=patient.id).count()
    latest_assessment = db.query(models.RiskAssessment).filter_by(
        patient_id=patient.id
    ).order_by(models.RiskAssessment.assessment_date.desc()).first()
    
    block = db.query(models.Block).filter_by(id=patient.block_id).first()
    district = db.query(models.District).filter_by(id=patient.district_id).first()
    asha = db.query(models.User).filter_by(id=patient.assigned_asha_id).first()
    anm = db.query(models.User).filter_by(id=patient.assigned_anm_id).first()
    facility = db.query(models.Facility).filter_by(id=patient.facility_id).first()
    
    # Calculate gestational age
    gestational_age = None
    if patient.lmp:
        days = (date.today() - patient.lmp).days
        gestational_age = f"{days // 7}w {days % 7}d"
    
    return {
        "id": patient.id,
        "patient_id": patient.patient_id,
        "full_name": patient.full_name,
        "age": patient.age,
        "date_of_birth": patient.date_of_birth.isoformat() if patient.date_of_birth else None,
        "contact_number": patient.contact_number,
        "emergency_contact_name": patient.emergency_contact_name,
        "emergency_contact_number": patient.emergency_contact_number,
        "address": patient.address,
        "village": patient.village,
        "block_id": patient.block_id,
        "block_name": block.name if block else None,
        "district_id": patient.district_id,
        "district_name": district.name if district else None,
        "registration_date": patient.registration_date.isoformat() if patient.registration_date else None,
        "lmp": patient.lmp.isoformat() if patient.lmp else None,
        "edd": patient.edd.isoformat() if patient.edd else None,
        "gestational_age": gestational_age,
        "gravida": patient.gravida,
        "parity": patient.parity,
        "previous_pregnancy_history": patient.previous_pregnancy_history,
        "assigned_asha_id": patient.assigned_asha_id,
        "assigned_asha_name": asha.full_name if asha else None,
        "assigned_anm_id": patient.assigned_anm_id,
        "assigned_anm_name": anm.full_name if anm else None,
        "facility_id": patient.facility_id,
        "facility_name": facility.name if facility else None,
        "consent_given": patient.consent_given,
        "consent_date": patient.consent_date.isoformat() if patient.consent_date else None,
        "is_active": patient.is_active,
        "is_demo_record": patient.is_demo_record,
        "created_at": patient.created_at.isoformat() if patient.created_at else None,
        "anc_visits_count": anc_count,
        "risk_status": latest_assessment.status if latest_assessment else "not_assessed",
    }


@router.get("")
async def list_patients(
    search: Optional[str] = None,
    district_id: Optional[str] = None,
    block_id: Optional[str] = None,
    risk_status: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Patient).filter(models.Patient.is_active == True)
    
    # Role-based filtering
    if current_user.role == "asha":
        query = query.filter(models.Patient.assigned_asha_id == current_user.id)
    elif current_user.role == "anm":
        query = query.filter(models.Patient.assigned_anm_id == current_user.id)
    elif current_user.role == "facility":
        query = query.filter(models.Patient.facility_id == current_user.facility_id)
    elif current_user.role in ["medical_officer"]:
        if current_user.district_id:
            query = query.filter(models.Patient.district_id == current_user.district_id)
    
    if search:
        query = query.filter(
            or_(
                models.Patient.full_name.ilike(f"%{search}%"),
                models.Patient.patient_id.ilike(f"%{search}%"),
                models.Patient.contact_number.ilike(f"%{search}%"),
            )
        )
    if district_id:
        query = query.filter(models.Patient.district_id == district_id)
    if block_id:
        query = query.filter(models.Patient.block_id == block_id)
    
    total = query.count()
    patients = query.order_by(models.Patient.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    
    return {
        "total": total,
        "page": page,
        "limit": limit,
        "patients": [patient_to_dict(p, db) for p in patients]
    }


@router.post("")
async def create_patient(
    patient_data: PatientCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == "asha" and patient_data.assigned_asha_id != current_user.id:
        patient_data.assigned_asha_id = current_user.id
    
    # Check for potential duplicates
    if patient_data.contact_number:
        existing = db.query(models.Patient).filter(
            models.Patient.contact_number == patient_data.contact_number,
            models.Patient.is_active == True
        ).first()
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"A patient with this contact number already exists: {existing.patient_id} - {existing.full_name}"
            )
    
    patient = models.Patient(
        id=str(uuid.uuid4()),
        patient_id=generate_patient_id(db),
        full_name=patient_data.full_name,
        age=patient_data.age,
        date_of_birth=patient_data.date_of_birth,
        contact_number=patient_data.contact_number,
        emergency_contact_name=patient_data.emergency_contact_name,
        emergency_contact_number=patient_data.emergency_contact_number,
        address=patient_data.address,
        village=patient_data.village,
        block_id=patient_data.block_id,
        district_id=patient_data.district_id,
        registration_date=patient_data.registration_date,
        lmp=patient_data.lmp,
        edd=patient_data.edd,
        gravida=patient_data.gravida,
        parity=patient_data.parity,
        previous_pregnancy_history=patient_data.previous_pregnancy_history,
        assigned_asha_id=patient_data.assigned_asha_id,
        assigned_anm_id=patient_data.assigned_anm_id or current_user.id,
        facility_id=patient_data.facility_id or current_user.facility_id,
        consent_given=patient_data.consent_given,
        consent_date=patient_data.consent_date,
        is_demo_record=False,
        created_by_id=current_user.id
    )
    db.add(patient)
    
    # Create notification for ANM/supervisor
    notif = models.Notification(
        id=str(uuid.uuid4()),
        recipient_id=current_user.id,
        notification_type="new_patient",
        title=f"New Patient Registered: {patient.full_name}",
        message=f"Patient {patient.patient_id} - {patient.full_name} has been registered."
    )
    db.add(notif)
    
    db.commit()
    db.refresh(patient)
    return patient_to_dict(patient, db)


@router.get("/{patient_id}")
async def get_patient(
    patient_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Accept both DB UUID and patient_id string
    patient = db.query(models.Patient).filter(
        or_(models.Patient.id == patient_id, models.Patient.patient_id == patient_id)
    ).first()
    
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    return patient_to_dict(patient, db)


@router.put("/{patient_id}")
async def update_patient(
    patient_id: str,
    update_data: PatientUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    patient = db.query(models.Patient).filter(
        or_(models.Patient.id == patient_id, models.Patient.patient_id == patient_id)
    ).first()
    
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Role check
    if current_user.role == "asha" and patient.assigned_asha_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your assigned patients")
    
    update_dict = update_data.model_dump(exclude_none=True)
    for key, value in update_dict.items():
        setattr(patient, key, value)
    patient.updated_at = datetime.utcnow()
    
    # Audit log
    log = models.AuditLog(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        action="update_patient",
        table_name="patients",
        record_id=patient.id
    )
    db.add(log)
    db.commit()
    db.refresh(patient)
    return patient_to_dict(patient, db)

"""Transport, Follow-up, Dashboard, Facilities, Notifications, Users, Sync routers."""

# transport.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
from datetime import datetime
import uuid
import models
from database import get_db
from auth import get_current_user

router = APIRouter()


class TransportCreate(BaseModel):
    referral_id: Optional[str] = None
    patient_id: str
    service_type: str = "108"
    pickup_location: str
    destination: str
    contact_name: Optional[str] = None
    contact_number: Optional[str] = None
    remarks: Optional[str] = None


class TransportStatusUpdate(BaseModel):
    status: str
    vehicle_number: Optional[str] = None
    driver_name: Optional[str] = None
    driver_contact: Optional[str] = None
    remarks: Optional[str] = None


def transport_to_dict(t: models.TransportRequest) -> dict:
    return {
        "id": t.id, "request_id": t.request_id,
        "referral_id": t.referral_id, "patient_id": t.patient_id,
        "service_type": t.service_type, "status": t.status,
        "pickup_location": t.pickup_location, "destination": t.destination,
        "contact_name": t.contact_name, "contact_number": t.contact_number,
        "vehicle_number": t.vehicle_number, "driver_name": t.driver_name,
        "driver_contact": t.driver_contact, "remarks": t.remarks,
        "requested_at": t.requested_at.isoformat() if t.requested_at else None,
        "confirmed_at": t.confirmed_at.isoformat() if t.confirmed_at else None,
        "simulation_note": t.simulation_note,
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }


@router.get("")
async def list_transport(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.TransportRequest)
    if current_user.role == "anm":
        query = query.filter(models.TransportRequest.requested_by_id == current_user.id)
    return [transport_to_dict(t) for t in query.order_by(models.TransportRequest.created_at.desc()).all()]


@router.post("")
async def create_transport(
    data: TransportCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    total = db.query(models.TransportRequest).count()
    t = models.TransportRequest(
        id=str(uuid.uuid4()),
        request_id=f"TRN{(total + 1):06d}",
        referral_id=data.referral_id,
        patient_id=data.patient_id,
        requested_by_id=current_user.id,
        service_type=data.service_type,
        status="request_submitted",
        pickup_location=data.pickup_location,
        destination=data.destination,
        contact_name=data.contact_name,
        contact_number=data.contact_number,
        remarks=data.remarks,
        requested_at=datetime.utcnow()
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return transport_to_dict(t)


@router.put("/{transport_id}/status")
async def update_transport_status(
    transport_id: str,
    update: TransportStatusUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    t = db.query(models.TransportRequest).filter(
        (models.TransportRequest.id == transport_id) | (models.TransportRequest.request_id == transport_id)
    ).first()
    if not t:
        raise HTTPException(status_code=404, detail="Transport request not found")
    
    t.status = update.status
    t.updated_at = datetime.utcnow()
    if update.vehicle_number:
        t.vehicle_number = update.vehicle_number
    if update.driver_name:
        t.driver_name = update.driver_name
    if update.driver_contact:
        t.driver_contact = update.driver_contact
    if update.remarks:
        t.remarks = update.remarks
    if update.status == "confirmed":
        t.confirmed_at = datetime.utcnow()
    elif update.status == "patient_picked_up":
        t.picked_up_at = datetime.utcnow()
    elif update.status == "reached_facility":
        t.reached_facility_at = datetime.utcnow()
    
    db.commit()
    return transport_to_dict(t)

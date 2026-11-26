"""Facilities, Notifications, Users, Sync routers for Matri-Setu."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
import models
from database import get_db
from auth import get_current_user

router = APIRouter()


@router.get("")
async def list_facilities(
    district_id: Optional[str] = None,
    is_referral_center: Optional[bool] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Facility).filter_by(is_active=True)
    if district_id:
        query = query.filter_by(district_id=district_id)
    if is_referral_center is not None:
        query = query.filter_by(is_referral_center=is_referral_center)
    
    facilities = query.all()
    return [
        {
            "id": f.id, "name": f.name, "facility_type": f.facility_type,
            "district_id": f.district_id, "block_id": f.block_id,
            "address": f.address, "contact_number": f.contact_number,
            "bed_capacity": f.bed_capacity, "is_referral_center": f.is_referral_center,
        }
        for f in facilities
    ]


@router.get("/districts")
async def list_districts(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    districts = db.query(models.District).all()
    return [{"id": d.id, "name": d.name, "state": d.state} for d in districts]


@router.get("/blocks")
async def list_blocks(
    district_id: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(models.Block)
    if district_id:
        query = query.filter_by(district_id=district_id)
    blocks = query.all()
    return [{"id": b.id, "name": b.name, "district_id": b.district_id} for b in blocks]

"""Users management router for Matri-Setu."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from pydantic import BaseModel
import models
from database import get_db
from auth import get_current_user, get_password_hash
import uuid

router = APIRouter()


class UserCreate(BaseModel):
    username: str
    full_name: str
    email: Optional[str] = None
    password: str
    role: str
    phone: Optional[str] = None
    employee_id: Optional[str] = None
    district_id: Optional[str] = None
    block_id: Optional[str] = None
    facility_id: Optional[str] = None


@router.get("")
async def list_users(
    role: Optional[str] = None,
    district_id: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["district_admin", "super_admin", "medical_officer"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    query = db.query(models.User)
    if role:
        query = query.filter_by(role=role)
    if district_id:
        query = query.filter_by(district_id=district_id)
    elif current_user.role == "medical_officer":
        query = query.filter_by(district_id=current_user.district_id)
    
    users = query.all()
    return [
        {
            "id": u.id, "username": u.username, "full_name": u.full_name,
            "role": u.role, "email": u.email, "phone": u.phone,
            "employee_id": u.employee_id, "district_id": u.district_id,
            "block_id": u.block_id, "facility_id": u.facility_id,
            "is_active": u.is_active, "is_demo_account": u.is_demo_account,
        }
        for u in users
    ]


@router.post("")
async def create_user(
    data: UserCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["district_admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Only admins can create users")
    
    existing = db.query(models.User).filter_by(username=data.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user = models.User(
        id=str(uuid.uuid4()),
        username=data.username,
        full_name=data.full_name,
        email=data.email,
        hashed_password=get_password_hash(data.password),
        role=data.role,
        phone=data.phone,
        employee_id=data.employee_id,
        district_id=data.district_id,
        block_id=data.block_id,
        facility_id=data.facility_id,
        is_active=True,
        is_demo_account=False
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "username": user.username, "message": "User created successfully"}

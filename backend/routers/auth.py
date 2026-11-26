"""
Authentication router for Matri-Setu.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import Optional

import models
from database import get_db
from auth import verify_password, create_access_token, get_current_user, get_password_hash

router = APIRouter()


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: dict


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


@router.post("/login", response_model=LoginResponse)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(
        models.User.username == form_data.username,
        models.User.is_active == True
    ).first()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Update last login
    user.last_login = datetime.utcnow()
    db.commit()
    
    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    
    district = db.query(models.District).filter_by(id=user.district_id).first()
    facility = db.query(models.Facility).filter_by(id=user.facility_id).first()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "full_name": user.full_name,
            "role": user.role,
            "email": user.email,
            "district_id": user.district_id,
            "district_name": district.name if district else None,
            "facility_id": user.facility_id,
            "facility_name": facility.name if facility else None,
            "is_demo_account": user.is_demo_account,
        }
    }


@router.get("/me")
async def get_me(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    district = db.query(models.District).filter_by(id=current_user.district_id).first()
    facility = db.query(models.Facility).filter_by(id=current_user.facility_id).first()
    block = db.query(models.Block).filter_by(id=current_user.block_id).first()
    
    return {
        "id": current_user.id,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "email": current_user.email,
        "phone": current_user.phone,
        "employee_id": current_user.employee_id,
        "district_id": current_user.district_id,
        "district_name": district.name if district else None,
        "block_id": current_user.block_id,
        "block_name": block.name if block else None,
        "facility_id": current_user.facility_id,
        "facility_name": facility.name if facility else None,
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
        "is_demo_account": current_user.is_demo_account,
    }


@router.post("/logout")
async def logout(current_user: models.User = Depends(get_current_user)):
    # JWT is stateless; client should discard the token
    return {"message": "Logged out successfully"}


@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(request.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    current_user.hashed_password = get_password_hash(request.new_password)
    current_user.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "Password changed successfully"}

"""Notifications router for Matri-Setu."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import models
from database import get_db
from auth import get_current_user

router = APIRouter()


@router.get("")
async def list_notifications(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notifs = db.query(models.Notification).filter_by(
        recipient_id=current_user.id
    ).order_by(models.Notification.created_at.desc()).limit(50).all()
    
    return [
        {
            "id": n.id, "notification_type": n.notification_type,
            "title": n.title, "message": n.message,
            "is_read": n.is_read,
            "related_patient_id": n.related_patient_id,
            "related_referral_id": n.related_referral_id,
            "created_at": n.created_at.isoformat() if n.created_at else None,
        }
        for n in notifs
    ]


@router.put("/{notification_id}/read")
async def mark_read(
    notification_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    n = db.query(models.Notification).filter_by(
        id=notification_id, recipient_id=current_user.id
    ).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    db.commit()
    return {"message": "Marked as read"}


@router.put("/read-all")
async def mark_all_read(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.query(models.Notification).filter_by(
        recipient_id=current_user.id, is_read=False
    ).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read"}

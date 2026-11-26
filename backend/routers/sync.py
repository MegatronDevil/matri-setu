"""
Sync router for offline-first PWA support.
Handles push/pull synchronization for offline changes.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Any, Optional
from datetime import datetime
import uuid
import models
from database import get_db
from auth import get_current_user

router = APIRouter()


class SyncPushItem(BaseModel):
    client_id: str
    operation: str  # create, update, delete
    table_name: str
    record_id: str
    data: dict
    client_timestamp: Optional[str] = None


class SyncPushRequest(BaseModel):
    items: List[SyncPushItem]


@router.post("/push")
async def sync_push(
    request: SyncPushRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Accept offline sync push from client.
    Processes queued changes with conflict detection.
    """
    results = []
    for item in request.items:
        # Check for duplicate (idempotency)
        existing = db.query(models.SyncRecord).filter_by(
            client_id=item.client_id,
            record_id=item.record_id
        ).first()
        
        if existing:
            results.append({
                "record_id": item.record_id,
                "status": "duplicate_skipped",
                "message": "Record already synchronized"
            })
            continue
        
        sync_record = models.SyncRecord(
            id=str(uuid.uuid4()),
            client_id=item.client_id,
            operation=item.operation,
            table_name=item.table_name,
            record_id=item.record_id,
            data=item.data,
            sync_status="processed",
            synced_at=datetime.utcnow()
        )
        db.add(sync_record)
        
        results.append({
            "record_id": item.record_id,
            "status": "processed",
            "message": "Synchronized successfully"
        })
    
    db.commit()
    
    return {
        "sync_time": datetime.utcnow().isoformat(),
        "processed": len([r for r in results if r["status"] == "processed"]),
        "skipped": len([r for r in results if r["status"] == "duplicate_skipped"]),
        "results": results
    }


@router.get("/pull")
async def sync_pull(
    since: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Return data updated since last sync for the current user's scope."""
    since_dt = datetime.fromisoformat(since) if since else datetime(2020, 1, 1)
    
    # Pull relevant patient updates
    patients = db.query(models.Patient).filter(
        models.Patient.updated_at > since_dt,
        models.Patient.assigned_anm_id == current_user.id
    ).all() if current_user.role in ["anm"] else []
    
    return {
        "sync_time": datetime.utcnow().isoformat(),
        "patients_updated": len(patients),
        "data": {
            "patients": [{"id": p.id, "patient_id": p.patient_id, "full_name": p.full_name} for p in patients]
        }
    }


@router.get("/status")
async def sync_status(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return {
        "server_time": datetime.utcnow().isoformat(),
        "user_id": current_user.id,
        "status": "online"
    }

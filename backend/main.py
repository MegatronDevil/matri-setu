"""
Matri-Setu Backend API
A maternal healthcare coordination platform for Uttarakhand, India.
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from contextlib import asynccontextmanager

from database import engine, Base
from routers import auth, patients, anc, screening, referrals, transport, followups, dashboard, facilities, notifications, users, sync
from seed_data import seed_database

# Pre-initialize tables and seed data for serverless cold-starts
try:
    Base.metadata.create_all(bind=engine)
    seed_database()
except Exception as _init_err:
    print(f"Cold-start DB initialization notice: {_init_err}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables and seed data on startup
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield


app = FastAPI(
    title="Matri-Setu API",
    description="""
    ## Matri-Setu: Maternal Healthcare Coordination Platform
    
    A digital maternal healthcare coordination platform for early identification and 
    coordinated referral of high-risk pregnancies in remote Uttarakhand, India.
    
    ### Important Disclaimer
    This platform is a clinical decision-SUPPORT tool only. It does NOT:
    - Independently diagnose patients
    - Prescribe medicines
    - Replace doctors or medical professionals
    - Make autonomous clinical decisions
    
    All screening results require appropriate healthcare-worker or medical-officer review.
    HRP screening rules are demonstration-only and must be verified by qualified medical professionals.
    """,
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(patients.router, prefix="/api/patients", tags=["Patients"])
app.include_router(anc.router, prefix="/api/anc", tags=["ANC Visits"])
app.include_router(screening.router, prefix="/api/screening", tags=["HRP Screening"])
app.include_router(referrals.router, prefix="/api/referrals", tags=["Referrals"])
app.include_router(transport.router, prefix="/api/transport", tags=["Transport"])
app.include_router(followups.router, prefix="/api/followups", tags=["Follow-ups"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(facilities.router, prefix="/api/facilities", tags=["Facilities"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["Notifications"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(sync.router, prefix="/api/sync", tags=["Synchronization"])


@app.get("/")
@app.get("/api")
async def root():
    return {
        "message": "Matri-Setu API",
        "version": "1.0.0",
        "status": "operational",
        "disclaimer": "Clinical decision-support tool only. All screening results require medical review."
    }


@app.get("/health")
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "matri-setu-api"}

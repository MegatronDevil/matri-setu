"""
Database models for Matri-Setu
Complete relational schema for maternal healthcare coordination platform.
"""

import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, Text, DateTime, Date,
    ForeignKey, Enum, JSON
)
from sqlalchemy.orm import relationship
from database import Base
import enum


def generate_uuid():
    return str(uuid.uuid4())


# ─── Enums ────────────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    ASHA = "asha"
    ANM = "anm"
    MEDICAL_OFFICER = "medical_officer"
    FACILITY = "facility"
    DISTRICT_ADMIN = "district_admin"
    SUPER_ADMIN = "super_admin"


class ReferralStatus(str, enum.Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    UNDER_REVIEW = "under_review"
    APPROVED = "approved"
    REJECTED = "rejected"
    ACCEPTED_BY_FACILITY = "accepted_by_facility"
    PATIENT_ARRIVED = "patient_arrived"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class TransportStatus(str, enum.Enum):
    NOT_REQUESTED = "not_requested"
    REQUEST_SUBMITTED = "request_submitted"
    AWAITING_CONFIRMATION = "awaiting_confirmation"
    CONFIRMED = "confirmed"
    VEHICLE_ASSIGNED = "vehicle_assigned"
    PATIENT_PICKED_UP = "patient_picked_up"
    REACHED_FACILITY = "reached_facility"
    CANCELLED = "cancelled"


class FollowUpStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"
    CANCELLED = "cancelled"


class ScreeningStatus(str, enum.Enum):
    PENDING = "pending"
    NO_RISK_IDENTIFIED = "no_risk_identified"
    RISK_FLAGGED = "risk_flagged"
    INCOMPLETE = "incomplete"
    REVIEWED = "reviewed"


class NotificationType(str, enum.Enum):
    NEW_PATIENT = "new_patient"
    ANC_DUE = "anc_due"
    MISSING_ANC_INFO = "missing_anc_info"
    HRP_FLAG = "hrp_flag"
    REFERRAL_SUBMITTED = "referral_submitted"
    REFERRAL_APPROVED = "referral_approved"
    REFERRAL_REJECTED = "referral_rejected"
    TRANSPORT_UPDATE = "transport_update"
    FACILITY_ACK = "facility_ack"
    FOLLOWUP_OVERDUE = "followup_overdue"


class SyncOperation(str, enum.Enum):
    CREATE = "create"
    UPDATE = "update"
    DELETE = "delete"


# ─── Models ───────────────────────────────────────────────────────────────────

class District(Base):
    __tablename__ = "districts"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    state = Column(String(100), default="Uttarakhand")
    created_at = Column(DateTime, default=datetime.utcnow)

    blocks = relationship("Block", back_populates="district")
    facilities = relationship("Facility", back_populates="district")
    users = relationship("User", back_populates="district")


class Block(Base):
    __tablename__ = "blocks"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    district_id = Column(String, ForeignKey("districts.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    district = relationship("District", back_populates="blocks")
    facilities = relationship("Facility", back_populates="block")
    users = relationship("User", back_populates="block")


class Facility(Base):
    __tablename__ = "facilities"
    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String(200), nullable=False)
    facility_type = Column(String(100))  # PHC, CHC, District Hospital, etc.
    district_id = Column(String, ForeignKey("districts.id"))
    block_id = Column(String, ForeignKey("blocks.id"))
    address = Column(Text)
    contact_number = Column(String(20))
    bed_capacity = Column(Integer)
    is_referral_center = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    district = relationship("District", back_populates="facilities")
    block = relationship("Block", back_populates="facilities")
    users = relationship("User", back_populates="facility")
    referrals_received = relationship("Referral", foreign_keys="Referral.destination_facility_id", back_populates="destination_facility")
    referrals_sent = relationship("Referral", foreign_keys="Referral.referring_facility_id", back_populates="referring_facility")


class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=generate_uuid)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(200), unique=True)
    full_name = Column(String(200), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)
    employee_id = Column(String(50))
    phone = Column(String(20))
    district_id = Column(String, ForeignKey("districts.id"))
    block_id = Column(String, ForeignKey("blocks.id"))
    facility_id = Column(String, ForeignKey("facilities.id"))
    is_active = Column(Boolean, default=True)
    is_demo_account = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = Column(DateTime)

    district = relationship("District", back_populates="users")
    block = relationship("Block", back_populates="users")
    facility = relationship("Facility", back_populates="users")
    patients_as_asha = relationship("Patient", foreign_keys="Patient.assigned_asha_id", back_populates="assigned_asha")
    patients_as_anm = relationship("Patient", foreign_keys="Patient.assigned_anm_id", back_populates="assigned_anm")
    anc_visits_recorded = relationship("ANCVisit", back_populates="recorded_by")
    referrals_created = relationship("Referral", foreign_keys="Referral.created_by_id", back_populates="created_by")
    notifications = relationship("Notification", back_populates="recipient")
    audit_logs = relationship("AuditLog", back_populates="user")


class Patient(Base):
    __tablename__ = "patients"
    id = Column(String, primary_key=True, default=generate_uuid)
    patient_id = Column(String(20), unique=True, nullable=False, index=True)
    full_name = Column(String(200), nullable=False)
    date_of_birth = Column(Date)
    age = Column(Integer)
    contact_number = Column(String(20))
    emergency_contact_name = Column(String(100))
    emergency_contact_number = Column(String(20))
    address = Column(Text)
    village = Column(String(100))
    block_id = Column(String, ForeignKey("blocks.id"))
    district_id = Column(String, ForeignKey("districts.id"))
    registration_date = Column(Date, nullable=False)
    lmp = Column(Date)  # Last Menstrual Period
    edd = Column(Date)  # Expected Date of Delivery
    gravida = Column(Integer, default=1)  # Total pregnancies
    parity = Column(Integer, default=0)  # Previous deliveries
    previous_pregnancy_history = Column(Text)
    assigned_asha_id = Column(String, ForeignKey("users.id"))
    assigned_anm_id = Column(String, ForeignKey("users.id"))
    facility_id = Column(String, ForeignKey("facilities.id"))
    consent_given = Column(Boolean, default=False)
    consent_date = Column(Date)
    is_active = Column(Boolean, default=True)
    is_demo_record = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by_id = Column(String, ForeignKey("users.id"))

    block = relationship("Block")
    district = relationship("District")
    assigned_asha = relationship("User", foreign_keys=[assigned_asha_id], back_populates="patients_as_asha")
    assigned_anm = relationship("User", foreign_keys=[assigned_anm_id], back_populates="patients_as_anm")
    facility = relationship("Facility")
    anc_visits = relationship("ANCVisit", back_populates="patient", order_by="ANCVisit.visit_date.desc()")
    screenings = relationship("RiskAssessment", back_populates="patient")
    referrals = relationship("Referral", back_populates="patient")
    followups = relationship("FollowUp", back_populates="patient")


class ANCVisit(Base):
    __tablename__ = "anc_visits"
    id = Column(String, primary_key=True, default=generate_uuid)
    visit_id = Column(String(20), unique=True, nullable=False)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    visit_date = Column(Date, nullable=False)
    visit_number = Column(Integer)  # ANC1, ANC2, ANC3, ANC4
    gestational_age_weeks = Column(Integer)
    # Vitals
    bp_systolic = Column(Integer)
    bp_diastolic = Column(Integer)
    pulse = Column(Integer)
    temperature = Column(Float)
    weight_kg = Column(Float)
    height_cm = Column(Float)
    # Lab values
    haemoglobin = Column(Float)
    blood_sugar_fasting = Column(Float)
    blood_sugar_postprandial = Column(Float)
    urine_albumin = Column(String(50))
    urine_sugar = Column(String(50))
    # Clinical
    fetal_heart_rate = Column(Integer)
    fundal_height_cm = Column(Float)
    fetal_presentation = Column(String(50))
    oedema = Column(String(50))
    symptoms = Column(Text)
    medical_conditions = Column(Text)
    previous_complications = Column(Text)
    examination_findings = Column(Text)
    notes = Column(Text)
    next_followup_date = Column(Date)
    tt_given = Column(Boolean, default=False)
    ifa_given = Column(Boolean, default=False)
    calcium_given = Column(Boolean, default=False)
    recorded_by_id = Column(String, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_demo_record = Column(Boolean, default=False)

    patient = relationship("Patient", back_populates="anc_visits")
    recorded_by = relationship("User", back_populates="anc_visits_recorded")
    screenings = relationship("RiskAssessment", back_populates="anc_visit")


class ScreeningFactor(Base):
    """Catalogue of screening factors - configurable by admins"""
    __tablename__ = "screening_factors"
    id = Column(String, primary_key=True, default=generate_uuid)
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    category = Column(String(100))  # Obstetric, Medical, Social, etc.
    severity = Column(String(20))  # low, medium, high, critical
    guidance_note = Column(Text)
    is_active = Column(Boolean, default=True)
    is_demo_rule = Column(Boolean, default=True)  # Always true until verified
    disclaimer = Column(Text, default="DEMONSTRATION ONLY - Requires verification by qualified medical professionals and alignment with current government guidelines.")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    assessment_factors = relationship("RiskAssessmentFactor", back_populates="screening_factor")


class ScreeningRule(Base):
    """Rules that trigger screening factors"""
    __tablename__ = "screening_rules"
    id = Column(String, primary_key=True, default=generate_uuid)
    factor_id = Column(String, ForeignKey("screening_factors.id"), nullable=False)
    rule_field = Column(String(100))  # Field to check (e.g., haemoglobin, bp_systolic)
    rule_operator = Column(String(20))  # lt, gt, lte, gte, eq, ne, in, contains
    rule_value = Column(String(100))  # Threshold value
    rule_description = Column(Text)
    is_active = Column(Boolean, default=True)
    version = Column(String(20), default="demo-1.0")
    created_at = Column(DateTime, default=datetime.utcnow)

    factor = relationship("ScreeningFactor")


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"
    id = Column(String, primary_key=True, default=generate_uuid)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    anc_visit_id = Column(String, ForeignKey("anc_visits.id"))
    assessment_date = Column(DateTime, default=datetime.utcnow)
    status = Column(String(50), default=ScreeningStatus.PENDING)
    rules_version = Column(String(20), default="demo-1.0")
    total_factors_checked = Column(Integer, default=0)
    flags_count = Column(Integer, default=0)
    missing_data_fields = Column(JSON)
    assessed_by_id = Column(String, ForeignKey("users.id"))
    reviewed_by_id = Column(String, ForeignKey("users.id"))
    review_date = Column(DateTime)
    review_notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_demo_record = Column(Boolean, default=False)

    patient = relationship("Patient", back_populates="screenings")
    anc_visit = relationship("ANCVisit", back_populates="screenings")
    factors = relationship("RiskAssessmentFactor", back_populates="assessment")
    referrals = relationship("Referral", back_populates="assessment")


class RiskAssessmentFactor(Base):
    __tablename__ = "risk_assessment_factors"
    id = Column(String, primary_key=True, default=generate_uuid)
    assessment_id = Column(String, ForeignKey("risk_assessments.id"), nullable=False)
    factor_id = Column(String, ForeignKey("screening_factors.id"), nullable=False)
    is_flagged = Column(Boolean, default=False)
    observed_value = Column(String(100))
    flag_reason = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    assessment = relationship("RiskAssessment", back_populates="factors")
    screening_factor = relationship("ScreeningFactor", back_populates="assessment_factors")


class Referral(Base):
    __tablename__ = "referrals"
    id = Column(String, primary_key=True, default=generate_uuid)
    referral_id = Column(String(20), unique=True, nullable=False, index=True)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    assessment_id = Column(String, ForeignKey("risk_assessments.id"))
    referring_facility_id = Column(String, ForeignKey("facilities.id"))
    destination_facility_id = Column(String, ForeignKey("facilities.id"))
    created_by_id = Column(String, ForeignKey("users.id"))
    referral_reason = Column(Text, nullable=False)
    clinical_notes = Column(Text)
    urgency = Column(String(20), default="routine")  # routine, urgent, emergency
    status = Column(String(50), default=ReferralStatus.DRAFT)
    submitted_at = Column(DateTime)
    reviewed_by_id = Column(String, ForeignKey("users.id"))
    reviewed_at = Column(DateTime)
    review_notes = Column(Text)
    accepted_at = Column(DateTime)
    patient_arrived_at = Column(DateTime)
    completed_at = Column(DateTime)
    cancelled_at = Column(DateTime)
    cancellation_reason = Column(Text)
    qr_code_data = Column(String(100))  # Opaque referral ID only - no PHI
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    is_demo_record = Column(Boolean, default=False)

    patient = relationship("Patient", back_populates="referrals")
    assessment = relationship("RiskAssessment", back_populates="referrals")
    referring_facility = relationship("Facility", foreign_keys=[referring_facility_id], back_populates="referrals_sent")
    destination_facility = relationship("Facility", foreign_keys=[destination_facility_id], back_populates="referrals_received")
    created_by = relationship("User", foreign_keys=[created_by_id], back_populates="referrals_created")
    reviews = relationship("ReferralReview", back_populates="referral")
    transport_requests = relationship("TransportRequest", back_populates="referral")
    followups = relationship("FollowUp", back_populates="referral")


class ReferralReview(Base):
    __tablename__ = "referral_reviews"
    id = Column(String, primary_key=True, default=generate_uuid)
    referral_id = Column(String, ForeignKey("referrals.id"), nullable=False)
    reviewed_by_id = Column(String, ForeignKey("users.id"), nullable=False)
    action = Column(String(50))  # approved, rejected, information_requested
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    referral = relationship("Referral", back_populates="reviews")


class TransportRequest(Base):
    __tablename__ = "transport_requests"
    id = Column(String, primary_key=True, default=generate_uuid)
    request_id = Column(String(20), unique=True, nullable=False)
    referral_id = Column(String, ForeignKey("referrals.id"))
    patient_id = Column(String, ForeignKey("patients.id"))
    requested_by_id = Column(String, ForeignKey("users.id"))
    service_type = Column(String(50))  # 102, 108, private, other
    status = Column(String(50), default=TransportStatus.NOT_REQUESTED)
    pickup_location = Column(Text)
    pickup_latitude = Column(Float)
    pickup_longitude = Column(Float)
    destination = Column(Text)
    contact_name = Column(String(100))
    contact_number = Column(String(20))
    requested_at = Column(DateTime, default=datetime.utcnow)
    confirmed_at = Column(DateTime)
    vehicle_number = Column(String(50))
    driver_name = Column(String(100))
    driver_contact = Column(String(20))
    picked_up_at = Column(DateTime)
    reached_facility_at = Column(DateTime)
    cancelled_at = Column(DateTime)
    remarks = Column(Text)
    # Note: This is a simulated workflow - no live 102/108 integration
    simulation_note = Column(Text, default="SIMULATED: This transport request uses a manual status workflow. No live integration with government ambulance services.")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    referral = relationship("Referral", back_populates="transport_requests")


class FollowUp(Base):
    __tablename__ = "followups"
    id = Column(String, primary_key=True, default=generate_uuid)
    followup_id = Column(String(20), unique=True, nullable=False)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    referral_id = Column(String, ForeignKey("referrals.id"))
    assigned_to_id = Column(String, ForeignKey("users.id"))
    followup_date = Column(Date, nullable=False)
    status = Column(String(50), default=FollowUpStatus.PENDING)
    followup_type = Column(String(50))  # post_referral, anc_due, general
    notes = Column(Text)
    completion_notes = Column(Text)
    completed_date = Column(Date)
    created_by_id = Column(String, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    patient = relationship("Patient", back_populates="followups")
    referral = relationship("Referral", back_populates="followups")


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(String, primary_key=True, default=generate_uuid)
    recipient_id = Column(String, ForeignKey("users.id"), nullable=False)
    notification_type = Column(String(50))
    title = Column(String(200), nullable=False)
    message = Column(Text)
    related_patient_id = Column(String, ForeignKey("patients.id"))
    related_referral_id = Column(String, ForeignKey("referrals.id"))
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    recipient = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    action = Column(String(100), nullable=False)
    table_name = Column(String(100))
    record_id = Column(String(100))
    old_values = Column(JSON)
    new_values = Column(JSON)
    ip_address = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="audit_logs")


class SyncRecord(Base):
    __tablename__ = "sync_records"
    id = Column(String, primary_key=True, default=generate_uuid)
    client_id = Column(String(100))
    operation = Column(String(20))
    table_name = Column(String(100))
    record_id = Column(String(100))
    data = Column(JSON)
    sync_status = Column(String(20), default="pending")
    conflict_detected = Column(Boolean, default=False)
    conflict_data = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    synced_at = Column(DateTime)


class ConsentRecord(Base):
    __tablename__ = "consent_records"
    id = Column(String, primary_key=True, default=generate_uuid)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    consent_type = Column(String(100))
    given = Column(Boolean, nullable=False)
    consent_date = Column(Date, nullable=False)
    recorded_by_id = Column(String, ForeignKey("users.id"))
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

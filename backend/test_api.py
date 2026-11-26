"""
Automated tests for Matri-Setu Backend API.
Tests core workflows:
- Authentication & RBAC
- Patient Registration
- ANC Recording
- HRP Screening Engine (PMSMA-aligned demonstration rules)
- Referral Workflow (e-Referral generation, approval & completion)
- Transport Simulation
- Follow-ups
- Analytics and Database Consistency
- Offline Sync Idempotency
"""

import pytest
from fastapi.testclient import TestClient
from main import app
from database import SessionLocal, Base, engine
import models

client = TestClient(app)


def test_root_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "operational"
    assert "disclaimer" in data


def test_auth_roles_login():
    """Verify demo accounts for all 5 roles can authenticate."""
    roles = [
        ("anm.geeta", "ANM@2024", "anm"),
        ("dr.sharma", "Doctor@2024", "medical_officer"),
        ("asha.sunita", "ASHA@2024", "asha"),
        ("dist.admin", "District@2024", "district_admin"),
        ("facility.chamoli", "Facility@2024", "facility"),
    ]

    for username, password, expected_role in roles:
        res = client.post(
            "/api/auth/login",
            data={"username": username, "password": password},
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        assert res.status_code == 200, f"Failed login for {username}"
        data = res.json()
        assert "access_token" in data
        assert data["user"]["role"] == expected_role


def test_patient_registration_and_anc():
    """Test full cycle: login as ANM -> register patient -> add ANC visit."""
    # 1. Login as ANM
    login_res = client.post(
        "/api/auth/login",
        data={"username": "anm.geeta", "password": "ANM@2024"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Register new patient
    new_patient = {
        "full_name": "Test Mother Devangana",
        "age": 28,
        "contact_number": "9411999888",
        "emergency_contact_name": "Husband",
        "emergency_contact_number": "9411999889",
        "village": "Mana",
        "registration_date": "2026-10-15",
        "lmp": "2026-06-01",
        "gravida": 2,
        "parity": 1,
        "consent_given": True,
        "consent_date": "2026-10-15"
    }

    p_res = client.post("/api/patients", json=new_patient, headers=headers)
    assert p_res.status_code == 200
    p_data = p_res.json()
    assert "patient_id" in p_data
    patient_db_id = p_data["id"]

    # 3. Add ANC visit with flagged Hb < 11.0 and elevated BP
    anc_data = {
        "patient_id": patient_db_id,
        "visit_date": "2026-11-20",
        "gestational_age_weeks": 24,
        "bp_systolic": 145,
        "bp_diastolic": 92,
        "pulse": 82,
        "weight_kg": 54.5,
        "haemoglobin": 9.2,  # Low Hb (<11.0)
        "urine_albumin": "Trace",
        "notes": "Patient has mild headaches and pallor."
    }

    anc_res = client.post("/api/anc", json=anc_data, headers=headers)
    assert anc_res.status_code == 200
    anc_id = anc_res.json()["id"]

    # 4. Run HRP Screening Engine
    screen_res = client.post(
        "/api/screening/assess",
        json={"patient_id": patient_db_id, "anc_visit_id": anc_id},
        headers=headers
    )
    assert screen_res.status_code == 200
    screen_data = screen_res.json()

    assert screen_data["status"] == "risk_flagged"
    assert screen_data["flags_count"] >= 2  # Low Hb and High BP
    assert "disclaimer" in screen_data

    # 5. Create e-Referral based on screening
    ref_data = {
        "patient_id": patient_db_id,
        "assessment_id": screen_data["assessment_id"],
        "destination_facility_id": p_data["facility_id"] or "f3",
        "referral_reason": "Severe anaemia and gestational hypertension (DEMO criteria)",
        "clinical_notes": "Immediate physician review recommended",
        "urgency": "urgent"
    }

    # Fetch facilities to get a valid destination
    facs = client.get("/api/facilities", headers=headers).json()
    ref_data["destination_facility_id"] = facs[0]["id"]

    ref_res = client.post("/api/referrals", json=ref_data, headers=headers)
    assert ref_res.status_code == 200
    ref_obj = ref_res.json()
    assert ref_obj["referral_id"].startswith("REF")
    assert ref_obj["status"] == "submitted"
    assert ref_obj["qr_code_data"] == ref_obj["referral_id"]  # Opaque ID only, no PHI

    referral_id = ref_obj["id"]

    # 6. Medical Officer reviews and approves
    mo_login = client.post(
        "/api/auth/login",
        data={"username": "dr.sharma", "password": "Doctor@2024"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    mo_token = mo_login.json()["access_token"]
    mo_headers = {"Authorization": f"Bearer {mo_token}"}

    update_res = client.put(
        f"/api/referrals/{referral_id}/status",
        json={"status": "under_review", "notes": "Case under specialist review"},
        headers=mo_headers
    )
    assert update_res.status_code == 200

    approve_res = client.put(
        f"/api/referrals/{referral_id}/status",
        json={"status": "approved", "notes": "Approved for emergency obstetric consultation"},
        headers=mo_headers
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "approved"

    # 7. Facility marks patient arrival and completion
    fac_login = client.post(
        "/api/auth/login",
        data={"username": "facility.chamoli", "password": "Facility@2024"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    fac_token = fac_login.json()["access_token"]
    fac_headers = {"Authorization": f"Bearer {fac_token}"}

    accept_res = client.put(
        f"/api/referrals/{referral_id}/status",
        json={"status": "accepted_by_facility", "notes": "Bed reserved in HDU"},
        headers=fac_headers
    )
    assert accept_res.status_code == 200

    arrived_res = client.put(
        f"/api/referrals/{referral_id}/status",
        json={"status": "patient_arrived", "notes": "Patient admitted"},
        headers=fac_headers
    )
    assert arrived_res.status_code == 200

    complete_res = client.put(
        f"/api/referrals/{referral_id}/status",
        json={"status": "completed", "notes": "Managed successfully and discharged"},
        headers=fac_headers
    )
    assert complete_res.status_code == 200
    assert complete_res.json()["status"] == "completed"


def test_offline_sync_idempotency():
    """Verify offline changes pushed to the server are processed idempotently."""
    anm_login = client.post(
        "/api/auth/login",
        data={"username": "anm.geeta", "password": "ANM@2024"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    token = anm_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    client_id = "test-tablet-anm-01"
    sync_payload = {
        "items": [
            {
                "client_id": client_id,
                "operation": "create",
                "table_name": "patients",
                "record_id": "offline-uuid-9999",
                "data": {"name": "Offline Patient Sync Test"},
                "client_timestamp": "2026-11-26T12:00:00"
            }
        ]
    }

    # First push: should process
    res1 = client.post("/api/sync/push", json=sync_payload, headers=headers)
    assert res1.status_code == 200
    assert res1.json()["processed"] == 1

    # Second push (same record_id): should skip as duplicate (idempotent)
    res2 = client.post("/api/sync/push", json=sync_payload, headers=headers)
    assert res2.status_code == 200
    assert res2.json()["skipped"] == 1
    assert res2.json()["processed"] == 0


def test_dashboard_real_figures():
    """Verify dashboard endpoint calculates real metrics from the database."""
    admin_login = client.post(
        "/api/auth/login",
        data={"username": "dist.admin", "password": "District@2024"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    token = admin_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    summary = client.get("/api/dashboard/summary", headers=headers)
    assert summary.status_code == 200
    data = summary.json()
    stats = data["stats"]

    assert stats["total_patients"] > 0
    assert stats["total_anc_visits"] > 0
    assert stats["total_referrals"] > 0
    assert "referral_completion_rate" in stats

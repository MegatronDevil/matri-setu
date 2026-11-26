"""
Seed data for Matri-Setu demonstration.
All patient data is fictional and clearly marked as demo records.
"""

from sqlalchemy.orm import Session
from database import SessionLocal, engine, Base
import models
from auth import get_password_hash
from datetime import date, datetime, timedelta
import uuid


def generate_uuid():
    return str(uuid.uuid4())


def seed_database():
    """Seed the database with fictional demo data."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # Check if already seeded
        if db.query(models.User).filter(models.User.username == "admin").first():
            return
        
        print("Seeding demo data...")
        
        # ── Districts ──────────────────────────────────────────────
        chamoli = models.District(id=generate_uuid(), name="Chamoli", state="Uttarakhand")
        pithoragarh = models.District(id=generate_uuid(), name="Pithoragarh", state="Uttarakhand")
        db.add_all([chamoli, pithoragarh])
        db.flush()

        # ── Blocks ────────────────────────────────────────────────
        b1 = models.Block(id=generate_uuid(), name="Joshimath", district_id=chamoli.id)
        b2 = models.Block(id=generate_uuid(), name="Karnaprayag", district_id=chamoli.id)
        b3 = models.Block(id=generate_uuid(), name="Munsyari", district_id=pithoragarh.id)
        b4 = models.Block(id=generate_uuid(), name="Dharchula", district_id=pithoragarh.id)
        db.add_all([b1, b2, b3, b4])
        db.flush()

        # ── Facilities ────────────────────────────────────────────
        f1 = models.Facility(
            id=generate_uuid(), name="Joshimath CHC", facility_type="CHC",
            district_id=chamoli.id, block_id=b1.id,
            address="Main Road, Joshimath, Chamoli", contact_number="01389-222111",
            bed_capacity=30, is_referral_center=False, is_active=True
        )
        f2 = models.Facility(
            id=generate_uuid(), name="Karnaprayag PHC", facility_type="PHC",
            district_id=chamoli.id, block_id=b2.id,
            address="Karnaprayag, Chamoli", contact_number="01363-244001",
            bed_capacity=10, is_referral_center=False, is_active=True
        )
        f3 = models.Facility(
            id=generate_uuid(), name="Chamoli District Hospital", facility_type="District Hospital",
            district_id=chamoli.id, block_id=b1.id,
            address="Gopeshwar, Chamoli", contact_number="01372-252180",
            bed_capacity=100, is_referral_center=True, is_active=True
        )
        f4 = models.Facility(
            id=generate_uuid(), name="Munsyari PHC", facility_type="PHC",
            district_id=pithoragarh.id, block_id=b3.id,
            address="Munsyari, Pithoragarh", contact_number="05965-241001",
            bed_capacity=15, is_referral_center=False, is_active=True
        )
        f5 = models.Facility(
            id=generate_uuid(), name="Pithoragarh Base Hospital", facility_type="District Hospital",
            district_id=pithoragarh.id, block_id=b4.id,
            address="Pithoragarh", contact_number="05964-225001",
            bed_capacity=150, is_referral_center=True, is_active=True
        )
        db.add_all([f1, f2, f3, f4, f5])
        db.flush()

        # ── Users ─────────────────────────────────────────────────
        # Super Admin
        admin = models.User(
            id=generate_uuid(), username="admin", email="admin@matrisetu.demo",
            full_name="System Administrator", hashed_password=get_password_hash("Admin@2024"),
            role="super_admin", district_id=chamoli.id, is_active=True, is_demo_account=True
        )

        # District Admin
        dist_admin = models.User(
            id=generate_uuid(), username="dist.admin", email="district@matrisetu.demo",
            full_name="Dr. Ramesh Chandra Joshi", hashed_password=get_password_hash("District@2024"),
            role="district_admin", district_id=chamoli.id, is_active=True, is_demo_account=True,
            employee_id="UKDA001", phone="9411000001"
        )

        # Medical Officers
        mo1 = models.User(
            id=generate_uuid(), username="dr.sharma", email="mo1@matrisetu.demo",
            full_name="Dr. Priya Sharma", hashed_password=get_password_hash("Doctor@2024"),
            role="medical_officer", district_id=chamoli.id, block_id=b1.id, facility_id=f1.id,
            is_active=True, is_demo_account=True, employee_id="UKMO001", phone="9411000002"
        )
        mo2 = models.User(
            id=generate_uuid(), username="dr.rawat", email="mo2@matrisetu.demo",
            full_name="Dr. Suresh Rawat", hashed_password=get_password_hash("Doctor@2024"),
            role="medical_officer", district_id=pithoragarh.id, block_id=b3.id, facility_id=f4.id,
            is_active=True, is_demo_account=True, employee_id="UKMO002", phone="9411000003"
        )

        # ANM Workers
        anm1 = models.User(
            id=generate_uuid(), username="anm.geeta", email="anm1@matrisetu.demo",
            full_name="Geeta Bisht", hashed_password=get_password_hash("ANM@2024"),
            role="anm", district_id=chamoli.id, block_id=b1.id, facility_id=f1.id,
            is_active=True, is_demo_account=True, employee_id="UKANM001", phone="9411000004"
        )
        anm2 = models.User(
            id=generate_uuid(), username="anm.meena", email="anm2@matrisetu.demo",
            full_name="Meena Devi Negi", hashed_password=get_password_hash("ANM@2024"),
            role="anm", district_id=pithoragarh.id, block_id=b3.id, facility_id=f4.id,
            is_active=True, is_demo_account=True, employee_id="UKANM002", phone="9411000005"
        )

        # ASHA Workers
        asha1 = models.User(
            id=generate_uuid(), username="asha.sunita", email="asha1@matrisetu.demo",
            full_name="Sunita Rawat", hashed_password=get_password_hash("ASHA@2024"),
            role="asha", district_id=chamoli.id, block_id=b1.id,
            is_active=True, is_demo_account=True, employee_id="UKASHA001", phone="9411000006"
        )
        asha2 = models.User(
            id=generate_uuid(), username="asha.kamla", email="asha2@matrisetu.demo",
            full_name="Kamla Devi", hashed_password=get_password_hash("ASHA@2024"),
            role="asha", district_id=pithoragarh.id, block_id=b3.id,
            is_active=True, is_demo_account=True, employee_id="UKASHA002", phone="9411000007"
        )

        # Facility User
        facility_user = models.User(
            id=generate_uuid(), username="facility.chamoli", email="facility@matrisetu.demo",
            full_name="Chamoli District Hospital (Reception)", hashed_password=get_password_hash("Facility@2024"),
            role="facility", district_id=chamoli.id, facility_id=f3.id,
            is_active=True, is_demo_account=True, employee_id="UKFAC001", phone="9411000008"
        )

        db.add_all([admin, dist_admin, mo1, mo2, anm1, anm2, asha1, asha2, facility_user])
        db.flush()

        # ── Screening Factors (Demo only - requires medical verification) ───
        factors = [
            models.ScreeningFactor(
                id=generate_uuid(), code="HB_LOW", name="Low Haemoglobin (Anaemia)",
                description="Haemoglobin below threshold indicating possible anaemia",
                category="Laboratory", severity="high",
                guidance_note="Refer for further evaluation and management of anaemia in pregnancy",
                is_demo_rule=True,
                disclaimer="DEMONSTRATION ONLY: Threshold values must be verified against current MoHFW/WHO guidelines by qualified medical professionals."
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="BP_HIGH", name="Elevated Blood Pressure",
                description="Blood pressure above threshold indicating possible hypertension in pregnancy",
                category="Vitals", severity="critical",
                guidance_note="Requires urgent medical review. Possible hypertensive disorder of pregnancy.",
                is_demo_rule=True,
                disclaimer="DEMONSTRATION ONLY: Requires medical professional assessment for PIH/pre-eclampsia."
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="GRAND_MULTI", name="Grand Multiparity",
                description="Patient has had 4 or more previous deliveries",
                category="Obstetric History", severity="medium",
                guidance_note="Grand multiparity is associated with increased obstetric risks. Medical review recommended.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="PREV_CS", name="Previous Caesarean Section",
                description="History of one or more caesarean deliveries",
                category="Obstetric History", severity="medium",
                guidance_note="Previous CS requires careful monitoring and delivery planning at appropriate facility.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="PREV_COMPLICATION", name="Previous Pregnancy Complication",
                description="History of complicated pregnancy or delivery",
                category="Obstetric History", severity="high",
                guidance_note="Previous complications increase risk. Medical review and care planning required.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="DIABETES", name="Diabetes or High Blood Sugar",
                description="Known diabetes or elevated blood sugar detected",
                category="Medical Conditions", severity="high",
                guidance_note="Gestational or pre-existing diabetes requires specialist management.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="TEENAGE_PREGNANCY", name="Teenage Pregnancy (< 18 years)",
                description="Patient is below 18 years of age",
                category="Social", severity="high",
                guidance_note="Teenage pregnancies require additional care and support.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="ADVANCED_AGE", name="Advanced Maternal Age (≥ 35 years)",
                description="Patient is 35 years or older",
                category="Demographics", severity="medium",
                guidance_note="Advanced maternal age associated with increased risk. Enhanced monitoring recommended.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="WEIGHT_LOW", name="Low Maternal Weight",
                description="Maternal weight below threshold indicating undernutrition",
                category="Nutrition", severity="medium",
                guidance_note="Nutritional support and monitoring required.",
                is_demo_rule=True
            ),
            models.ScreeningFactor(
                id=generate_uuid(), code="PROTEINURIA", name="Proteinuria Detected",
                description="Protein detected in urine",
                category="Laboratory", severity="high",
                guidance_note="Proteinuria requires medical evaluation for pre-eclampsia and renal conditions.",
                is_demo_rule=True
            ),
        ]
        db.add_all(factors)
        db.flush()

        # Screening rules
        rules = [
            models.ScreeningRule(factor_id=factors[0].id, rule_field="haemoglobin", rule_operator="lt", rule_value="11.0", rule_description="Hb < 11 g/dL flags low haemoglobin (DEMO threshold)"),
            models.ScreeningRule(factor_id=factors[1].id, rule_field="bp_systolic", rule_operator="gte", rule_value="140", rule_description="Systolic BP ≥ 140 mmHg (DEMO threshold)"),
            models.ScreeningRule(factor_id=factors[1].id, rule_field="bp_diastolic", rule_operator="gte", rule_value="90", rule_description="Diastolic BP ≥ 90 mmHg (DEMO threshold)"),
            models.ScreeningRule(factor_id=factors[2].id, rule_field="parity", rule_operator="gte", rule_value="4", rule_description="Parity ≥ 4 (DEMO threshold)"),
            models.ScreeningRule(factor_id=factors[6].id, rule_field="age", rule_operator="lt", rule_value="18", rule_description="Age < 18 years (DEMO threshold)"),
            models.ScreeningRule(factor_id=factors[7].id, rule_field="age", rule_operator="gte", rule_value="35", rule_description="Age ≥ 35 years (DEMO threshold)"),
        ]
        db.add_all(rules)
        db.flush()

        # ── Patients (Fictional demo data) ────────────────────────
        today = date.today()
        patients_data = [
            {"name": "Parvati Devi", "age": 25, "village": "Auli", "lmp_days": 120, "gravida": 2, "parity": 1, "hb": 10.2, "bp_s": 118, "bp_d": 76},
            {"name": "Kamla Negi", "age": 32, "village": "Pandukeshwar", "lmp_days": 90, "gravida": 3, "parity": 2, "hb": 9.1, "bp_s": 145, "bp_d": 92},
            {"name": "Savitri Rawat", "age": 19, "village": "Joshimath", "lmp_days": 60, "gravida": 1, "parity": 0, "hb": 11.5, "bp_s": 110, "bp_d": 70},
            {"name": "Durga Bisht", "age": 38, "village": "Tapovan", "lmp_days": 150, "gravida": 5, "parity": 4, "hb": 8.5, "bp_s": 150, "bp_d": 95},
            {"name": "Laxmi Devi", "age": 23, "village": "Gauchar", "lmp_days": 80, "gravida": 1, "parity": 0, "hb": 12.1, "bp_s": 108, "bp_d": 68},
            {"name": "Anita Panwar", "age": 28, "village": "Karnaprayag", "lmp_days": 200, "gravida": 2, "parity": 1, "hb": 10.8, "bp_s": 130, "bp_d": 85},
            {"name": "Rekha Semwal", "age": 36, "village": "Nandprayag", "lmp_days": 170, "gravida": 4, "parity": 3, "hb": 9.8, "bp_s": 142, "bp_d": 90},
            {"name": "Manju Kandpal", "age": 22, "village": "Munsyari", "lmp_days": 100, "gravida": 2, "parity": 1, "hb": 11.2, "bp_s": 115, "bp_d": 72},
            {"name": "Pushpa Negi", "age": 17, "village": "Madkot", "lmp_days": 55, "gravida": 1, "parity": 0, "hb": 10.5, "bp_s": 105, "bp_d": 65},
            {"name": "Champa Bora", "age": 30, "village": "Dharchula", "lmp_days": 220, "gravida": 3, "parity": 2, "hb": 11.8, "bp_s": 120, "bp_d": 78},
            {"name": "Geeta Mehra", "age": 26, "village": "Pithoragarh", "lmp_days": 140, "gravida": 1, "parity": 0, "hb": 10.1, "bp_s": 125, "bp_d": 80},
            {"name": "Santoshi Rawat", "age": 24, "village": "Berinag", "lmp_days": 75, "gravida": 2, "parity": 1, "hb": 12.5, "bp_s": 112, "bp_d": 72},
            {"name": "Shanti Devi", "age": 40, "village": "Almora Road", "lmp_days": 190, "gravida": 6, "parity": 5, "hb": 7.8, "bp_s": 155, "bp_d": 100},
            {"name": "Uma Koranga", "age": 29, "village": "Bageshwar", "lmp_days": 110, "gravida": 2, "parity": 1, "hb": 11.0, "bp_s": 118, "bp_d": 74},
            {"name": "Kusum Bohra", "age": 21, "village": "Ranikhet", "lmp_days": 50, "gravida": 1, "parity": 0, "hb": 10.9, "bp_s": 108, "bp_d": 68},
        ]

        created_patients = []
        for i, pd in enumerate(patients_data):
            lmp = today - timedelta(days=pd["lmp_days"])
            edd = lmp + timedelta(days=280)
            dist = chamoli if i < 8 else pithoragarh
            block = b1 if i < 4 else (b2 if i < 8 else (b3 if i < 12 else b4))
            anm = anm1 if i < 8 else anm2
            asha = asha1 if i < 8 else asha2
            facility = f1 if i < 4 else (f2 if i < 8 else (f4 if i < 12 else f4))

            patient = models.Patient(
                id=generate_uuid(),
                patient_id=f"MS{2024000 + i + 1:06d}"[2:],
                full_name=pd["name"],
                age=pd["age"],
                contact_number=f"94110{10000 + i:05d}",
                emergency_contact_name=f"Emergency Contact {i+1}",
                emergency_contact_number=f"94110{20000 + i:05d}",
                address=f"{pd['village']}, Uttarakhand",
                village=pd["village"],
                block_id=block.id,
                district_id=dist.id,
                registration_date=today - timedelta(days=pd["lmp_days"] - 10),
                lmp=lmp,
                edd=edd,
                gravida=pd["gravida"],
                parity=pd["parity"],
                assigned_asha_id=asha.id,
                assigned_anm_id=anm.id,
                facility_id=facility.id,
                consent_given=True,
                consent_date=today - timedelta(days=pd["lmp_days"] - 10),
                is_demo_record=True,
                created_by_id=anm.id
            )
            db.add(patient)
            created_patients.append((patient, pd, anm))

        db.flush()

        # ── ANC Visits ────────────────────────────────────────────
        anc_visits = []
        for idx, (patient, pd, anm) in enumerate(created_patients[:10]):
            num_visits = min(3, pd["lmp_days"] // 60 + 1)
            for v in range(num_visits):
                visit_date = today - timedelta(days=pd["lmp_days"] - (v + 1) * 55)
                if visit_date > today:
                    visit_date = today - timedelta(days=5)
                
                visit = models.ANCVisit(
                    id=generate_uuid(),
                    visit_id=f"ANC{2024000 + idx * 10 + v + 1}",
                    patient_id=patient.id,
                    visit_date=visit_date,
                    visit_number=v + 1,
                    gestational_age_weeks=max(8, (v + 1) * 10),
                    bp_systolic=pd["bp_s"] + (v * 2),
                    bp_diastolic=pd["bp_d"] + (v * 1),
                    pulse=78 + (idx % 5),
                    weight_kg=52.0 + (idx * 0.5) + (v * 1.0),
                    haemoglobin=pd["hb"],
                    urine_albumin="Nil" if pd["bp_s"] < 140 else "Trace",
                    urine_sugar="Nil",
                    fetal_heart_rate=140 + (idx % 10),
                    symptoms="No major complaints" if v == 0 else "Mild backache",
                    medical_conditions="Nil" if idx % 3 != 0 else "Mild anaemia",
                    notes=f"ANC visit {v+1} - routine checkup. All findings documented.",
                    next_followup_date=today + timedelta(days=28 - (v * 5)),
                    tt_given=v == 0,
                    ifa_given=True,
                    calcium_given=True,
                    recorded_by_id=anm.id,
                    is_demo_record=True
                )
                db.add(visit)
                anc_visits.append((visit, patient, pd))

        db.flush()

        # ── Risk Assessments ──────────────────────────────────────
        hb_factor = db.query(models.ScreeningFactor).filter_by(code="HB_LOW").first()
        bp_factor = db.query(models.ScreeningFactor).filter_by(code="BP_HIGH").first()
        grand_multi = db.query(models.ScreeningFactor).filter_by(code="GRAND_MULTI").first()
        teen = db.query(models.ScreeningFactor).filter_by(code="TEENAGE_PREGNANCY").first()
        adv_age = db.query(models.ScreeningFactor).filter_by(code="ADVANCED_AGE").first()

        assessments = []
        for idx, (anc_visit, patient, pd) in enumerate(anc_visits[:8]):
            flags = []
            if pd["hb"] < 11.0:
                flags.append(hb_factor)
            if pd["bp_s"] >= 140 or pd["bp_d"] >= 90:
                flags.append(bp_factor)
            if pd["parity"] >= 4:
                flags.append(grand_multi)
            if pd["age"] < 18:
                flags.append(teen)
            if pd["age"] >= 35:
                flags.append(adv_age)

            status = "risk_flagged" if flags else "no_risk_identified"
            assessment = models.RiskAssessment(
                id=generate_uuid(),
                patient_id=patient.id,
                anc_visit_id=anc_visit.id,
                assessment_date=datetime.utcnow() - timedelta(days=10 - idx),
                status=status,
                rules_version="demo-1.0",
                total_factors_checked=5,
                flags_count=len(flags),
                assessed_by_id=anm1.id,
                is_demo_record=True
            )
            db.add(assessment)
            db.flush()
            
            for factor in flags:
                af = models.RiskAssessmentFactor(
                    id=generate_uuid(),
                    assessment_id=assessment.id,
                    factor_id=factor.id,
                    is_flagged=True,
                    flag_reason=f"Value meets criteria for {factor.name} (DEMO rule - requires medical verification)"
                )
                db.add(af)
            
            assessments.append((assessment, patient, pd, flags))

        db.flush()

        # ── Referrals ─────────────────────────────────────────────
        ref_statuses = [
            "submitted", "under_review", "approved", "accepted_by_facility", "completed",
            "submitted", "under_review", "rejected"
        ]
        
        created_referrals = []
        for idx, (assessment, patient, pd, flags) in enumerate(assessments[:6]):
            if not flags:
                continue
            
            status = ref_statuses[idx]
            ref = models.Referral(
                id=generate_uuid(),
                referral_id=f"REF{2024000 + idx + 1}",
                patient_id=patient.id,
                assessment_id=assessment.id,
                referring_facility_id=f1.id,
                destination_facility_id=f3.id,
                created_by_id=anm1.id,
                referral_reason=f"High-risk pregnancy indicators identified: {', '.join([f.name for f in flags])}",
                clinical_notes="Patient requires specialist review and monitoring at higher facility.",
                urgency="urgent" if any(f.code == "BP_HIGH" for f in flags) else "routine",
                status=status,
                submitted_at=datetime.utcnow() - timedelta(days=8 - idx),
                reviewed_by_id=mo1.id if status not in ["submitted", "draft"] else None,
                reviewed_at=datetime.utcnow() - timedelta(days=5 - idx) if status not in ["submitted", "draft"] else None,
                review_notes="Reviewed. Referral approved for specialist management." if status in ["approved", "accepted_by_facility", "completed"] else None,
                accepted_at=datetime.utcnow() - timedelta(days=3) if status in ["accepted_by_facility", "completed"] else None,
                completed_at=datetime.utcnow() - timedelta(days=1) if status == "completed" else None,
                qr_code_data=f"REF{2024000 + idx + 1}",
                is_demo_record=True
            )
            db.add(ref)
            created_referrals.append(ref)

        db.flush()

        # ── Transport Requests ────────────────────────────────────
        transport_statuses = ["request_submitted", "confirmed", "vehicle_assigned", "reached_facility", "request_submitted"]
        for idx, ref in enumerate(created_referrals[:4]):
            patient = db.query(models.Patient).filter_by(id=ref.patient_id).first()
            transport = models.TransportRequest(
                id=generate_uuid(),
                request_id=f"TRN{2024000 + idx + 1}",
                referral_id=ref.id,
                patient_id=ref.patient_id,
                requested_by_id=anm1.id,
                service_type="108",
                status=transport_statuses[idx],
                pickup_location=patient.address if patient else "Joshimath, Chamoli",
                destination="Chamoli District Hospital, Gopeshwar",
                contact_name=patient.emergency_contact_name if patient else "Emergency Contact",
                contact_number=patient.emergency_contact_number if patient else "9411099999",
                requested_at=datetime.utcnow() - timedelta(days=7 - idx),
                remarks="Patient requires urgent transport to district hospital."
            )
            db.add(transport)

        db.flush()

        # ── Follow-ups ────────────────────────────────────────────
        followup_statuses = ["completed", "pending", "overdue", "pending", "completed"]
        for idx, ref in enumerate(created_referrals[:5]):
            fu = models.FollowUp(
                id=generate_uuid(),
                followup_id=f"FU{2024000 + idx + 1}",
                patient_id=ref.patient_id,
                referral_id=ref.id,
                assigned_to_id=asha1.id,
                followup_date=date.today() + timedelta(days=idx * 3 - 4),
                status=followup_statuses[idx],
                followup_type="post_referral",
                notes=f"Post-referral follow-up for patient care continuity.",
                created_by_id=anm1.id
            )
            db.add(fu)

        # ── Notifications ─────────────────────────────────────────
        notifications = [
            models.Notification(
                id=generate_uuid(), recipient_id=anm1.id,
                notification_type="hrp_flag", title="High-Risk Flags Identified",
                message="2 risk factors flagged for Parvati Devi. Medical review required.",
                is_read=False
            ),
            models.Notification(
                id=generate_uuid(), recipient_id=mo1.id,
                notification_type="referral_submitted", title="New Referral for Review",
                message="Referral REF2024001 submitted for Kamla Negi. Urgent review required.",
                is_read=False
            ),
            models.Notification(
                id=generate_uuid(), recipient_id=anm1.id,
                notification_type="referral_approved", title="Referral Approved",
                message="Referral REF2024002 has been approved by Dr. Priya Sharma.",
                is_read=True
            ),
            models.Notification(
                id=generate_uuid(), recipient_id=asha1.id,
                notification_type="anc_due", title="ANC Visit Due",
                message="ANC visit is due for Savitri Rawat within the next 7 days.",
                is_read=False
            ),
            models.Notification(
                id=generate_uuid(), recipient_id=facility_user.id,
                notification_type="facility_ack", title="New Referral Incoming",
                message="Patient Durga Bisht has been referred to your facility. Please acknowledge.",
                is_read=False
            ),
        ]
        db.add_all(notifications)
        db.commit()
        print("✓ Demo data seeded successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"Seed error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()

# MATRI-SETU (मातृ-सेतु)
### A Mobile Health System for Early Identification and Coordinated Referral of High-Risk Pregnancies in Remote Uttarakhand

> **Tagline:** Connecting Every Mother to Timely Care.  
> **Target Region:** Chamoli & Pithoragarh Districts, Uttarakhand, India.

---

## ⚕️ Important Clinical Decision-Support Notice

**Matri-Setu is a clinical decision-support and healthcare coordination tool.** It does **NOT**:
- Independently diagnose medical conditions.
- Prescribe pharmaceutical treatments.
- Replace medical doctors or qualified clinicians.
- Make autonomous clinical or triage decisions.

All screening rules and clinical thresholds implemented in this platform are **demonstration-only configurations aligned with PMSMA goals**. Before deployment in real clinical workflows, all screening criteria must be verified against current Ministry of Health and Family Welfare (MoHFW) / WHO guidelines and validated by authorized medical professionals.

Similarly, ambulance transport coordination features represent **simulated workflows** with manual verification, structured for future integration with authorized state 108/102 dispatch APIs.

---

## 🌟 Key Platform Features

1. **Patient Registration & Digital ANC Records**
   - Unique patient identifier generation (`MS000001` format) with duplication prevention.
   - Antenatal Care (ANC) visit logging with unit verification (BP, Hb, Fasting/PP Sugar, Fundal Height, FHR, Albumin).
   - Incomplete observation indicators (ensures missing tests are not presumed normal).
   - Patient informed consent tracking.

2. **Configurable HRP Screening Engine**
   - Configurable rules aligned with Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA).
   - Flags maternal risk factors: severe anaemia (Hb < 11.0 g/dL), pregnancy-induced hypertension (BP ≥ 140/90 mmHg), grand multiparity (parity ≥ 4), teenage / advanced maternal age, and previous complications.
   - Evaluates missing observations and displays clear rationales for each flag.

3. **Digital Referral & e-Document Generation**
   - Instant e-referral generation with priority triage (`routine`, `urgent`, `emergency`).
   - Secure QR code generation encoding **only the opaque referral ID** (no sensitive personal health information stored in the QR code).
   - One-click printable and downloadable PDF referral documents with complete clinical notes.
   - Complete referral lifecycle tracking: `Draft` → `Submitted` → `Under Review` → `Approved` → `Accepted by Facility` → `Patient Arrived` → `Completed`.

4. **Offline-First Progressive Web App (PWA)**
   - Client-side storage utilizing **IndexedDB** for frontline operation in remote Himalayan valleys with zero cellular connectivity.
   - Automatic sync queue tracking pending offline submissions.
   - Idempotent server endpoints with duplicate detection and conflict logging.
   - Visual network status indicator (`Online` / `Offline` / `Pending Sync`).

5. **Transport Coordination (Simulated 108/102 Workflow)**
   - Ambulance request dispatch linked directly to referrals.
   - Status tracking from vehicle assignment to facility arrival.

6. **Postnatal & Referral Follow-Up Engine**
   - Automatic assignment of follow-up visits to assigned village ASHA workers.
   - Overdue visit reminders and completion observation logging.

7. **District Administrator & Medical Officer Dashboards**
   - High-level analytics built entirely on live database values (no hardcoded chart metrics).
   - Line charts for 6-month pregnancy registration trends.
   - Facility-level referral inflow vs. care completion comparisons.
   - One-click CSV district report export.

---

## 👥 Role-Based Access Control (RBAC) & Demo Logins

The application comes pre-seeded with fictional test accounts for demonstration:

| Role | Username | Password | Purpose & Permissions |
| :--- | :--- | :--- | :--- |
| **ANM** | `anm.geeta` | `ANM@2024` | Registers patients, logs clinical ANC visits, runs HRP screening, creates referrals. |
| **Medical Officer** | `dr.sharma` | `Doctor@2024` | Reviews HRP flags, reviews & approves referrals, records clinical notes. |
| **ASHA Worker** | `asha.sunita` | `ASHA@2024` | Views assigned village mothers, logs basic visits, tracks home follow-ups. |
| **Facility Desk** | `facility.chamoli` | `Facility@2024` | Acknowledges incoming referrals, records patient arrival & completion. |
| **District Admin** | `dist.admin` | `District@2024` | District-wide analytics, facility reports, staff provisioning, CSV export. |
| **Super Admin** | `admin` | `Admin@2024` | Complete system configuration and rule catalog access. |

*Quick login buttons are available directly on the login screen for one-click role switching.*

---

## 🛠️ Architecture & Technology Stack

```
matri-setu/
├── backend/
│   ├── auth.py              # JWT authentication & RBAC decorators
│   ├── database.py          # SQLAlchemy SQLite / PostgreSQL connection
│   ├── models.py            # Complete relational schema (20 entities)
│   ├── main.py              # FastAPI application & OpenAPI documentation
│   ├── seed_data.py         # Fictional demo dataset for Uttarakhand
│   ├── test_api.py          # Pytest automated test suite
│   └── routers/             # Modular REST API endpoints
│       ├── auth.py          # Login, token refresh, password changes
│       ├── patients.py      # Patient directory & registration
│       ├── anc.py           # Antenatal visit tracking
│       ├── screening.py     # Configurable HRP rule evaluation engine
│       ├── referrals.py     # Referral workflow & PDF/QR metadata
│       ├── transport.py     # Ambulance coordination
│       ├── followups.py     # Post-care follow-up scheduler
│       ├── dashboard.py     # Real-time analytics aggregation
│       ├── facilities.py    # Facility & block directory
│       ├── notifications.py # In-app notification dispatch
│       ├── users.py         # Staff management
│       └── sync.py          # Offline sync push/pull endpoints
└── frontend/
    ├── app/
    │   ├── page.tsx         # Public landing page
    │   ├── login/page.tsx   # Sign-in page with quick demo roles
    │   └── (app)/           # Authenticated application shell
    │       ├── dashboard/   # Role-specific dashboard
    │       ├── patients/    # Patient directory & profile [id]
    │       ├── anc/         # ANC visit list & recording form
    │       ├── screening/   # HRP screening engine
    │       ├── referrals/   # Referral tracking & document print [id]
    │       ├── transport/   # Transport coordination
    │       ├── followups/   # Follow-up tracker
    │       ├── facilities/  # Healthcare facility directory
    │       ├── analytics/   # District analytics with Recharts
    │       ├── notifications/ # Notification center
    │       ├── users/       # User management
    │       └── settings/    # Offline cache & security settings
    ├── components/          # Reusable AppShell, Nav, and Provider components
    └── lib/                 # Axios API client, Auth Context, IndexedDB PWA sync
```

---

## 🚀 Local Setup & Execution

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **Python**: v3.10 or higher
- **npm**: v9.0 or higher

### Option 1: Quick Start (Windows)
Double-click `start_app.bat` or run:
```cmd
start_app.bat
```

### Option 2: Manual Terminal Execution

#### 1. Backend Setup
```bash
cd backend
python -m pip install -r requirements.txt
python seed_data.py
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
*API Swagger Documentation will be available at: http://127.0.0.1:8000/docs*

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*Web Application will be available at: http://localhost:3000*

### Option 3: Docker Deployment
```bash
docker-compose up --build
```

---

## 🧪 Automated Testing

Execute the backend test suite:
```bash
cd backend
python -m pytest test_api.py -v
```
Tests cover:
- Authentication and token issuance across all 5 roles.
- Patient registration, validation, and ANC visit logging.
- HRP rule screening evaluation.
- Full referral lifecycle transitions and QR code privacy protection.
- Offline push synchronization idempotency.
- Dashboard analytics database consistency.

---

## 📄 License
Demonstration Prototype — Built for maternal healthcare coordination in Uttarakhand.

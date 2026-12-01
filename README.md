# VaaniProof — *"Every Promise Deserves Proof."*

VaaniProof is a multilingual, voice-first mutual agreement platform built for everyday service commitments in India (plumbers, electricians, mechanics, domestic workers, freelancers, small businesses, and customers).

It converts spoken verbal agreements in **English**, **Hindi**, and **Tamil** into structured, editable records that require **genuine independent two-party confirmation** before issuing a verifiable **Digital Agreement Receipt (PDF & shareable link)**.

> **Record Integrity Notice:** VaaniProof generates a digital record of mutual agreement. It is not a legal certification, notarized contract, or proof of payment.

---

## Key Capabilities

1. **Voice-First Creation (Web Speech API + Text Fallback)**
   - Large microphone recording control with animated waveform and language selector (`en-IN`, `hi-IN`, `ta-IN`).
   - Clear permission and microphone error handling plus editable text alternative.
   - Privacy-first: raw microphone recordings are **not stored** by default.
2. **Honest AI + Deterministic Multilingual Extraction**
   - Uses OpenAI or Gemini when configured via environment variables (`AI_PROVIDER=openai` or `gemini`).
   - Falls back automatically to a deterministic local rule-based multilingual extractor (`en`, `hi`, `ta`) with zero paid API keys required.
   - Never invents missing amounts, deadlines, or participant names — missing/ambiguous items are explicitly flagged for human verification.
3. **Smart Agreement Review**
   - Document-style editable review page highlighting uncertain fields.
   - Browser Text-to-Speech ("Listen to Agreement") in the selected language.
   - Enforces review acknowledgement and required fields before sending for confirmation.
4. **Independent Two-Party Confirmation & Versioning**
   - Unique Agreement ID (e.g. `VP-2026-1042`).
   - Separate Customer and Service Provider accounts and confirmation timestamps.
   - One user can **never** confirm on behalf of both parties.
   - Status lifecycle: `Draft` → `Awaiting first confirmation` → `Awaiting second confirmation` → `Confirmed by both` (plus `Correction requested`).
   - Editing any sent or confirmed agreement automatically creates a new version (`v2`, `v3`, ...) and requires both parties to confirm the new version again.
5. **Digital Agreement Receipt & PDF Export**
   - Available only once both parties confirm the exact same agreement version.
   - Includes VaaniProof branding, unique Agreement ID, version, amount (₹), deadline, both timestamps, shareable verification URL, and downloadable PDF.

---

## Project Structure

```text
vaaniproof/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint, CORS, DB init & seeding
│   │   ├── config.py            # Environment settings
│   │   ├── database.py          # SQLAlchemy engine & session management
│   │   ├── models.py            # User, Agreement, AgreementVersion, Confirmation, AuditEvent
│   │   ├── schemas.py           # Pydantic v2 schemas & validation
│   │   ├── auth.py              # scrypt password hashing & HMAC-SHA256 JWT tokens
│   │   ├── seed.py              # Pre-seeded demo users & sample agreements
│   │   ├── routers/             # auth, extraction, agreements & receipts
│   │   └── services/            # extractor.py, agreement_logic.py, pdf_service.py
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_vaaniproof.py   # End-to-end API tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.ts
│   │   ├── context/AuthContext.tsx
│   │   ├── components/
│   │   ├── pages/
│   │   └── utils/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/
│   └── API.md
├── docker-compose.yml
└── .env.example
```

---

## Quick Start with Docker Compose (Recommended)

1. Copy `.env.example` to `.env` (optional; defaults work out of the box):
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, FastAPI backend, and React frontend:
   ```bash
   docker compose up --build
   ```
3. Open the app:
   - Frontend: `http://localhost:3000`
   - Backend API & Swagger Docs: `http://localhost:8000/docs`

---

## Local Development Setup (Without Docker)

### 1. Backend (FastAPI + SQLite)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
SQLite (`vaaniproof.db`) is automatically initialized and seeded with demo accounts and sample agreements on startup.

### 2. Frontend (React + TypeScript + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

### 3. Running Automated Tests
```bash
cd backend
pytest -v
```

---

## Demo Accounts & Guided Walkthrough

All demo accounts share password `VaaniDemo#2026` and are clearly marked as demo evaluation accounts in the UI:

| Role | Name | Email | Language |
| --- | --- | --- | --- |
| Customer | Ananya Sharma | `customer@vaaniproof.demo` | English |
| Electrician | Karthik Nair | `electrician@vaaniproof.demo` | Tamil |
| Plumber | Ramesh Verma | `plumber@vaaniproof.demo` | Hindi |

### End-to-End Demo Scenario (Customer & Electrician — ₹1,200 by Friday)
1. Sign in as **Ananya Sharma** (`customer@vaaniproof.demo`) from the Sign In page.
2. On the Dashboard, click **Start Demo Scenario** (or navigate to **Voice Agreement** and click **Demo: Electrician ₹1,200**).
3. Click **Continue to Smart Review** — observe the structured extraction (`Electrical repair`, `₹1,200`, `Friday`) and the transparent **Local Rule-Based Multilingual Engine** badge.
4. Check the review acknowledgement checkbox and click **Send for Two-Party Confirmation**.
5. Click **Confirm Agreement as Customer** — status moves to `Awaiting second confirmation`.
6. Click **Sign Out & Switch User**, sign in as **Karthik Nair** (`electrician@vaaniproof.demo`), open the agreement, review the terms (or listen via Text-to-Speech), and click **Confirm Agreement as Service Provider**.
7. Status transitions to **Confirmed by both**. Click **Open Digital Receipt** to view the verified receipt, copy the public share link, and download the generated PDF.

---

## API Reference

See [`docs/API.md`](./docs/API.md) for full request/response documentation, or visit `/docs` when the backend is running.

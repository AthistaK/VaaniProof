# VaaniProof REST API Documentation

Base URL (local development): `http://localhost:8000`
Interactive OpenAPI / Swagger docs: `http://localhost:8000/docs`

All authenticated endpoints require the `Authorization: Bearer <token>` header returned by `/api/auth/login` or `/api/auth/register`.

---

## 1. System

### `GET /api/health`
Health check and extraction mode inspection.

**Response (`200 OK`)**
```json
{
  "status": "ok",
  "service": "VaaniProof API",
  "ai_mode": "deterministic_fallback",
  "ai_provider": "none"
}
```

---

## 2. Authentication & User Settings

### `GET /api/auth/demo-accounts`
Returns the pre-seeded evaluation accounts (Ananya Sharma — Customer, Karthik Nair — Electrician, Ramesh Verma — Plumber) with clearly labelled demo credentials.

### `POST /api/auth/register`
Register a new participant account and automatically link any pre-existing agreements addressed to their email.

**Request Body**
```json
{
  "email": "priya@example.com",
  "full_name": "Priya Menon",
  "password": "StrongPassword123",
  "phone": "+91 98400 12345",
  "role_title": "Customer",
  "preferred_language": "en"
}
```

### `POST /api/auth/login`
Authenticate with email and password. Returns JWT `access_token` and `user` object.

### `GET /api/auth/me`
Return current authenticated user profile and preferences.

### `PATCH /api/auth/settings`
Update profile, `preferred_language` (`"en" | "hi" | "ta"`), accessibility options (`accessibility_text_size`, `accessibility_high_contrast`, `accessibility_auto_read`), notification toggles, or privacy controls (`privacy_store_audio`).

---

## 3. Multilingual Voice Extraction

### `POST /api/extract`
Extracts structured agreement fields from a spoken transcript. Uses configured LLM (`OPENAI_API_KEY` or `GEMINI_API_KEY`) when available, otherwise falls back to the deterministic multilingual rule-based engine (`en`, `hi`, `ta`). Never invents missing details; flags missing or ambiguous fields in `uncertain_fields`.

**Request Body**
```json
{
  "transcript": "Repair my water pump for 1500 rupees and complete it by Friday.",
  "language": "en"
}
```

**Response (`200 OK`)**
```json
{
  "service_title": "Water pump repair",
  "amount_inr": 1500.0,
  "deadline_text": "Friday",
  "customer_name": null,
  "provider_name": null,
  "description": "Water pump repair agreed for ₹1,500 with expected completion by Friday...",
  "responsibilities": "",
  "uncertain_fields": ["customer_name", "provider_name", "responsibilities"],
  "field_notes": { ... },
  "extraction_mode": "deterministic_fallback",
  "engine_label": "Local Rule-Based Multilingual Engine (Demo / Offline Mode)",
  "disclaimer": "Never invent missing details..."
}
```

---

## 4. Agreements, Versioning & Two-Party Confirmation

### `GET /api/agreements`
List agreements involving the authenticated user. Optional query params: `search`, `status`, `language`.

### `POST /api/agreements`
Create a new agreement (`version_number = 1`).
- Enforces `customer_email != provider_email`.
- If `send_for_confirmation: true`, requires `reviewed_acknowledged: true`, `amount_inr > 0`, and non-empty `deadline_text`.

### `GET /api/agreements/{agreement_id}`
Retrieve full agreement detail including `latest_version`, all `versions`, `confirmations`, `audit_events`, and `can_current_user_confirm`.

### `PUT /api/agreements/{agreement_id}`
Update agreement terms.
- If `status == "draft"`, updates Version 1 in place.
- If `status` is `awaiting_first_confirmation`, `awaiting_second_confirmation`, `confirmed_by_both`, or `correction_requested`, creates a **new `AgreementVersion` (`current_version + 1`)**, resets status to `"draft"`, and requires both parties to confirm the new version again.

### `POST /api/agreements/{agreement_id}/send`
Transition a `draft` or `correction_requested` agreement to `awaiting_first_confirmation`. Requires `{"reviewed_acknowledged": true}` and valid amount/deadline.

### `POST /api/agreements/{agreement_id}/confirm`
Independently confirm the current version as the authenticated participant (`customer` or `provider`).
- Rejects (`403`) if user is not a named party.
- Rejects (`409`) if the user's role already confirmed the current version (one user can never confirm for both parties).
- First confirmation moves status to `awaiting_second_confirmation`.
- Second confirmation (other party on the exact same `current_version`) moves status to `confirmed_by_both`.

### `POST /api/agreements/{agreement_id}/request-correction`
Request edits to an active or confirmed agreement with a `note`. Transitions status to `correction_requested`.

---

## 5. Digital Agreement Receipts & Public Verification

### `GET /api/agreements/{agreement_id}/receipt`
Return structured receipt metadata (only available when `status == "confirmed_by_both"`).

### `GET /api/agreements/{agreement_id}/receipt.pdf`
Download generated PDF Digital Agreement Receipt (`application/pdf`).

### `GET /api/public/receipts/{share_token}`
Unauthenticated read-only verification endpoint for shareable receipt links.

### `GET /api/public/receipts/{share_token}/pdf`
Unauthenticated PDF download for a verified shared receipt.

import json
import secrets
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import Agreement, AgreementVersion, AuditEvent, Confirmation, User
from app.schemas import DemoAccountInfo


DEMO_ACCOUNTS: list[dict] = [
    {
        "email": "customer@vaaniproof.demo",
        "password": "VaaniDemo#2026",
        "full_name": "Ananya Sharma",
        "phone": "+91 98400 11223",
        "role_title": "Customer",
        "preferred_language": "en",
        "description": "Homeowner / Customer account for creating agreements & confirming services.",
    },
    {
        "email": "electrician@vaaniproof.demo",
        "password": "VaaniDemo#2026",
        "full_name": "Karthik Nair",
        "phone": "+91 98400 44556",
        "role_title": "Electrician",
        "preferred_language": "ta",
        "description": "Licensed Electrician account to independently review & confirm electrical jobs.",
    },
    {
        "email": "plumber@vaaniproof.demo",
        "password": "VaaniDemo#2026",
        "full_name": "Ramesh Verma",
        "phone": "+91 98111 77889",
        "role_title": "Plumber",
        "preferred_language": "hi",
        "description": "Plumbing Specialist account with Hindi preference and pending confirmations.",
    },
]


def get_demo_accounts_public() -> list[DemoAccountInfo]:
    return [
        DemoAccountInfo(
            email=item["email"],
            password=item["password"],
            full_name=item["full_name"],
            role_title=item["role_title"],
            preferred_language=item["preferred_language"],
            description=item["description"],
        )
        for item in DEMO_ACCOUNTS
    ]


def seed_initial_data(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    now = datetime.now(timezone.utc)
    users_by_email: dict[str, User] = {}

    for acc in DEMO_ACCOUNTS:
        user = User(
            email=acc["email"],
            full_name=acc["full_name"],
            phone=acc["phone"],
            role_title=acc["role_title"],
            password_hash=hash_password(acc["password"]),
            is_demo=True,
            preferred_language=acc["preferred_language"],
        )
        db.add(user)
        db.flush()
        users_by_email[acc["email"]] = user

    customer = users_by_email["customer@vaaniproof.demo"]
    electrician = users_by_email["electrician@vaaniproof.demo"]
    plumber = users_by_email["plumber@vaaniproof.demo"]

    # 1. Confirmed agreement (Water pump repair ₹1,500 by Friday)
    ag1 = Agreement(
        agreement_code="VP-2026-1042",
        share_token=secrets.token_urlsafe(16),
        created_by_user_id=customer.id,
        customer_user_id=customer.id,
        customer_name=customer.full_name,
        customer_email=customer.email,
        provider_user_id=plumber.id,
        provider_name=plumber.full_name,
        provider_email=plumber.email,
        language="en",
        status="confirmed_by_both",
        current_version=1,
        reviewed_acknowledged=True,
        extraction_mode="deterministic_fallback",
        created_at=now - timedelta(days=3),
        updated_at=now - timedelta(days=2),
    )
    db.add(ag1)
    db.flush()

    db.add(
        AgreementVersion(
            agreement_id=ag1.id,
            version_number=1,
            service_title="Water pump repair",
            amount_inr=1500.0,
            deadline_text="Friday",
            description="Repair residential overhead water pump motor, inspect pressure valve, and complete testing by Friday.",
            responsibilities="Service provider brings standard tools; replacement spare capacitor (if required) billed separately with prior approval.",
            raw_transcript="Repair my water pump for 1500 rupees and complete it by Friday.",
            uncertain_fields_json=json.dumps([]),
            edited_by_user_id=customer.id,
            change_summary="Initial agreement reviewed and confirmed",
            created_at=now - timedelta(days=3),
        )
    )
    db.add(
        Confirmation(
            agreement_id=ag1.id,
            version_number=1,
            party_role="customer",
            user_id=customer.id,
            user_name=customer.full_name,
            user_email=customer.email,
            confirmed_at=now - timedelta(days=2, hours=5),
        )
    )
    db.add(
        Confirmation(
            agreement_id=ag1.id,
            version_number=1,
            party_role="provider",
            user_id=plumber.id,
            user_name=plumber.full_name,
            user_email=plumber.email,
            confirmed_at=now - timedelta(days=2, hours=2),
        )
    )
    db.add(
        AuditEvent(
            agreement_id=ag1.id,
            actor_user_id=customer.id,
            actor_name=customer.full_name,
            event_type="created",
            version_number=1,
            details="Sample agreement created and confirmed by both parties.",
            created_at=now - timedelta(days=3),
        )
    )

    # 2. Awaiting second confirmation (Kitchen sink pipe leak)
    ag2 = Agreement(
        agreement_code="VP-2026-1088",
        share_token=secrets.token_urlsafe(16),
        created_by_user_id=customer.id,
        customer_user_id=customer.id,
        customer_name=customer.full_name,
        customer_email=customer.email,
        provider_user_id=plumber.id,
        provider_name=plumber.full_name,
        provider_email=plumber.email,
        language="hi",
        status="awaiting_second_confirmation",
        current_version=1,
        reviewed_acknowledged=True,
        extraction_mode="deterministic_fallback",
        created_at=now - timedelta(days=1),
        updated_at=now - timedelta(hours=8),
    )
    db.add(ag2)
    db.flush()

    db.add(
        AgreementVersion(
            agreement_id=ag2.id,
            version_number=1,
            service_title="Plumbing repair — kitchen sink pipe leak",
            amount_inr=650.0,
            deadline_text="Tomorrow evening",
            description="Replace leaking PVC trap under kitchen sink and seal drainage joint.",
            responsibilities="Includes PVC washer and sealant. Payment via UPI after leak check.",
            raw_transcript="किचन सिंक का पाइप लीक ठीक करना है 650 रुपये में कल शाम तक।",
            uncertain_fields_json=json.dumps([]),
            edited_by_user_id=customer.id,
            change_summary="Sent for two-party confirmation",
            created_at=now - timedelta(days=1),
        )
    )
    db.add(
        Confirmation(
            agreement_id=ag2.id,
            version_number=1,
            party_role="customer",
            user_id=customer.id,
            user_name=customer.full_name,
            user_email=customer.email,
            confirmed_at=now - timedelta(hours=8),
        )
    )
    db.add(
        AuditEvent(
            agreement_id=ag2.id,
            actor_user_id=customer.id,
            actor_name=customer.full_name,
            event_type="confirmed_customer",
            version_number=1,
            details="Customer confirmed version 1; awaiting Plumber confirmation.",
            created_at=now - timedelta(hours=8),
        )
    )

    # 3. Draft agreement with Karthik Electrician
    ag3 = Agreement(
        agreement_code="VP-2026-1105",
        share_token=secrets.token_urlsafe(16),
        created_by_user_id=customer.id,
        customer_user_id=customer.id,
        customer_name=customer.full_name,
        customer_email=customer.email,
        provider_user_id=electrician.id,
        provider_name=electrician.full_name,
        provider_email=electrician.email,
        language="ta",
        status="draft",
        current_version=1,
        reviewed_acknowledged=False,
        extraction_mode="deterministic_fallback",
        created_at=now - timedelta(hours=3),
        updated_at=now - timedelta(hours=3),
    )
    db.add(ag3)
    db.flush()

    db.add(
        AgreementVersion(
            agreement_id=ag3.id,
            version_number=1,
            service_title="Ceiling fan capacitor & regulator check",
            amount_inr=450.0,
            deadline_text="Saturday morning",
            description="Inspect bedroom ceiling fan humming issue and replace faulty capacitor if needed.",
            responsibilities="Customer provides ladder access; capacitor cost included up to ₹150.",
            raw_transcript="படுக்கையறை மின்விசிறி பழுது பார்க்க 450 ரூபாய் சனிக்கிழமை காலைக்குள்.",
            uncertain_fields_json=json.dumps(["responsibilities"]),
            edited_by_user_id=customer.id,
            change_summary="Saved as draft",
            created_at=now - timedelta(hours=3),
        )
    )
    db.add(
        AuditEvent(
            agreement_id=ag3.id,
            actor_user_id=customer.id,
            actor_name=customer.full_name,
            event_type="created",
            version_number=1,
            details="Draft saved; pending final review before sending.",
            created_at=now - timedelta(hours=3),
        )
    )

    db.commit()

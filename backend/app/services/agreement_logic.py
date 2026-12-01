import json
import secrets
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Agreement, AgreementVersion, AuditEvent, Confirmation, User
from app.schemas import (
    AgreementOut,
    AgreementSummaryOut,
    AgreementVersionOut,
    AuditEventOut,
    ConfirmationOut,
    ReceiptOut,
)


LEGAL_DISCLAIMER = (
    "Record of Mutual Agreement — This receipt documents a mutually confirmed service "
    "agreement recorded on VaaniProof. It is not a legal certification, notarized contract, "
    "or proof of payment."
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def generate_agreement_code(db: Session) -> str:
    year = utcnow().year
    for _ in range(20):
        num = secrets.randbelow(9000) + 1000
        code = f"VP-{year}-{num}"
        exists = db.query(Agreement.id).filter(Agreement.agreement_code == code).first()
        if not exists:
            return code
    return f"VP-{year}-{secrets.token_hex(3).upper()}"


def resolve_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email.strip().lower()).first()


def link_existing_agreements_for_user(db: Session, user: User) -> None:
    email = user.email.strip().lower()
    customer_matches = db.query(Agreement).filter(
        Agreement.customer_email == email,
        Agreement.customer_user_id.is_(None),
    ).all()
    for ag in customer_matches:
        ag.customer_user_id = user.id

    provider_matches = db.query(Agreement).filter(
        Agreement.provider_email == email,
        Agreement.provider_user_id.is_(None),
    ).all()
    for ag in provider_matches:
        ag.provider_user_id = user.id


def get_user_role_on_agreement(agreement: Agreement, user: User) -> Optional[str]:
    user_email = user.email.strip().lower()
    if agreement.customer_user_id == user.id or agreement.customer_email.lower() == user_email:
        return "customer"
    if agreement.provider_user_id == user.id or agreement.provider_email.lower() == user_email:
        return "provider"
    return None


def assert_agreement_access(agreement: Agreement, user: User) -> str:
    role = get_user_role_on_agreement(agreement, user)
    if role is not None:
        return role
    if agreement.created_by_user_id == user.id:
        return "customer"
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You are not a participant in this agreement.",
    )


def _version_to_schema(v: AgreementVersion) -> AgreementVersionOut:
    try:
        uncertain = json.loads(v.uncertain_fields_json or "[]")
        if not isinstance(uncertain, list):
            uncertain = []
    except Exception:
        uncertain = []
    return AgreementVersionOut(
        id=v.id,
        version_number=v.version_number,
        service_title=v.service_title,
        amount_inr=v.amount_inr,
        deadline_text=v.deadline_text,
        description=v.description,
        responsibilities=v.responsibilities,
        raw_transcript=v.raw_transcript,
        uncertain_fields=uncertain,
        edited_by_user_id=v.edited_by_user_id,
        change_summary=v.change_summary,
        created_at=v.created_at,
    )


def get_current_version_obj(agreement: Agreement) -> AgreementVersion:
    for v in agreement.versions:
        if v.version_number == agreement.current_version:
            return v
    return agreement.versions[0]


def get_version_confirmations(agreement: Agreement, version_number: Optional[int] = None) -> dict[str, Confirmation]:
    target_v = version_number if version_number is not None else agreement.current_version
    result: dict[str, Confirmation] = {}
    for c in agreement.confirmations:
        if c.version_number == target_v:
            result[c.party_role] = c
    return result


def serialize_agreement(agreement: Agreement, current_user: User) -> AgreementOut:
    role = get_user_role_on_agreement(agreement, current_user)
    latest_v = get_current_version_obj(agreement)
    v_confs = get_version_confirmations(agreement)
    cust_confirmed = "customer" in v_confs
    prov_confirmed = "provider" in v_confs

    can_confirm = False
    if agreement.status in {"awaiting_first_confirmation", "awaiting_second_confirmation"} and role in {"customer", "provider"}:
        if role == "customer" and not cust_confirmed:
            can_confirm = True
        elif role == "provider" and not prov_confirmed:
            can_confirm = True

    return AgreementOut(
        id=agreement.id,
        agreement_code=agreement.agreement_code,
        share_token=agreement.share_token,
        created_by_user_id=agreement.created_by_user_id,
        customer_user_id=agreement.customer_user_id,
        customer_name=agreement.customer_name,
        customer_email=agreement.customer_email,
        provider_user_id=agreement.provider_user_id,
        provider_name=agreement.provider_name,
        provider_email=agreement.provider_email,
        language=agreement.language,
        status=agreement.status,
        current_version=agreement.current_version,
        reviewed_acknowledged=agreement.reviewed_acknowledged,
        extraction_mode=agreement.extraction_mode,
        correction_note=agreement.correction_note,
        correction_requested_by_user_id=agreement.correction_requested_by_user_id,
        correction_requested_at=agreement.correction_requested_at,
        created_at=agreement.created_at,
        updated_at=agreement.updated_at,
        current_user_role=role,
        can_current_user_confirm=can_confirm,
        customer_confirmed_current_version=cust_confirmed,
        provider_confirmed_current_version=prov_confirmed,
        latest_version=_version_to_schema(latest_v),
        versions=[_version_to_schema(v) for v in agreement.versions],
        confirmations=[ConfirmationOut.model_validate(c) for c in agreement.confirmations],
        audit_events=[AuditEventOut.model_validate(e) for e in agreement.audit_events],
    )


def serialize_summary(agreement: Agreement) -> AgreementSummaryOut:
    latest_v = get_current_version_obj(agreement)
    v_confs = get_version_confirmations(agreement)
    return AgreementSummaryOut(
        id=agreement.id,
        agreement_code=agreement.agreement_code,
        share_token=agreement.share_token,
        service_title=latest_v.service_title,
        amount_inr=latest_v.amount_inr,
        deadline_text=latest_v.deadline_text,
        customer_name=agreement.customer_name,
        customer_email=agreement.customer_email,
        provider_name=agreement.provider_name,
        provider_email=agreement.provider_email,
        language=agreement.language,
        status=agreement.status,
        current_version=agreement.current_version,
        customer_confirmed_current_version="customer" in v_confs,
        provider_confirmed_current_version="provider" in v_confs,
        updated_at=agreement.updated_at,
        created_at=agreement.created_at,
    )


def build_receipt(agreement: Agreement) -> ReceiptOut:
    if agreement.status != "confirmed_by_both":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A digital receipt is only issued once both parties confirm the exact same agreement version.",
        )
    v_confs = get_version_confirmations(agreement)
    if "customer" not in v_confs or "provider" not in v_confs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both party confirmations for the current version are required for a receipt.",
        )
    latest_v = get_current_version_obj(agreement)
    return ReceiptOut(
        agreement_code=agreement.agreement_code,
        share_token=agreement.share_token,
        status=agreement.status,
        verification_status_label="Mutually Confirmed (Two-Party Verified Record)",
        service_title=latest_v.service_title,
        description=latest_v.description,
        responsibilities=latest_v.responsibilities or "No additional clauses specified.",
        amount_inr=float(latest_v.amount_inr or 0),
        deadline_text=latest_v.deadline_text or "Not specified",
        language=agreement.language,
        version_number=agreement.current_version,
        customer_name=agreement.customer_name,
        customer_email=agreement.customer_email,
        customer_confirmed_at=v_confs["customer"].confirmed_at,
        provider_name=agreement.provider_name,
        provider_email=agreement.provider_email,
        provider_confirmed_at=v_confs["provider"].confirmed_at,
        created_at=agreement.created_at,
        legal_disclaimer=LEGAL_DISCLAIMER,
    )


def record_audit_event(
    db: Session,
    agreement: Agreement,
    actor: User,
    event_type: str,
    details: str,
) -> None:
    evt = AuditEvent(
        agreement_id=agreement.id,
        actor_user_id=actor.id,
        actor_name=actor.full_name,
        event_type=event_type,
        version_number=agreement.current_version,
        details=details,
    )
    db.add(evt)

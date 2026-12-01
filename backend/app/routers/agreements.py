import json
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Agreement, AgreementVersion, Confirmation, User
from app.schemas import (
    AgreementCreate,
    AgreementOut,
    AgreementStatus,
    AgreementSummaryOut,
    AgreementUpdate,
    CorrectionRequestPayload,
    ReceiptOut,
    SendForConfirmationRequest,
)
from app.services.agreement_logic import (
    assert_agreement_access,
    build_receipt,
    generate_agreement_code,
    get_current_version_obj,
    get_user_role_on_agreement,
    get_version_confirmations,
    record_audit_event,
    resolve_user_by_email,
    serialize_agreement,
    serialize_summary,
    utcnow,
)
from app.services.pdf_service import generate_receipt_pdf

router = APIRouter(tags=["Agreements & Receipts"])


def _load_agreement_or_404(db: Session, agreement_id: int) -> Agreement:
    agreement = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not agreement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agreement not found.")
    return agreement


def _validate_ready_for_confirmation(agreement: Agreement, latest_v: AgreementVersion) -> None:
    if not agreement.reviewed_acknowledged:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please confirm that all agreement fields have been reviewed before sending for confirmation.",
        )
    if latest_v.amount_inr is None or latest_v.amount_inr <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A valid amount (₹) is required before sending for confirmation.",
        )
    if not latest_v.deadline_text or not latest_v.deadline_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A completion deadline is required before sending for confirmation.",
        )
    if agreement.customer_email.lower() == agreement.provider_email.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Customer and Service Provider must be two separate accounts.",
        )


@router.get("/api/agreements", response_model=list[AgreementSummaryOut])
def list_agreements(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[AgreementStatus] = Query(default=None, alias="status"),
    language: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_email = current_user.email.strip().lower()
    query = db.query(Agreement).filter(
        or_(
            Agreement.created_by_user_id == current_user.id,
            Agreement.customer_user_id == current_user.id,
            Agreement.provider_user_id == current_user.id,
            Agreement.customer_email == user_email,
            Agreement.provider_email == user_email,
        )
    )
    if status_filter:
        query = query.filter(Agreement.status == status_filter)
    if language:
        query = query.filter(Agreement.language == language)

    agreements = query.order_by(Agreement.updated_at.desc()).all()
    summaries = [serialize_summary(ag) for ag in agreements]

    if search and search.strip():
        q = search.strip().lower()
        summaries = [
            s
            for s in summaries
            if q in s.agreement_code.lower()
            or q in s.service_title.lower()
            or q in s.customer_name.lower()
            or q in s.provider_name.lower()
            or q in s.customer_email.lower()
            or q in s.provider_email.lower()
        ]
    return summaries


@router.post("/api/agreements", response_model=AgreementOut, status_code=status.HTTP_201_CREATED)
def create_agreement(
    payload: AgreementCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    customer_user = resolve_user_by_email(db, payload.customer_email)
    provider_user = resolve_user_by_email(db, payload.provider_email)

    initial_status = "awaiting_first_confirmation" if payload.send_for_confirmation else "draft"

    agreement = Agreement(
        agreement_code=generate_agreement_code(db),
        share_token=secrets.token_urlsafe(16),
        created_by_user_id=current_user.id,
        customer_user_id=customer_user.id if customer_user else None,
        customer_name=payload.customer_name.strip(),
        customer_email=payload.customer_email,
        provider_user_id=provider_user.id if provider_user else None,
        provider_name=payload.provider_name.strip(),
        provider_email=payload.provider_email,
        language=payload.language,
        status=initial_status,
        current_version=1,
        reviewed_acknowledged=payload.reviewed_acknowledged,
        extraction_mode=payload.extraction_mode,
    )
    db.add(agreement)
    db.flush()

    version = AgreementVersion(
        agreement_id=agreement.id,
        version_number=1,
        service_title=payload.service_title.strip(),
        amount_inr=payload.amount_inr,
        deadline_text=payload.deadline_text.strip() if payload.deadline_text else None,
        description=payload.description.strip(),
        responsibilities=(payload.responsibilities or "").strip(),
        raw_transcript=payload.raw_transcript.strip() if payload.raw_transcript else None,
        uncertain_fields_json=json.dumps(payload.uncertain_fields),
        edited_by_user_id=current_user.id,
        change_summary="Initial agreement created",
    )
    db.add(version)

    event_type = "sent_for_confirmation" if payload.send_for_confirmation else "created"
    event_detail = (
        "Agreement created and sent for independent two-party confirmation."
        if payload.send_for_confirmation
        else "Agreement saved as draft."
    )
    record_audit_event(db, agreement, current_user, event_type, event_detail)
    db.commit()
    db.refresh(agreement)
    return serialize_agreement(agreement, current_user)


@router.get("/api/agreements/{agreement_id}", response_model=AgreementOut)
def get_agreement(
    agreement_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    assert_agreement_access(agreement, current_user)
    return serialize_agreement(agreement, current_user)


@router.put("/api/agreements/{agreement_id}", response_model=AgreementOut)
def update_agreement(
    agreement_id: int,
    payload: AgreementUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    assert_agreement_access(agreement, current_user)

    customer_user = resolve_user_by_email(db, payload.customer_email)
    provider_user = resolve_user_by_email(db, payload.provider_email)

    agreement.customer_user_id = customer_user.id if customer_user else None
    agreement.customer_name = payload.customer_name.strip()
    agreement.customer_email = payload.customer_email
    agreement.provider_user_id = provider_user.id if provider_user else None
    agreement.provider_name = payload.provider_name.strip()
    agreement.provider_email = payload.provider_email
    agreement.language = payload.language
    agreement.reviewed_acknowledged = payload.reviewed_acknowledged
    agreement.updated_at = utcnow()

    latest_v = get_current_version_obj(agreement)

    if agreement.status == "draft":
        latest_v.service_title = payload.service_title.strip()
        latest_v.amount_inr = payload.amount_inr
        latest_v.deadline_text = payload.deadline_text.strip() if payload.deadline_text else None
        latest_v.description = payload.description.strip()
        latest_v.responsibilities = (payload.responsibilities or "").strip()
        latest_v.uncertain_fields_json = json.dumps([])
        latest_v.edited_by_user_id = current_user.id
        latest_v.change_summary = payload.change_summary or "Updated draft terms"
        record_audit_event(db, agreement, current_user, "edited", "Draft agreement updated.")
    else:
        # Editing any sent, confirmed, or correction-requested agreement creates a new version
        # and requires BOTH parties to confirm the new version again.
        new_version_num = agreement.current_version + 1
        was_confirmed = agreement.status == "confirmed_by_both"
        agreement.current_version = new_version_num
        agreement.status = "draft"
        agreement.correction_note = None
        agreement.correction_requested_by_user_id = None
        agreement.correction_requested_at = None

        new_version = AgreementVersion(
            agreement_id=agreement.id,
            version_number=new_version_num,
            service_title=payload.service_title.strip(),
            amount_inr=payload.amount_inr,
            deadline_text=payload.deadline_text.strip() if payload.deadline_text else None,
            description=payload.description.strip(),
            responsibilities=(payload.responsibilities or "").strip(),
            raw_transcript=latest_v.raw_transcript,
            uncertain_fields_json=json.dumps([]),
            edited_by_user_id=current_user.id,
            change_summary=payload.change_summary
            or (
                f"Revision v{new_version_num} after confirmed agreement edit (re-confirmation required)"
                if was_confirmed
                else f"Revision v{new_version_num}"
            ),
        )
        db.add(new_version)
        record_audit_event(
            db,
            agreement,
            current_user,
            "edited",
            f"Created Version {new_version_num}. Both parties must confirm this updated version.",
        )

    db.commit()
    db.refresh(agreement)
    return serialize_agreement(agreement, current_user)


@router.post("/api/agreements/{agreement_id}/send", response_model=AgreementOut)
def send_for_confirmation(
    agreement_id: int,
    payload: SendForConfirmationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    assert_agreement_access(agreement, current_user)

    if agreement.status not in {"draft", "correction_requested"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot send agreement for confirmation from status '{agreement.status}'.",
        )

    agreement.reviewed_acknowledged = payload.reviewed_acknowledged
    latest_v = get_current_version_obj(agreement)
    _validate_ready_for_confirmation(agreement, latest_v)

    agreement.status = "awaiting_first_confirmation"
    agreement.correction_note = None
    agreement.updated_at = utcnow()
    record_audit_event(
        db,
        agreement,
        current_user,
        "sent_for_confirmation",
        f"Version {agreement.current_version} sent for independent confirmation by Customer and Service Provider.",
    )
    db.commit()
    db.refresh(agreement)
    return serialize_agreement(agreement, current_user)


@router.post("/api/agreements/{agreement_id}/confirm", response_model=AgreementOut)
def confirm_agreement(
    agreement_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    role = get_user_role_on_agreement(agreement, current_user)
    if role not in {"customer", "provider"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the named Customer or Service Provider can confirm this agreement.",
        )

    if agreement.status not in {"awaiting_first_confirmation", "awaiting_second_confirmation"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Agreement cannot be confirmed while in status '{agreement.status}'.",
        )

    latest_v = get_current_version_obj(agreement)
    if latest_v.amount_inr is None or latest_v.amount_inr <= 0 or not latest_v.deadline_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Agreement is missing required amount or deadline details.",
        )

    v_confs = get_version_confirmations(agreement)
    if role in v_confs:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"You have already confirmed version {agreement.current_version} as {role}. Waiting for the other party.",
        )

    # Link user_id if it wasn't linked yet
    if role == "customer" and not agreement.customer_user_id:
        agreement.customer_user_id = current_user.id
    if role == "provider" and not agreement.provider_user_id:
        agreement.provider_user_id = current_user.id

    conf = Confirmation(
        agreement_id=agreement.id,
        version_number=agreement.current_version,
        party_role=role,
        user_id=current_user.id,
        user_name=current_user.full_name,
        user_email=current_user.email,
        confirmed_at=utcnow(),
    )
    db.add(conf)
    db.flush()

    other_role = "provider" if role == "customer" else "customer"
    if other_role in v_confs:
        agreement.status = "confirmed_by_both"
        detail = f"{role.title()} confirmed Version {agreement.current_version}. Both parties have now confirmed."
    else:
        agreement.status = "awaiting_second_confirmation"
        detail = f"{role.title()} confirmed Version {agreement.current_version}. Awaiting {other_role.title()} confirmation."

    agreement.updated_at = utcnow()
    record_audit_event(db, agreement, current_user, f"confirmed_{role}", detail)
    db.commit()
    db.refresh(agreement)
    return serialize_agreement(agreement, current_user)


@router.post("/api/agreements/{agreement_id}/request-correction", response_model=AgreementOut)
def request_correction(
    agreement_id: int,
    payload: CorrectionRequestPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    role = assert_agreement_access(agreement, current_user)

    if agreement.status == "draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Draft agreements can be edited directly without raising a correction request.",
        )

    agreement.status = "correction_requested"
    agreement.correction_note = payload.note.strip()
    agreement.correction_requested_by_user_id = current_user.id
    agreement.correction_requested_at = utcnow()
    agreement.updated_at = utcnow()

    record_audit_event(
        db,
        agreement,
        current_user,
        "correction_requested",
        f"Correction requested by {role}: {payload.note.strip()}",
    )
    db.commit()
    db.refresh(agreement)
    return serialize_agreement(agreement, current_user)


@router.get("/api/agreements/{agreement_id}/receipt", response_model=ReceiptOut)
def get_agreement_receipt(
    agreement_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    assert_agreement_access(agreement, current_user)
    return build_receipt(agreement)


@router.get("/api/agreements/{agreement_id}/receipt.pdf")
def download_agreement_receipt_pdf(
    agreement_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agreement = _load_agreement_or_404(db, agreement_id)
    assert_agreement_access(agreement, current_user)
    receipt = build_receipt(agreement)
    pdf_bytes = generate_receipt_pdf(receipt)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="VaaniProof-Receipt-{receipt.agreement_code}-v{receipt.version_number}.pdf"'
        },
    )


@router.get("/api/public/receipts/{share_token}", response_model=ReceiptOut)
def get_public_receipt(share_token: str, db: Session = Depends(get_db)):
    agreement = db.query(Agreement).filter(Agreement.share_token == share_token).first()
    if not agreement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shared receipt not found.")
    return build_receipt(agreement)


@router.get("/api/public/receipts/{share_token}/pdf")
def download_public_receipt_pdf(share_token: str, db: Session = Depends(get_db)):
    agreement = db.query(Agreement).filter(Agreement.share_token == share_token).first()
    if not agreement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shared receipt not found.")
    receipt = build_receipt(agreement)
    pdf_bytes = generate_receipt_pdf(receipt)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="VaaniProof-Receipt-{receipt.agreement_code}-v{receipt.version_number}.pdf"'
        },
    )

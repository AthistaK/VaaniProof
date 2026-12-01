from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(120), nullable=False)
    phone = Column(String(32), nullable=True)
    role_title = Column(String(80), nullable=False, default="Customer")
    password_hash = Column(String(255), nullable=False)
    is_demo = Column(Boolean, default=False, nullable=False)

    preferred_language = Column(String(8), default="en", nullable=False)
    accessibility_text_size = Column(String(16), default="normal", nullable=False)
    accessibility_high_contrast = Column(Boolean, default=False, nullable=False)
    accessibility_auto_read = Column(Boolean, default=False, nullable=False)
    notify_confirmations = Column(Boolean, default=True, nullable=False)
    notify_corrections = Column(Boolean, default=True, nullable=False)
    privacy_store_audio = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Agreement(Base):
    __tablename__ = "agreements"

    id = Column(Integer, primary_key=True, index=True)
    agreement_code = Column(String(32), unique=True, index=True, nullable=False)
    share_token = Column(String(64), unique=True, index=True, nullable=False)

    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    customer_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    customer_name = Column(String(120), nullable=False)
    customer_email = Column(String(255), index=True, nullable=False)

    provider_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    provider_name = Column(String(120), nullable=False)
    provider_email = Column(String(255), index=True, nullable=False)

    language = Column(String(8), default="en", nullable=False)
    status = Column(String(40), default="draft", index=True, nullable=False)
    current_version = Column(Integer, default=1, nullable=False)
    reviewed_acknowledged = Column(Boolean, default=False, nullable=False)
    extraction_mode = Column(String(40), default="manual", nullable=False)

    correction_note = Column(Text, nullable=True)
    correction_requested_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    correction_requested_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    versions = relationship(
        "AgreementVersion",
        back_populates="agreement",
        cascade="all, delete-orphan",
        order_by="AgreementVersion.version_number.desc()",
    )
    confirmations = relationship(
        "Confirmation",
        back_populates="agreement",
        cascade="all, delete-orphan",
        order_by="Confirmation.confirmed_at.asc()",
    )
    audit_events = relationship(
        "AuditEvent",
        back_populates="agreement",
        cascade="all, delete-orphan",
        order_by="AuditEvent.created_at.desc()",
    )


class AgreementVersion(Base):
    __tablename__ = "agreement_versions"
    __table_args__ = (
        UniqueConstraint("agreement_id", "version_number", name="uq_agreement_version"),
    )

    id = Column(Integer, primary_key=True, index=True)
    agreement_id = Column(Integer, ForeignKey("agreements.id", ondelete="CASCADE"), nullable=False)
    version_number = Column(Integer, nullable=False)

    service_title = Column(String(200), nullable=False)
    amount_inr = Column(Float, nullable=True)
    deadline_text = Column(String(160), nullable=True)
    description = Column(Text, nullable=False)
    responsibilities = Column(Text, nullable=True)
    raw_transcript = Column(Text, nullable=True)
    uncertain_fields_json = Column(Text, default="[]", nullable=False)

    edited_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    change_summary = Column(String(255), default="Initial version", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    agreement = relationship("Agreement", back_populates="versions")


class Confirmation(Base):
    __tablename__ = "confirmations"
    __table_args__ = (
        UniqueConstraint("agreement_id", "version_number", "party_role", name="uq_confirmation_party_version"),
    )

    id = Column(Integer, primary_key=True, index=True)
    agreement_id = Column(Integer, ForeignKey("agreements.id", ondelete="CASCADE"), nullable=False)
    version_number = Column(Integer, nullable=False)
    party_role = Column(String(24), nullable=False)  # "customer" or "provider"

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    user_name = Column(String(120), nullable=False)
    user_email = Column(String(255), nullable=False)
    confirmed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    agreement = relationship("Agreement", back_populates="confirmations")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(Integer, primary_key=True, index=True)
    agreement_id = Column(Integer, ForeignKey("agreements.id", ondelete="CASCADE"), nullable=False)
    actor_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    actor_name = Column(String(120), nullable=False)
    event_type = Column(String(64), nullable=False)
    version_number = Column(Integer, nullable=False, default=1)
    details = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    agreement = relationship("Agreement", back_populates="audit_events")

from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator


LanguageCode = Literal["en", "hi", "ta"]
AgreementStatus = Literal[
    "draft",
    "awaiting_first_confirmation",
    "awaiting_second_confirmation",
    "confirmed_by_both",
    "correction_requested",
]


class UserRegister(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=32)
    role_title: str = Field(default="Customer", max_length=80)
    preferred_language: LanguageCode = "en"

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please enter a valid email address")
        return cleaned

    @field_validator("full_name", "role_title")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class UserLogin(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class UserSettingsUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=32)
    role_title: Optional[str] = Field(default=None, max_length=80)
    preferred_language: Optional[LanguageCode] = None
    accessibility_text_size: Optional[Literal["normal", "large"]] = None
    accessibility_high_contrast: Optional[bool] = None
    accessibility_auto_read: Optional[bool] = None
    notify_confirmations: Optional[bool] = None
    notify_corrections: Optional[bool] = None
    privacy_store_audio: Optional[bool] = None


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    role_title: str
    is_demo: bool
    preferred_language: LanguageCode
    accessibility_text_size: str
    accessibility_high_contrast: bool
    accessibility_auto_read: bool
    notify_confirmations: bool
    notify_corrections: bool
    privacy_store_audio: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class DemoAccountInfo(BaseModel):
    email: str
    password: str
    full_name: str
    role_title: str
    preferred_language: LanguageCode
    description: str


class ExtractRequest(BaseModel):
    transcript: str = Field(..., min_length=3, max_length=4000)
    language: LanguageCode = "en"


class ExtractedAgreementFields(BaseModel):
    service_title: Optional[str] = None
    amount_inr: Optional[float] = None
    deadline_text: Optional[str] = None
    customer_name: Optional[str] = None
    provider_name: Optional[str] = None
    description: str
    responsibilities: str
    uncertain_fields: list[str] = Field(default_factory=list)
    field_notes: dict[str, str] = Field(default_factory=dict)
    extraction_mode: Literal["deterministic_fallback", "ai_llm"]
    engine_label: str
    disclaimer: str


class AgreementCreate(BaseModel):
    service_title: str = Field(..., min_length=2, max_length=200)
    amount_inr: Optional[float] = Field(default=None, gt=0, le=10000000)
    deadline_text: Optional[str] = Field(default=None, max_length=160)
    description: str = Field(..., min_length=5, max_length=4000)
    responsibilities: Optional[str] = Field(default="", max_length=2000)
    raw_transcript: Optional[str] = Field(default=None, max_length=4000)
    uncertain_fields: list[str] = Field(default_factory=list)
    extraction_mode: Literal["manual", "deterministic_fallback", "ai_llm"] = "manual"

    customer_name: str = Field(..., min_length=2, max_length=120)
    customer_email: str = Field(..., min_length=5, max_length=255)
    provider_name: str = Field(..., min_length=2, max_length=120)
    provider_email: str = Field(..., min_length=5, max_length=255)
    language: LanguageCode = "en"
    reviewed_acknowledged: bool = False
    send_for_confirmation: bool = False

    @field_validator("customer_email", "provider_email")
    @classmethod
    def clean_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Valid participant email is required")
        return cleaned

    @model_validator(mode="after")
    def validate_participants_and_send(self):
        if self.customer_email == self.provider_email:
            raise ValueError("Customer and Service Provider must be two different participants.")
        if self.send_for_confirmation:
            if not self.reviewed_acknowledged:
                raise ValueError("Please confirm that you have reviewed all agreement details before sending.")
            if self.amount_inr is None or self.amount_inr <= 0:
                raise ValueError("A valid agreed amount (₹) is required before sending for confirmation.")
            if not self.deadline_text or not self.deadline_text.strip():
                raise ValueError("A completion deadline is required before sending for confirmation.")
        return self


class AgreementUpdate(BaseModel):
    service_title: str = Field(..., min_length=2, max_length=200)
    amount_inr: Optional[float] = Field(default=None, gt=0, le=10000000)
    deadline_text: Optional[str] = Field(default=None, max_length=160)
    description: str = Field(..., min_length=5, max_length=4000)
    responsibilities: Optional[str] = Field(default="", max_length=2000)
    customer_name: str = Field(..., min_length=2, max_length=120)
    customer_email: str = Field(..., min_length=5, max_length=255)
    provider_name: str = Field(..., min_length=2, max_length=120)
    provider_email: str = Field(..., min_length=5, max_length=255)
    language: LanguageCode = "en"
    reviewed_acknowledged: bool = False
    change_summary: Optional[str] = Field(default=None, max_length=255)

    @field_validator("customer_email", "provider_email")
    @classmethod
    def clean_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Valid participant email is required")
        return cleaned

    @model_validator(mode="after")
    def validate_parties(self):
        if self.customer_email == self.provider_email:
            raise ValueError("Customer and Service Provider must be two different participants.")
        return self


class SendForConfirmationRequest(BaseModel):
    reviewed_acknowledged: bool = True


class CorrectionRequestPayload(BaseModel):
    note: str = Field(..., min_length=3, max_length=1000)


class ConfirmationOut(BaseModel):
    id: int
    version_number: int
    party_role: Literal["customer", "provider"]
    user_id: int
    user_name: str
    user_email: str
    confirmed_at: datetime

    model_config = {"from_attributes": True}


class AgreementVersionOut(BaseModel):
    id: int
    version_number: int
    service_title: str
    amount_inr: Optional[float]
    deadline_text: Optional[str]
    description: str
    responsibilities: Optional[str]
    raw_transcript: Optional[str]
    uncertain_fields: list[str]
    edited_by_user_id: int
    change_summary: str
    created_at: datetime


class AuditEventOut(BaseModel):
    id: int
    actor_name: str
    event_type: str
    version_number: int
    details: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AgreementOut(BaseModel):
    id: int
    agreement_code: str
    share_token: str
    created_by_user_id: int
    customer_user_id: Optional[int]
    customer_name: str
    customer_email: str
    provider_user_id: Optional[int]
    provider_name: str
    provider_email: str
    language: LanguageCode
    status: AgreementStatus
    current_version: int
    reviewed_acknowledged: bool
    extraction_mode: str
    correction_note: Optional[str]
    correction_requested_by_user_id: Optional[int]
    correction_requested_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    current_user_role: Optional[Literal["customer", "provider"]] = None
    can_current_user_confirm: bool = False
    customer_confirmed_current_version: bool = False
    provider_confirmed_current_version: bool = False

    latest_version: AgreementVersionOut
    versions: list[AgreementVersionOut] = Field(default_factory=list)
    confirmations: list[ConfirmationOut] = Field(default_factory=list)
    audit_events: list[AuditEventOut] = Field(default_factory=list)


class AgreementSummaryOut(BaseModel):
    id: int
    agreement_code: str
    share_token: str
    service_title: str
    amount_inr: Optional[float]
    deadline_text: Optional[str]
    customer_name: str
    customer_email: str
    provider_name: str
    provider_email: str
    language: LanguageCode
    status: AgreementStatus
    current_version: int
    customer_confirmed_current_version: bool
    provider_confirmed_current_version: bool
    updated_at: datetime
    created_at: datetime


class ReceiptOut(BaseModel):
    agreement_code: str
    share_token: str
    status: AgreementStatus
    verification_status_label: str
    service_title: str
    description: str
    responsibilities: str
    amount_inr: float
    deadline_text: str
    language: LanguageCode
    version_number: int
    customer_name: str
    customer_email: str
    customer_confirmed_at: datetime
    provider_name: str
    provider_email: str
    provider_confirmed_at: datetime
    created_at: datetime
    legal_disclaimer: str

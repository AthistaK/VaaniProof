from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.models import User
from app.schemas import ExtractRequest, ExtractedAgreementFields
from app.services.extractor import extract_agreement_terms

router = APIRouter(prefix="/api/extract", tags=["Voice & AI Extraction"])


@router.post("", response_model=ExtractedAgreementFields)
async def extract_terms(
    payload: ExtractRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Extract structured agreement terms from a spoken transcript (English, Hindi, Tamil).
    Uses configured AI LLM if available, otherwise falls back to deterministic local extraction.
    Never invents missing fields.
    """
    return await extract_agreement_terms(payload.transcript, payload.language)

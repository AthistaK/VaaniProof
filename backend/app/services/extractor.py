import json
import re
from typing import Optional

import httpx

from app.config import settings
from app.schemas import ExtractedAgreementFields, LanguageCode


EXTRACTION_DISCLAIMER = (
    "Never invent missing details. Fields highlighted as uncertain or blank were not "
    "clearly specified in the spoken text and must be verified by you before confirmation."
)

SERVICE_PATTERNS: list[tuple[str, str]] = [
    (r"(?:water\s*pump|motor\s*pump|borewell\s*pump|पानी\s*की\s*मोटर|पंप|தண்ணீர்\s*பம்ப்|மோட்டார்)", "Water pump repair"),
    (r"(?:electrical|electrician|wiring|switch\s*board|fan\s*repair|short\s*circuit|बिजली|इलेक्ट्रीशियन|वायरिंग|மின்சார|எலக்ட்ரீஷியன்|வயரிங்)", "Electrical repair"),
    (r"(?:plumb|pipe\s*leak|tap\s*repair|sink|bathroom\s*leak|नल|पाइप|प्लंबर|குழாய்|பிளம்பர்)", "Plumbing repair"),
    (r"(?:ac\s*repair|air\s*conditioner|ac\s*service|एसी|ஏசி)", "AC servicing & repair"),
    (r"(?:carpent|door\s*repair|cupboard|furniture|बढ़ई|दरवाजा|தச்சர்|மரவேலை)", "Carpentry work"),
    (r"(?:paint|whitewash|wall\s*paint|पेंट|रंगाई|பெயிண்ட்)", "Painting service"),
    (r"(?:mechanic|bike\s*repair|scooter|car\s*service|मैकेनिक|बाइक|மெக்கானிக்|பைக்)", "Vehicle mechanic service"),
    (r"(?:clean|housekeeping|maid|domestic|सफाई|झाड़ू|सुबह\s*का\s*काम|சுத்தம்|வீட்டு\s*வேலை)", "Domestic & cleaning service"),
    (r"(?:tailor|stitch|blouse|सिलाई|தையல்)", "Tailoring service"),
    (r"(?:website|web\s*design|logo|freelance|software|app\s*design|वेबसाइट|डिजाइन)", "Freelance design & development"),
]

DAY_MAP = {
    "monday": "Monday",
    "tuesday": "Tuesday",
    "wednesday": "Wednesday",
    "thursday": "Thursday",
    "friday": "Friday",
    "saturday": "Saturday",
    "sunday": "Sunday",
    "today": "Today",
    "tomorrow": "Tomorrow",
    "सोमवार": "Monday (सोमवार)",
    "मंगलवार": "Tuesday (मंगलवार)",
    "बुधवार": "Wednesday (बुधवार)",
    "गुरुवार": "Thursday (गुरुवार)",
    "शुक्रवार": "Friday (शुक्रवार)",
    "शनिवार": "Saturday (शनिवार)",
    "रविवार": "Sunday (रविवार)",
    "कल": "Tomorrow (कल)",
    "आज": "Today (आज)",
    "परसों": "Day after tomorrow (परसों)",
    "shukravar": "Friday",
    "somvar": "Monday",
    "mangalvar": "Tuesday",
    "budhvar": "Wednesday",
    "guruvar": "Thursday",
    "shanivar": "Saturday",
    "ravivar": "Sunday",
    "திங்கள்": "Monday (திங்கள்)",
    "திங்கட்கிழமை": "Monday (திங்கட்கிழமை)",
    "செவ்வாய்": "Tuesday (செவ்வாய்)",
    "புதன்": "Wednesday (புதன்)",
    "வியாழன்": "Thursday (வியாழன்)",
    "வெள்ளி": "Friday (வெள்ளி)",
    "வெள்ளிக்கிழமை": "Friday (வெள்ளிக்கிழமை)",
    "சனி": "Saturday (சனி)",
    "ஞாயிறு": "Sunday (ஞாயிறு)",
    "நாளை": "Tomorrow (நாளை)",
    "இன்று": "Today (இன்று)",
    "velli": "Friday",
    "naalai": "Tomorrow",
}


def _extract_amount(text: str) -> Optional[float]:
    patterns = [
        r"(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)",
        r"([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:rupees|rupee|rs\.?|inr|रुपये|रुपए|रुपया|rupaye|ரூபாய்|ரூ|rubai)",
        r"(?:for|at|amount|price|cost|charge|fee|के लिए|பணம்)\s*(?:₹|rs\.?)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            raw_num = match.group(1).replace(",", "")
            try:
                value = float(raw_num)
                if value > 0:
                    return value
            except ValueError:
                continue
    return None


def _extract_deadline(text: str) -> Optional[str]:
    # Check explicit phrase patterns first
    phrase_patterns = [
        r"\b(?:by|before|on|until|till)\s+((?:next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)(?:\s+(?:morning|afternoon|evening|night))?)\b",
        r"\bwithin\s+(\d+\s+(?:hour|hours|day|days|week|weeks))\b",
        r"\bby\s+(\d{1,2}(?:st|nd|rd|th)?\s+[a-zA-Z]+(?:\s+\d{4})?)\b",
        r"\bby\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm))\b",
        r"(सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार|कल|आज|परसों)(?:\s*(?:तक|शाम|सुबह))?",
        r"(திங்கள்|திங்கட்கிழமை|செவ்வாய்|புதன்|வியாழன்|வெள்ளி|வெள்ளிக்கிழமை|சனி|ஞாயிறு|நாளை|இன்று)(?:\s*(?:க்குள்|மாலை|காலை))?",
    ]
    for pattern in phrase_patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            captured = match.group(1).strip()
            lowered = captured.lower()
            for key, normalized in DAY_MAP.items():
                if lowered == key.lower():
                    return normalized
            return captured[:1].upper() + captured[1:]

    # Direct single keyword fallback
    lowered_full = text.lower()
    for key, normalized in DAY_MAP.items():
        if re.search(rf"(?<!\w){re.escape(key.lower())}(?!\w)", lowered_full) or key in text:
            return normalized
    return None


def _extract_service_title(text: str) -> Optional[str]:
    for pattern, label in SERVICE_PATTERNS:
        if re.search(pattern, text, flags=re.IGNORECASE):
            return label

    # Heuristic clause extraction: remove money and deadline fragments
    cleaned = re.sub(r"(?:₹|rs\.?|inr)\s*[0-9,]+(?:\.[0-9]+)?", "", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"[0-9,]+\s*(?:rupees|rupee|rs\.?|रुपये|ரூபாய்)", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(
        r"\b(?:and\s+)?(?:complete|finish|deliver|do)\s+(?:it|this|the\s+work)?\s*(?:by|before|within)\s+[^.,;]+",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\b(?:please|kindly|i\s+need|we\s+agreed\s+(?:to|on)|can\s+you)\b", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" .,;:-")
    if len(cleaned) >= 4:
        words = cleaned.split()[:8]
        title = " ".join(words)
        return title[:1].upper() + title[1:]
    return None


def _extract_named_participants(text: str) -> tuple[Optional[str], Optional[str]]:
    provider_name = None
    customer_name = None

    provider_match = re.search(
        r"(?:provider|electrician|plumber|mechanic|worker|carpenter|painter|freelancer|with)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)",
        text,
    )
    if provider_match:
        candidate = provider_match.group(1).strip()
        if candidate.lower() not in {"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"}:
            provider_name = candidate

    customer_match = re.search(
        r"(?:customer|client|for\s+mr\.?|for\s+ms\.?|for\s+mrs\.?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)",
        text,
    )
    if customer_match:
        candidate = customer_match.group(1).strip()
        if candidate.lower() not in {"monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"}:
            customer_name = candidate

    return customer_name, provider_name


def _deterministic_extract(transcript: str, language: LanguageCode) -> ExtractedAgreementFields:
    clean_text = re.sub(r"\s+", " ", transcript).strip()
    service_title = _extract_service_title(clean_text)
    amount_inr = _extract_amount(clean_text)
    deadline_text = _extract_deadline(clean_text)
    customer_name, provider_name = _extract_named_participants(clean_text)

    uncertain_fields: list[str] = []
    field_notes: dict[str, str] = {}

    if not service_title:
        uncertain_fields.append("service_title")
        field_notes["service_title"] = "Could not clearly detect service title from transcript. Please enter manually."
    if amount_inr is None:
        uncertain_fields.append("amount_inr")
        field_notes["amount_inr"] = "No monetary amount (₹) detected in transcript. Do not assume price — enter exact agreed amount."
    if not deadline_text:
        uncertain_fields.append("deadline_text")
        field_notes["deadline_text"] = "No completion date or deadline detected. Confirm timeline with the other party."
    if not customer_name:
        uncertain_fields.append("customer_name")
        field_notes["customer_name"] = "Customer name was not explicitly spoken. Confirm customer details below."
    if not provider_name:
        uncertain_fields.append("provider_name")
        field_notes["provider_name"] = "Service provider name was not explicitly spoken. Confirm provider details below."

    # Check if responsibilities / materials were explicitly mentioned
    mentions_scope = bool(
        re.search(r"(?:material|parts|spare|warranty|include|exclude|advance|tools|सामान|பொருட்கள்)", clean_text, re.IGNORECASE)
    )
    if mentions_scope:
        responsibilities = (
            "As stated in spoken terms: verify parts/materials and payment timing directly in the clause above."
        )
    else:
        responsibilities = ""
        uncertain_fields.append("responsibilities")
        field_notes["responsibilities"] = "Materials, spare parts, and payment schedule were not specified in speech. Add if applicable."

    description = clean_text
    if service_title and amount_inr is not None and deadline_text:
        description = (
            f"{service_title} agreed for ₹{amount_inr:,.0f} with expected completion by {deadline_text}. "
            f"Original spoken statement: \"{clean_text}\""
        )

    return ExtractedAgreementFields(
        service_title=service_title,
        amount_inr=amount_inr,
        deadline_text=deadline_text,
        customer_name=customer_name,
        provider_name=provider_name,
        description=description,
        responsibilities=responsibilities,
        uncertain_fields=uncertain_fields,
        field_notes=field_notes,
        extraction_mode="deterministic_fallback",
        engine_label="Local Rule-Based Multilingual Engine (Demo / Offline Mode)",
        disclaimer=EXTRACTION_DISCLAIMER,
    )


async def _call_openai_extraction(transcript: str, language: LanguageCode) -> Optional[ExtractedAgreementFields]:
    system_prompt = (
        "You extract structured service agreement terms from Indian multilingual spoken transcripts (English, Hindi, Tamil). "
        "STRICT RULES: Never invent missing details. If a field (amount_inr, deadline_text, customer_name, provider_name, "
        "responsibilities) is not explicitly stated, set it to null (or empty string for responsibilities) and include its "
        "field name in uncertain_fields. Return valid JSON only with keys: service_title, amount_inr, deadline_text, "
        "customer_name, provider_name, description, responsibilities, uncertain_fields, field_notes."
    )
    payload = {
        "model": settings.openai_model,
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Language: {language}\nTranscript: {transcript}"},
        ],
    }
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            raw = data["choices"][0]["message"]["content"]
            parsed = json.loads(raw)
            return ExtractedAgreementFields(
                service_title=parsed.get("service_title"),
                amount_inr=parsed.get("amount_inr"),
                deadline_text=parsed.get("deadline_text"),
                customer_name=parsed.get("customer_name"),
                provider_name=parsed.get("provider_name"),
                description=parsed.get("description") or transcript,
                responsibilities=parsed.get("responsibilities") or "",
                uncertain_fields=parsed.get("uncertain_fields") or [],
                field_notes=parsed.get("field_notes") or {},
                extraction_mode="ai_llm",
                engine_label=f"AI Extraction ({settings.openai_model})",
                disclaimer=EXTRACTION_DISCLAIMER,
            )
    except Exception:
        return None


async def _call_gemini_extraction(transcript: str, language: LanguageCode) -> Optional[ExtractedAgreementFields]:
    prompt = (
        "Extract structured service agreement terms from this spoken transcript (English, Hindi, or Tamil). "
        "Never invent missing details. Set missing fields to null and list them in uncertain_fields. "
        "Return strict JSON with keys: service_title, amount_inr (number or null), deadline_text, "
        "customer_name, provider_name, description, responsibilities, uncertain_fields (array), field_notes (object).\n"
        f"Language: {language}\nTranscript: {transcript}"
    )
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
    }
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            raw = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw)
            return ExtractedAgreementFields(
                service_title=parsed.get("service_title"),
                amount_inr=parsed.get("amount_inr"),
                deadline_text=parsed.get("deadline_text"),
                customer_name=parsed.get("customer_name"),
                provider_name=parsed.get("provider_name"),
                description=parsed.get("description") or transcript,
                responsibilities=parsed.get("responsibilities") or "",
                uncertain_fields=parsed.get("uncertain_fields") or [],
                field_notes=parsed.get("field_notes") or {},
                extraction_mode="ai_llm",
                engine_label=f"AI Extraction ({settings.gemini_model})",
                disclaimer=EXTRACTION_DISCLAIMER,
            )
    except Exception:
        return None


async def extract_agreement_terms(transcript: str, language: LanguageCode) -> ExtractedAgreementFields:
    provider = settings.active_ai_provider
    if provider == "openai":
        ai_result = await _call_openai_extraction(transcript, language)
        if ai_result is not None:
            return ai_result
    elif provider == "gemini":
        ai_result = await _call_gemini_extraction(transcript, language)
        if ai_result is not None:
            return ai_result

    return _deterministic_extract(transcript, language)

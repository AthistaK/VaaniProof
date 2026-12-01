from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import database
from app.config import settings
from app.routers import agreements, auth, extraction
from app.seed import seed_initial_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    database.init_db()
    db = database.SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="VaaniProof API",
    description=(
        "Multilingual, voice-first mutual agreement platform for India. "
        "Supports English, Hindi, and Tamil extraction, versioned editing, "
        "independent two-party confirmation, and verifiable digital receipts."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(extraction.router)
app.include_router(agreements.router)


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "service": "VaaniProof API",
        "ai_mode": "ai_llm" if settings.active_ai_provider != "none" else "deterministic_fallback",
        "ai_provider": settings.active_ai_provider,
    }

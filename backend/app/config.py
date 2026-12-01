from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    vaaniproof_secret_key: str = "vaaniproof-dev-only-secret-key-change-in-production"
    access_token_expire_minutes: int = 1440
    database_url: str = "sqlite:///./vaaniproof.db"
    cors_origins: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000"

    ai_provider: str = "none"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def active_ai_provider(self) -> str:
        provider = (self.ai_provider or "none").strip().lower()
        if provider == "openai" and self.openai_api_key.strip():
            return "openai"
        if provider == "gemini" and self.gemini_api_key.strip():
            return "gemini"
        if self.openai_api_key.strip():
            return "openai"
        if self.gemini_api_key.strip():
            return "gemini"
        return "none"


settings = Settings()

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_env: str = "development"
    app_name: str = "MediCore"
    api_base_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:3000"
    log_level: str = "info"

    # Supabase
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    database_url: str

    # OpenAI
    openai_api_key: str

    # Redis
    redis_url: str = "redis://localhost:6379"

    # AWS S3
    aws_s3_bucket: str = "medicore-reports"
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_region: str = "ap-south-1"

    # Twilio
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""

    # AWS SES
    ses_from_email: str = "alerts@medicore.aiwithdhruv.com"

    # Security
    encryption_key: str
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expiration_minutes: int = 60

    # AI Config
    ai_default_model: str = "gpt-4o"
    ai_classification_model: str = "claude-3-haiku-20240307"
    ai_confidence_threshold: float = 0.6
    ai_max_tokens: int = 2000

    # Audit
    audit_log_enabled: bool = True

    model_config = {"env_file": ".env", "extra": "ignore"}

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()

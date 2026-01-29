from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    """Application settings."""

    # Server Configuration
    host: str = "0.0.0.0"
    port: int = 8000
    environment: str = "development"
    debug: bool = True

    # OpenAI Configuration (optional, not used in current setup)
    openai_api_key: Optional[str] = None
    openai_api_base: Optional[str] = "https://api.openai.com/v1"
    openai_model: str = "gpt-4"
    openai_temperature: float = 0.7
    openai_max_tokens: int = 2000

    # Qianfan (Ernie) Configuration - OpenAI Compatible
    qianfan_api_key: str
    qianfan_base_url: str = "https://qianfan.baidubce.com/v2"
    qianfan_model: str = "ernie-x1-turbo-32k"
    qianfan_temperature: float = 0.7
    qianfan_max_tokens: int = 2000

    # Redis Configuration
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_password: Optional[str] = None
    redis_db: int = 0

    # PostgreSQL Configuration
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "aisp_db"
    db_user: str = "postgres"
    db_password: str

    # LangChain Configuration
    langchain_tracing_v2: bool = False
    langchain_api_key: Optional[str] = None
    langchain_project: str = "aisp"

    # Logging
    log_level: str = "INFO"
    log_format: str = "json"

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()

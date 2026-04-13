from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    # Obsidian
    obsidian_rest_url: str = "http://127.0.0.1:27124"
    obsidian_rest_api_key: str = ""
    vault_path: str = "./sample_vault"

    # Exchange Rate
    exchange_rate_api_key: str = ""
    base_currency: str = "EUR"

    # AI
    ai_provider: str = "ollama"  # "gemini" or "ollama"
    gemini_api_key: str = ""
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen3:8b"

    # Server
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000

    @property
    def vault_properties_path(self) -> Path:
        return Path(self.vault_path) / "Properties"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


settings = Settings()

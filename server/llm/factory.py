from config import settings
from .base import LLM


def get_llm() -> LLM:
    provider = settings.llm_provider.lower()
    if provider == "ollama":
        from .ollama import OllamaLLM
        return OllamaLLM(settings.ollama_host, settings.ollama_model)
    raise ValueError(f"Unknown LLM_PROVIDER: {settings.llm_provider}")
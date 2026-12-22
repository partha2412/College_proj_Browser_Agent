import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    llm_provider: str = os.getenv("LLM_PROVIDER", "ollama")
    ollama_host: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "llama3.1:8b")
    max_steps: int = int(os.getenv("MAX_STEPS", "15"))
    tool_timeout: float = float(os.getenv("TOOL_TIMEOUT", "20"))
    max_tool_output_chars: int = int(os.getenv("MAX_TOOL_OUTPUT_CHARS", "6000"))
    max_history_messages: int = int(os.getenv("MAX_HISTORY_MESSAGES", "40"))


settings = Settings()
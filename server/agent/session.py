from config import settings
from llm.base import Message


class SessionStore:
    """In-memory conversation history per session id."""

    def __init__(self) -> None:
        self._sessions: dict[str, list[Message]] = {}

    def get(self, session_id: str) -> list[Message]:
        return self._sessions.setdefault(session_id, [])

    def trim(self, session_id: str) -> None:
        msgs = self._sessions.get(session_id, [])
        limit = settings.max_history_messages
        if len(msgs) <= limit:
            return
        msgs = msgs[-limit:]
        # never start history on an orphaned tool result / assistant tool call
        while msgs and msgs[0]["role"] != "user":
            msgs.pop(0)
        self._sessions[session_id] = msgs

    def clear(self, session_id: str) -> None:
        self._sessions.pop(session_id, None)


sessions = SessionStore()
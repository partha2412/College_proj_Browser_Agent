from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

from bridge.types import ToolSpec

# Normalized message format used everywhere inside the agent:
#   {"role": "system"|"user", "content": str}
#   {"role": "assistant", "content": str, "tool_calls": [ToolCall-dict, ...]}
#   {"role": "tool", "tool_call_id": str, "name": str, "content": str}
Message = dict[str, Any]


@dataclass
class ToolCall:
    id: str
    name: str
    arguments: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return {"id": self.id, "name": self.name, "arguments": self.arguments}


@dataclass
class LLMResponse:
    content: str = ""
    tool_calls: list[ToolCall] = field(default_factory=list)


class LLM(ABC):
    @abstractmethod
    async def chat(self, messages: list[Message], tools: list[ToolSpec]) -> LLMResponse:
        """Send normalized messages + tool specs, return normalized response."""
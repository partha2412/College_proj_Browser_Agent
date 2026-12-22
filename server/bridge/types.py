from dataclasses import dataclass, field
from typing import Any


class ToolError(Exception):
    """Raised when a browser tool fails or cannot be reached."""


@dataclass
class ToolSpec:
    name: str
    description: str = ""
    input_schema: dict[str, Any] = field(
        default_factory=lambda: {"type": "object", "properties": {}}
    )

    @classmethod
    def from_extension(cls, data: dict[str, Any]) -> "ToolSpec":
        schema = data.get("inputSchema") or {"type": "object", "properties": {}}
        schema.setdefault("type", "object")
        schema.setdefault("properties", {})
        return cls(
            name=data["name"],
            description=data.get("description", ""),
            input_schema=schema,
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "inputSchema": self.input_schema,
        }
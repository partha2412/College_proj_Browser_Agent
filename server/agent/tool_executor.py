import json
from dataclasses import dataclass
from typing import Any

from bridge.browser_bridge import BrowserBridge
from bridge.types import ToolError
from config import settings
from llm.base import ToolCall


@dataclass
class ToolResult:
    content: str
    is_error: bool = False


class ToolExecutor:
    def __init__(self, bridge: BrowserBridge) -> None:
        self.bridge = bridge

    def _validate(self, call: ToolCall) -> str | None:
        spec = self.bridge.tools.get(call.name)
        if spec is None:
            available = ", ".join(self.bridge.tools) or "none"
            return f"Unknown tool '{call.name}'. Available tools: {available}"

        schema = spec.input_schema
        props = schema.get("properties", {})
        missing = [r for r in schema.get("required", []) if r not in call.arguments]
        if missing:
            return f"Missing required argument(s) for '{call.name}': {', '.join(missing)}"

        for key, val in call.arguments.items():
            enum = props.get(key, {}).get("enum")
            if enum and val not in enum:
                return f"Invalid value for '{key}': {val!r}. Allowed: {enum}"
        return None

    @staticmethod
    def _stringify(result: Any) -> str:
        if result is None:
            return "OK (no output)"
        if isinstance(result, str):
            text = result
        else:
            try:
                text = json.dumps(result, ensure_ascii=False)
            except TypeError:
                text = str(result)
        limit = settings.max_tool_output_chars
        if len(text) > limit:
            text = text[:limit] + f"... [truncated {len(text) - limit} chars]"
        return text

    async def execute(self, call: ToolCall) -> ToolResult:
        problem = self._validate(call)
        if problem:
            return ToolResult(problem, is_error=True)
        try:
            result = await self.bridge.call(call.name, call.arguments, settings.tool_timeout)
            return ToolResult(self._stringify(result))
        except ToolError as err:
            return ToolResult(f"Tool error: {err}", is_error=True)
        except Exception as err:
            return ToolResult(f"Unexpected error: {err}", is_error=True)
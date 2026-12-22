import json
import uuid
from typing import Any

import httpx

from bridge.types import ToolSpec
from .base import LLM, LLMResponse, Message, ToolCall


class OllamaLLM(LLM):
    def __init__(self, host: str, model: str) -> None:
        host = host.strip().rstrip("/")
        if not host.startswith(("http://", "https://")):
            host = f"http://{host}"
        host = host.replace("://0.0.0.0", "://localhost")
        # add the default port if none was given
        hostport = host.split("://", 1)[1]
        if ":" not in hostport:
            host = f"{host}:11434"
        self.host = host
        self.model = model

    @staticmethod
    def _tools(tools: list[ToolSpec]) -> list[dict[str, Any]]:
        return [
            {
                "type": "function",
                "function": {
                    "name": t.name,
                    "description": t.description,
                    "parameters": t.input_schema,
                },
            }
            for t in tools
        ]

    @staticmethod
    def _messages(messages: list[Message]) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        for m in messages:
            role = m["role"]
            if role == "assistant":
                msg: dict[str, Any] = {"role": "assistant", "content": m.get("content", "")}
                if m.get("tool_calls"):
                    msg["tool_calls"] = [
                        {"function": {"name": tc["name"], "arguments": tc["arguments"]}}
                        for tc in m["tool_calls"]
                    ]
                out.append(msg)
            elif role == "tool":
                out.append({"role": "tool", "tool_name": m["name"], "content": m["content"]})
            else:
                out.append({"role": role, "content": m["content"]})
        return out

    async def chat(self, messages: list[Message], tools: list[ToolSpec]) -> LLMResponse:
        payload: dict[str, Any] = {
            "model": self.model,
            "messages": self._messages(messages),
            "stream": False,
        }
        if tools:
            payload["tools"] = self._tools(tools)

        async with httpx.AsyncClient(timeout=180) as client:
            resp = await client.post(f"{self.host}/api/chat", json=payload)
            resp.raise_for_status()
            data = resp.json()

        msg = data.get("message", {})
        calls: list[ToolCall] = []
        for tc in msg.get("tool_calls") or []:
            fn = tc.get("function", {})
            args = fn.get("arguments") or {}
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except json.JSONDecodeError:
                    args = {}
            calls.append(ToolCall(id=str(uuid.uuid4()), name=fn.get("name", ""), arguments=args))
        return LLMResponse(content=msg.get("content", "") or "", tool_calls=calls)
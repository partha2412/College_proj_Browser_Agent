import json
from typing import Any, AsyncIterator

from bridge.browser_bridge import BrowserBridge
from config import settings
from llm.base import LLM
from .prompts import build_system_prompt
from .session import SessionStore
from .tool_executor import ToolExecutor

Event = dict[str, Any]


class Agent:
    def __init__(self, llm: LLM, bridge: BrowserBridge, sessions: SessionStore) -> None:
        self.llm = llm
        self.bridge = bridge
        self.sessions = sessions
        self.executor = ToolExecutor(bridge)

    async def run(self, task: str, session_id: str = "default") -> AsyncIterator[Event]:
        if not self.bridge.connected:
            yield {"type": "error", "message": "Browser extension is not connected"}
            return

        history = self.sessions.get(session_id)
        history.append({"role": "user", "content": task})

        last_call_sig: str | None = None
        repeat_count = 0

        for step in range(1, settings.max_steps + 1):
            # rebuilt every step so registry changes are picked up dynamically
            tools = self.bridge.list_tools()
            messages = [{"role": "system", "content": build_system_prompt(tools)}, *history]

            try:
                response = await self.llm.chat(messages, tools)
            except Exception as err:
                yield {"type": "error", "message": f"LLM error: {err}"}
                return

            history.append(
                {
                    "role": "assistant",
                    "content": response.content,
                    "tool_calls": [tc.to_dict() for tc in response.tool_calls],
                }
            )

            if response.content:
                yield {"type": "thought", "step": step, "content": response.content}

            if not response.tool_calls:
                self.sessions.trim(session_id)
                yield {"type": "final", "content": response.content}
                return

            for call in response.tool_calls:
                yield {"type": "tool_call", "step": step, "id": call.id,
                       "name": call.name, "arguments": call.arguments}

                # loop guard: same call 3x in a row
                sig = f"{call.name}:{json.dumps(call.arguments, sort_keys=True, default=str)}"
                repeat_count = repeat_count + 1 if sig == last_call_sig else 1
                last_call_sig = sig

                if repeat_count >= 3:
                    content = ("You have made this exact call 3 times in a row. "
                               "Try a different approach or give your final answer.")
                    is_error = True
                else:
                    result = await self.executor.execute(call)
                    content, is_error = result.content, result.is_error

                history.append(
                    {"role": "tool", "tool_call_id": call.id, "name": call.name, "content": content}
                )
                yield {"type": "tool_result", "step": step, "id": call.id,
                       "name": call.name, "is_error": is_error, "content": content}

        self.sessions.trim(session_id)
        yield {"type": "error", "message": f"Stopped: reached max steps ({settings.max_steps})"}

    async def run_to_completion(self, task: str, session_id: str = "default") -> dict[str, Any]:
        events: list[Event] = []
        async for ev in self.run(task, session_id):
            events.append(ev)
        last = events[-1] if events else {"type": "error", "message": "No output"}
        return {
            "success": last["type"] == "final",
            "answer": last.get("content") if last["type"] == "final" else None,
            "error": last.get("message") if last["type"] == "error" else None,
            "steps": events,
        }
from bridge.types import ToolSpec

BASE_PROMPT = """You are a browser automation agent. You control the user's real web browser \
through the tools listed below and complete the user's task step by step.

Rules:
- Work in small steps. Call tools to observe the page before acting on it; never guess selectors, \
element ids, URLs or page content.
- After an action that changes the page (click, navigate, type, submit), observe again to confirm it worked.
- If a tool returns an error, read it, adjust your arguments or approach, and retry differently. \
Do not repeat the exact same failing call.
- Only use the tools listed. Pass arguments exactly as their schemas define.
- Do not perform destructive or irreversible actions (sending, deleting, purchasing, submitting forms) \
unless the user's task clearly asks for it.
- When the task is complete, or cannot be completed, reply with a short plain-text final answer \
and do NOT call any tool."""


def _describe_tool(t: ToolSpec) -> str:
    props = t.input_schema.get("properties", {})
    required = set(t.input_schema.get("required", []))
    params = ", ".join(
        f"{name}{'*' if name in required else ''}: {p.get('type', 'any')}"
        for name, p in props.items()
    )
    desc = (t.description or "").strip().split("\n")[0]
    return f"- {t.name}({params}) — {desc}"


def build_system_prompt(tools: list[ToolSpec]) -> str:
    if not tools:
        return BASE_PROMPT + "\n\nNo browser tools are currently available."
    listing = "\n".join(_describe_tool(t) for t in tools)
    return f"{BASE_PROMPT}\n\nAvailable tools (* = required argument):\n{listing}"
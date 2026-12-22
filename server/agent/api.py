import json
from typing import Any

from fastapi import APIRouter, Body
from fastapi.responses import StreamingResponse

from bridge.browser_bridge import bridge
from llm.factory import get_llm
from .loop import Agent
from .session import sessions

router = APIRouter()
agent = Agent(get_llm(), bridge, sessions)


@router.post("/agent/run")
async def run_agent(task: str = Body(...), session_id: str = Body("default")):
    return await agent.run_to_completion(task, session_id)


@router.post("/agent/stream")
async def stream_agent(task: str = Body(...), session_id: str = Body("default")):
    async def gen():
        async for ev in agent.run(task, session_id):
            yield f"data: {json.dumps(ev, ensure_ascii=False)}\n\n"
    return StreamingResponse(gen(), media_type="text/event-stream")


@router.post("/agent/reset")
async def reset(session_id: str = Body("default", embed=True)):
    sessions.clear(session_id)
    return {"success": True}


@router.post("/execute")  # manual tool execution, same as your old backend
async def execute_tool(name: str = Body(...), args: dict[str, Any] = Body(default={})):
    from bridge.types import ToolError
    from fastapi import HTTPException
    try:
        return {"success": True, "tool": name, "result": await bridge.call(name, args)}
    except ToolError as err:
        raise HTTPException(status_code=500, detail=str(err))


@router.get("/tools")
async def list_tools():
    return [t.to_dict() for t in bridge.list_tools()]


@router.get("/status")
async def status():
    return {"connection": bridge.connected, "registered_tools": len(bridge.tools)}
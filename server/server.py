import asyncio
import inspect
import uuid
from typing import Annotated, Any, Literal, Optional
from fastapi import Body, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastmcp import FastMCP
from pydantic import Field

mcp = FastMCP("Browser Agent")
app_registry: dict[str, dict[str, Any]] = {}
browser_connection: WebSocket | None = None
pending: dict[str, asyncio.Future[dict[str, Any]]] = {}


def get_python_type(prop: dict[str, Any]) -> Any:
    if "enum" in prop:
        return Literal[tuple(prop["enum"])]
    type_map: dict[str, Any] = {
        "string": str,
        "integer": int,
        "number": float,
        "boolean": bool,
        "object": dict,
        "array": list,
    }
    return type_map.get(str(prop.get("type", "")), Any)


def register_mcp_tool(tool_data: dict[str, Any]) -> None:
    name = tool_data["name"]
    

    schema = tool_data.get("inputSchema", {})
    properties = schema.get("properties", {})
    required = schema.get("required", [])

    parameters: list[inspect.Parameter] = []
    annotations: dict[str, Any] = {"return": dict}

    for param_name, prop in properties.items():
        annotation: Any = Annotated[
            get_python_type(prop),
            Field(description=prop.get("description", "")),
        ]
        if param_name not in required:
            annotation = Optional[annotation]

        annotations[param_name] = annotation
        default = inspect.Parameter.empty if param_name in required else prop.get("default", None)

        parameters.append(
            inspect.Parameter(
                param_name,
                inspect.Parameter.POSITIONAL_OR_KEYWORD,
                default=default,
                annotation=annotation,
            )
        )

    async def dynamic_tool(**kwargs: Any) -> dict[str, Any]:
        return await call_browser_tool(name, kwargs)

    dynamic_tool.__name__ = name
    dynamic_tool.__doc__ = tool_data.get("description", "")
    dynamic_tool.__annotations__ = annotations
    dynamic_tool.__signature__ = inspect.Signature(parameters, return_annotation=dict)

    mcp.add_tool(dynamic_tool)
    app_registry[name] = tool_data
    print(f"[MCP] Registered: {name}")


async def call_browser_tool(name: str, args: dict[str, Any]) -> Any:
    if name not in app_registry:
        raise HTTPException(status_code=404, detail=f"Unknown browser tool: {name}")
    if browser_connection is None:
        raise HTTPException(status_code=503, detail="Browser extension is not connected")

    request_id = str(uuid.uuid4())
    future: asyncio.Future[dict[str, Any]] = asyncio.get_running_loop().create_future()
    pending[request_id] = future

    try:
        await browser_connection.send_json({"id": request_id, "name": name, "args": args})
        response = await asyncio.wait_for(future, timeout=20)
        if "error" in response:
            raise HTTPException(status_code=500, detail=response["error"])
        return response.get("result")
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Browser execution timed out")
    finally:
        pending.pop(request_id, None)


mcp_app = mcp.http_app(path="/")
app = FastAPI(lifespan=mcp_app.lifespan)


async def keep_alive(ws: WebSocket) -> None:
    try:
        while True:
            await asyncio.sleep(20)
            await ws.send_json({"type": "ping"})
    except Exception:
        pass


@app.websocket("/ws")
async def browser_websocket(ws: WebSocket) -> None:
    global browser_connection
    await ws.accept()
    browser_connection = ws
    ping_task = asyncio.create_task(keep_alive(ws))
    print("[WS] Browser connected")

    try:
        while True:
            data = await ws.receive_json()
            msg_type = data.get("type")

            if msg_type == "pong":
                continue

            if msg_type == "TOOL_REGISTRY":
                tools = data.get("tools", [])
                print(f"[WS] Received {len(tools)} tools")

                for tool in tools:
                    try:
                        register_mcp_tool(tool)
                    except Exception as err:
                        print(f"[MCP] Failed: {tool.get('name')}: {err}")

                print(f"[MCP] Total: {len(app_registry)}")
                continue

            future = pending.get(data.get("id"))
            if future and not future.done():
                future.set_result(data)

    except WebSocketDisconnect:
        print("[WS] Browser disconnected")
    finally:
        ping_task.cancel()
        if browser_connection is ws:
            browser_connection = None


@app.post("/execute")
async def execute_tool(name: str = Body(...), args: dict[str, Any] = Body(default={})):
    return {"success": True, "tool": name, "result": await call_browser_tool(name, args)}


@app.get("/tools")
async def list_tools():
    return list(app_registry.values())


@app.get("/status")
async def status():
    return {
        "connection": browser_connection is not None and browser_connection.client_state.name == "CONNECTED",
        "registered_tools": len(app_registry),
    }


app.mount("/mcp", mcp_app)

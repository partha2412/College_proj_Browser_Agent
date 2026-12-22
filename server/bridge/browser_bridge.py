import asyncio
import uuid
from typing import Any

from fastapi import WebSocket, WebSocketDisconnect

from .types import ToolError, ToolSpec


class BrowserBridge:
    """Holds the extension websocket and the dynamic tool registry."""

    def __init__(self) -> None:
        self.ws: WebSocket | None = None
        self.tools: dict[str, ToolSpec] = {}
        self._pending: dict[str, asyncio.Future[dict[str, Any]]] = {}

    # ---------- state ----------
    @property
    def connected(self) -> bool:
        return self.ws is not None

    def list_tools(self) -> list[ToolSpec]:
        return list(self.tools.values())

    # ---------- registry ----------
    def _set_registry(self, raw_tools: list[dict[str, Any]]) -> None:
        new: dict[str, ToolSpec] = {}
        for raw in raw_tools:
            try:
                spec = ToolSpec.from_extension(raw)
                new[spec.name] = spec
            except Exception as err:
                print(f"[Bridge] Bad tool definition {raw.get('name')}: {err}")
        # replace (not merge) so tool changes in the extension take effect
        self.tools = new
        print(f"[Bridge] Registry: {list(self.tools)}")

    # ---------- websocket lifecycle ----------
    async def _keep_alive(self, ws: WebSocket) -> None:
        try:
            while True:
                await asyncio.sleep(20)
                await ws.send_json({"type": "ping"})
        except Exception:
            pass

    async def serve(self, ws: WebSocket) -> None:
        await ws.accept()
        self.ws = ws
        ping = asyncio.create_task(self._keep_alive(ws))
        print("[Bridge] Browser connected")
        try:
            while True:
                data = await ws.receive_json()
                kind = data.get("type")
                if kind == "pong":
                    continue
                if kind == "TOOL_REGISTRY":
                    self._set_registry(data.get("tools", []))
                    continue
                fut = self._pending.get(data.get("id"))
                if fut and not fut.done():
                    fut.set_result(data)
        except WebSocketDisconnect:
            print("[Bridge] Browser disconnected")
        finally:
            ping.cancel()
            if self.ws is ws:
                self.ws = None
                self.tools = {}
            for fut in self._pending.values():
                if not fut.done():
                    fut.set_exception(ToolError("Browser disconnected"))
            self._pending.clear()

    # ---------- calling tools ----------
    async def call(self, name: str, args: dict[str, Any], timeout: float = 20) -> Any:
        if name not in self.tools:
            raise ToolError(f"Unknown browser tool: {name}")
        if self.ws is None:
            raise ToolError("Browser extension is not connected")

        request_id = str(uuid.uuid4())
        fut: asyncio.Future[dict[str, Any]] = asyncio.get_running_loop().create_future()
        self._pending[request_id] = fut
        try:
            await self.ws.send_json({"id": request_id, "name": name, "args": args})
            resp = await asyncio.wait_for(fut, timeout=timeout)
            if "error" in resp:
                raise ToolError(str(resp["error"]))
            return resp.get("result")
        except asyncio.TimeoutError:
            raise ToolError(f"Tool '{name}' timed out after {timeout}s")
        finally:
            self._pending.pop(request_id, None)


bridge = BrowserBridge()
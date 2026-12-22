from fastapi import FastAPI, WebSocket

from agent.api import router
from bridge.browser_bridge import bridge

app = FastAPI(title="Browser Agent")
app.include_router(router)


@app.websocket("/ws")
async def browser_ws(ws: WebSocket) -> None:
    await bridge.serve(ws)
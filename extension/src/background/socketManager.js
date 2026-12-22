import { updateUI } from "./uiNotifier.js";
import {
  syncToolsFromTab,
  handleServerCommand,
  resetToolsRegistered,
} from "./commandRouter.js";

const SERVER_URL = "ws://127.0.0.1:8000/ws";
const RECONNECT_DELAY = 3000;

let socket = null;
let reconnectTimer = null;
let connecting = false;

export function sendToServer(message) {
  if (socket?.readyState !== WebSocket.OPEN) {
    console.error("WebSocket is not connected");
    return false;
  }
  socket.send(JSON.stringify(message));
  return true;
}

function scheduleReconnect() {
  if (reconnectTimer !== null) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectSocket();
  }, RECONNECT_DELAY);
}

export function connectSocket() {
  if (
    connecting ||
    socket?.readyState === WebSocket.OPEN ||
    socket?.readyState === WebSocket.CONNECTING
  ) {
    return;
  }

  connecting = true;
  updateUI("Connecting to FastAPI...");

  try {
    socket = new WebSocket(SERVER_URL);
  } catch (error) {
    connecting = false;
    updateUI(`Connection error: ${error.message}`);
    scheduleReconnect();
    return;
  }

  socket.onopen = async () => {
    connecting = false;
    resetToolsRegistered();

    console.log("[WS] Connected");

    await updateUI("Connected to FastAPI");

    await syncToolsFromTab(sendToServer);
  };

  socket.onmessage = async (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      await updateUI("Invalid message received from FastAPI");
      return;
    }

    if (message.type === "ping") {
      sendToServer({ type: "pong" });
      return;
    }

    await handleServerCommand(message, sendToServer);
  };

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  socket.onclose = () => {
    connecting = false;
    socket = null;
    resetToolsRegistered();
    updateUI("Disconnected from FastAPI");
    scheduleReconnect();
  };
}

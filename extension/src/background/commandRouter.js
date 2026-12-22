import {
  browserTools,
  getBrowserToolDefinitions,
  executeBrowserTool,
} from "../tools/browser/browserTool.js";
import { getActiveTab, sendToTab } from "./tabMessenger.js";
import { updateUI } from "./uiNotifier.js";

let toolsRegistered = false;

export function resetToolsRegistered() {
  toolsRegistered = false;
}

export function isToolsRegistered() {
  return toolsRegistered;
}

export async function syncToolsFromTab(sendToServer, specificTabId = null) {
  try {
    const tab =
      specificTabId != null
        ? await chrome.tabs.get(specificTabId)
        : await getActiveTab();

    if (tab?.id === undefined) {
      throw new Error("Target tab not found");
    }

    console.log("[SYNC] Starting");

    const response = await sendToTab(tab.id, { type: "GET_TOOLS" });

    console.log("[SYNC] Response:", response);

    if (response?.success && Array.isArray(response.tools)) {
      const allTools = [...response.tools, ...getBrowserToolDefinitions()];
      const sent = sendToServer({
        type: "TOOL_REGISTRY",
        tools: allTools,
      });

      if (!sent) {
        throw new Error("WebSocket not connected. Tool registration failed.");
      }

      toolsRegistered = true;
      await updateUI(`Registered ${allTools.length} tools`);
    } else {
      console.error(
        "Failed to fetch tools from content script:",
        response?.error,
      );
    }
  } catch (error) {
    console.warn("Could not query content script yet:", error.message);
  }
}

export async function handleServerCommand(message, sendToServer) {
  const { id, name, args = {} } = message;

  if (!id || !name) {
    await updateUI("Invalid browser command received");
    sendToServer({
      type: "AGENT_ERROR",
      error: "Missing command ID or tool name",
    });
    return;
  }

  await updateUI(`Executing: ${name}`);

  try {
    let result;

    if (name in browserTools) {
      result = await executeBrowserTool(name, args);
    } else {
      const targetTabId = args.tabId ?? (await getActiveTab())?.id;

      if (targetTabId === undefined) {
        throw new Error("No target tab found");
      }

      const tab = await chrome.tabs.get(targetTabId);
      const { tabId, ...toolArgs } = args;

      const response = await sendToTab(targetTabId, {
        type: "EXECUTE_TOOL",
        name,
        args: toolArgs,
        tabInfo: {
          id: tab.id,
          windowId: tab.windowId,
          url: tab.url,
        },
      });

      if (!response) {
        throw new Error("No response from content script. Refresh the tab.");
      }

      if (response.success === false) {
        throw new Error(response.error || "Tool execution failed");
      }

      result = response.result;
    }

    sendToServer({ id, result });
    await updateUI(`Completed: ${name}`);
  } catch (error) {
    const errorMessage = error.message || "Unknown error";
    sendToServer({ id, error: errorMessage });
    await updateUI(`Failed: ${name} - ${errorMessage}`);
  }
}

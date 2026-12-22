import { navigateToUrl } from "./navigateToUrl.js";

export const browserTools = {
  navigate_to_url: {
    execute: navigateToUrl,
    description: "Navigate a browser tab to a URL.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string" },
        tabId: { type: "number" },
      },
      required: ["url"],
    },
  },

  open_tab: {
    execute: async ({ url = "about:blank", active = true }) => {
      const tab = await chrome.tabs.create({ url, active });

      if (tab.status !== "complete") {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            chrome.tabs.onUpdated.removeListener(listener);
            reject(new Error("Tab loading timeout"));
          }, 30000);

          function listener(tabId, changeInfo) {
            if (tabId === tab.id && changeInfo.status === "complete") {
              clearTimeout(timeout);
              chrome.tabs.onUpdated.removeListener(listener);
              resolve();
            }
          }

          chrome.tabs.onUpdated.addListener(listener);
        });
      }

      return { success: true, tabId: tab.id, url };
    },

    description: "Open a new browser tab.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string" },
        active: { type: "boolean" },
      },
      required: [],
    },
  },

  close_tab: {
    execute: async ({ tabId }) => {
      await chrome.tabs.remove(tabId);
      return { success: true, closedTabId: tabId };
    },

    description: "Close a browser tab by ID.",
    inputSchema: {
      type: "object",
      properties: {
        tabId: { type: "number" },
      },
      required: ["tabId"],
    },
  },

  switch_tab: {
    execute: async ({ tabId }) => {
      const tab = await chrome.tabs.update(tabId, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
      return { success: true, activeTabId: tab.id };
    },

    description: "Switch focus to a specific browser tab.",
    inputSchema: {
      type: "object",
      properties: {
        tabId: { type: "number" },
      },
      required: ["tabId"],
    },
  },

  get_all_tabs: {
    execute: async () => {
      const tabs = await chrome.tabs.query({});
      return tabs.map((t) => ({
        id: t.id,
        title: t.title,
        url: t.url,
        active: t.active,
      }));
    },

    description: "List all open browser tabs.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
};

export function getBrowserToolDefinitions() {
  return Object.entries(browserTools).map(([name, tool]) => ({
    name,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
}

export async function executeBrowserTool(name, args = {}) {
  const tool = browserTools[name];
  if (!tool) throw new Error(`Unknown browser tool: ${name}`);
  return await tool.execute(args);
}

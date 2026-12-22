import { executeTool, getToolDefinitions } from "../tools/dom/domTools.js";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_TOOLS") {
    try {
      sendResponse({
        success: true,
        tools: getToolDefinitions(),
      });
    } catch (error) {
      sendResponse({
        success: false,
        error: error.message,
      });
    }
    return true;
  }

  if (message.type === "EXECUTE_TOOL") {
    (async () => {
      try {

        const result = await executeTool(
          message.name,
          message.args,
          message.tabInfo,
        );
        sendResponse({
          success: true,
          result,
        });
      } catch (error) {
        sendResponse({
          success: false,
          error: error.message,
        });
      }
    })();
    return true;
  }
});

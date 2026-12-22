import { connectSocket, sendToServer } from "./socketManager.js";
import { isToolsRegistered, syncToolsFromTab } from "./commandRouter.js";

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    !isToolsRegistered() &&
    changeInfo.status === "complete" &&
    tab.url &&
    (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
  ) {
    syncToolsFromTab(sendToServer, tabId);
  }
});

chrome.alarms.create("wsKeepAlive", { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "wsKeepAlive") {
    connectSocket();
  }
});

chrome.runtime.onStartup.addListener(connectSocket);
chrome.runtime.onInstalled.addListener(connectSocket);

connectSocket();

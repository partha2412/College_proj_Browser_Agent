export async function switchTab({ tabId }) {
  if (tabId == null) {
    throw new Error("Tab ID is required");
  }

  const tab = await chrome.tabs.get(Number(tabId));

  if (tab.windowId == null) {
    throw new Error("Invalid browser window");
  }

  await chrome.tabs.update(tab.id, {
    active: true
  });

  await chrome.windows.update(tab.windowId, {
    focused: true
  });

  return {
    success: true,
    tabId: tab.id,
    url: tab.url,
    title: tab.title
  };
}
export async function navigateToUrl({ url, tabId }) {
  if (!url) {
    throw new Error("URL is required");
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error("Invalid URL");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  let targetTabId = tabId;

  if (targetTabId == null) {
    const [activeTab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    targetTabId = activeTab?.id;
  }

  if (targetTabId == null) {
    throw new Error("No target tab found");
  }

  await chrome.tabs.update(targetTabId, {
    url: parsedUrl.href,
  });

  return {
    success: true,
    tabId: targetTabId,
    navigatedTo: parsedUrl.href,
  };
}

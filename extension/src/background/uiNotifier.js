export async function updateUI(message) {
  const update = {
    type: "AGENT_UPDATE",
    data: message,
    timestamp: Date.now(),
  };

  await chrome.storage.local.set({ agentStatus: update });
  chrome.runtime.sendMessage(update).catch(() => {});
}

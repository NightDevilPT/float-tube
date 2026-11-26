// Toolbar click and Alt+P both just tell the active tab to toggle PiP.
const send = (tab) => {
  if (tab && tab.id != null) chrome.tabs.sendMessage(tab.id, { type: "toggle" }).catch(() => {});
};

chrome.action.onClicked.addListener(send);

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "toggle-pip") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  send(tab);
});

// The mini-player title bar asks us to bring the YouTube tab back to the front.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.type === "focus-tab" && sender.tab) {
    chrome.tabs.update(sender.tab.id, { active: true });
    chrome.windows.update(sender.tab.windowId, { focused: true });
  }
});

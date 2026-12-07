chrome.action.onClicked.addListener((tab) => {
  if (!tab.id) return;
  chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_PANEL" }).catch(() => {
    // Ignore restricted browser pages like chrome://extensions
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "ANALYZE_TEXT") {
    const { apiUrl, text, maxLen, threshold } = message.payload;

    fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, max_len: maxLen, threshold })
    })
      .then((r) => r.json())
      .then((data) => sendResponse(data))
      .catch((err) => sendResponse({ error: err.message }));

    return true;
  }

  if (message.action === "ANALYZE_BATCH") {
    const { apiUrl, texts, maxLen, threshold } = message.payload;
    const batchUrl = apiUrl.replace(/\/predict\/?$/, "/predict_batch");

    fetch(batchUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts, max_len: maxLen, threshold })
    })
      .then((r) => r.json())
      .then((data) => sendResponse(data))
      .catch((err) => sendResponse({ error: err.message }));

    return true;
  }
});
const DEFAULT_CONFIG = {
  apiUrl: "http://127.0.0.1:8000/predict",
  threshold: 0.7,
  maxLen: 256,
  selector: "",
  autoScan: false,
  highlightSpam: true
};

function setPanelStatus(message) {
  const host = document.getElementById("bilstm-floating-host");
  if (!host || !host.shadowRoot) return;
  const statusEl = host.shadowRoot.getElementById("status");
  if (statusEl) statusEl.textContent = message;
}

async function toggleFloatingPanel() {
  const existingHost = document.getElementById("bilstm-floating-host");
  if (existingHost) {
    existingHost.remove();
    return;
  }

  const config = await chrome.storage.sync.get(DEFAULT_CONFIG);

  const host = document.createElement("div");
  host.id = "bilstm-floating-host";
  Object.assign(host.style, {
    position: "fixed",
    top: "16px",
    right: "16px",
    zIndex: "2147483647",
    background: "transparent"
  });

  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
      }
      .panel {
        width: 300px;
        background: #ffffff;
        border-radius: 20px;
        padding: 18px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #1f2937;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(0, 0, 0, 0.06);
        animation: popIn 0.16s ease-out;
      }
      @keyframes popIn {
        from { opacity: 0; transform: translateY(-6px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        color: #111827;
      }
      .close-btn {
        width: 28px;
        height: 28px;
        border: none;
        border-radius: 50%;
        background: #f3f4f6;
        color: #4b5563;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
      }
      .close-btn:hover {
        background: #e5e7eb;
        color: #111827;
      }
      label {
        display: block;
        margin-top: 10px;
        font-size: 12px;
        font-weight: 600;
        color: #4b5563;
      }
      input[type="text"],
      input[type="number"] {
        width: 100%;
        margin-top: 4px;
        padding: 8px 12px;
        border: 1px solid #d1d5db;
        border-radius: 10px;
        font-size: 13px;
        color: #111827;
        background: #ffffff;
        outline: none;
        transition: border-color 0.15s;
      }
      input[type="text"]:focus,
      input[type="number"]:focus {
        border-color: #2563eb;
      }
      .checkbox-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
        font-size: 13px;
        font-weight: 500;
        color: #374151;
        cursor: pointer;
      }
      .checkbox-row input {
        width: 15px;
        height: 15px;
        margin: 0;
        accent-color: #2563eb;
      }
      .btn-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 14px;
      }
      .action-btn {
        width: 100%;
        padding: 9px 14px;
        border: none;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.15s, transform 0.05s;
      }
      .action-btn:active {
        transform: scale(0.99);
      }
      #saveBtn {
        background-color: #e5e7eb;
        color: #1f2937;
      }
      #saveBtn:hover {
        background-color: #d1d5db;
      }
      #scanBtn {
        background-color: #2563eb;
        color: #ffffff;
      }
      #scanBtn:hover {
        background-color: #1d4ed8;
      }
      #clearBtn {
        background-color: #fee2e2;
        color: #b91c1c;
      }
      #clearBtn:hover {
        background-color: #fecaca;
      }
      #status {
        margin-top: 12px;
        padding: 9px 12px;
        border-radius: 10px;
        background-color: #f3f4f6;
        font-size: 12px;
        color: #374151;
        min-height: 34px;
        display: flex;
        align-items: center;
      }
    </style>

    <div class="panel">
      <div class="header">
        <h3>BiLSTM Text Analyzer</h3>
        <button id="closeBtn" class="close-btn" title="Close">×</button>
      </div>

      <label>API Endpoint</label>
      <input id="apiUrl" type="text" placeholder="http://127.0.0.1:8000/predict" />

      <label>Threshold (0.1 - 0.99)</label>
      <input id="threshold" type="number" step="0.05" min="0.1" max="0.99" />

      <label>Max Sequence Length</label>
      <input id="maxLen" type="number" min="16" max="512" />

      <label>CSS Selector (blank = entire page)</label>
      <input id="selector" type="text" placeholder="e.g., .a3s.aiL (Gmail body)" />

      <label class="checkbox-row">
        <input id="autoScan" type="checkbox" /> Auto-scan on page load
      </label>

      <label class="checkbox-row">
        <input id="highlightSpam" type="checkbox" /> Highlight spam sentences
      </label>

      <div class="btn-group">
        <button id="saveBtn" class="action-btn">Save Config</button>
        <button id="scanBtn" class="action-btn">Scan Current Page</button>
        <button id="clearBtn" class="action-btn">Clear Highlights</button>
      </div>

      <div id="status">Ready to scan.</div>
    </div>
  `;

  document.body.appendChild(host);

  shadow.getElementById("apiUrl").value = config.apiUrl;
  shadow.getElementById("threshold").value = config.threshold;
  shadow.getElementById("maxLen").value = config.maxLen;
  shadow.getElementById("selector").value = config.selector;
  shadow.getElementById("autoScan").checked = config.autoScan;
  shadow.getElementById("highlightSpam").checked = config.highlightSpam;

  shadow.getElementById("closeBtn").addEventListener("click", () => {
    host.remove();
  });

  shadow.getElementById("saveBtn").addEventListener("click", async () => {
    const newConfig = {
      apiUrl: shadow.getElementById("apiUrl").value.trim(),
      threshold: parseFloat(shadow.getElementById("threshold").value),
      maxLen: parseInt(shadow.getElementById("maxLen").value, 10),
      selector: shadow.getElementById("selector").value.trim(),
      autoScan: shadow.getElementById("autoScan").checked,
      highlightSpam: shadow.getElementById("highlightSpam").checked
    };
    await chrome.storage.sync.set(newConfig);
    setPanelStatus("Configuration saved.");
  });

  shadow.getElementById("scanBtn").addEventListener("click", async () => {
    setPanelStatus("Analyzing...");
    const res = await scanPage();
    if (res.error) {
      setPanelStatus("Error: " + res.error);
    } else {
      const hlInfo = res.highlightedCount > 0 ? ` | Highlighted: ${res.highlightedCount}` : "";
      setPanelStatus(`Result: ${res.label} (${(res.score * 100).toFixed(1)}%)${hlInfo}`);
    }
  });

  shadow.getElementById("clearBtn").addEventListener("click", () => {
    clearHighlights();
    setPanelStatus("Highlights cleared.");
  });
}

function clearHighlights() {
  const marks = document.querySelectorAll("mark.bilstm-spam-highlight");
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(mark.textContent), mark);
    parent.normalize();
  });

  const badge = document.getElementById("bilstm-result-badge");
  if (badge) badge.remove();
}

function collectSentenceSegments(rootEl) {
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT"].includes(tag)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest("#bilstm-floating-host, #bilstm-result-badge, .bilstm-spam-highlight")) {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const textNodes = [];
  let current;
  while ((current = walker.nextNode())) {
    textNodes.push(current);
  }

  const nodeEntries = [];
  const candidateTexts = [];

  textNodes.forEach((node) => {
    const parts = node.nodeValue.match(/[^.!?\n]+[.!?\n]*\s*/g) || [node.nodeValue];
    const segments = parts.map((part) => {
      const words = part.match(/[a-z0-9]+/gi) || [];
      if (words.length >= 3) {
        const candidateIdx = candidateTexts.length;
        candidateTexts.push(part.trim());
        return { text: part, candidateIdx };
      }
      return { text: part, candidateIdx: -1 };
    });

    if (segments.some((s) => s.candidateIdx !== -1)) {
      nodeEntries.push({ node, segments });
    }
  });

  return { nodeEntries, candidateTexts };
}

async function highlightSpamText(rootEl, config) {
  const { nodeEntries, candidateTexts } = collectSentenceSegments(rootEl);
  if (candidateTexts.length === 0) return 0;

  const batchRes = await new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        action: "ANALYZE_BATCH",
        payload: {
          apiUrl: config.apiUrl,
          texts: candidateTexts,
          maxLen: config.maxLen,
          threshold: config.threshold
        }
      },
      resolve
    );
  });

  if (!batchRes || batchRes.error || !Array.isArray(batchRes.results)) {
    return 0;
  }

  let highlightedCount = 0;

  nodeEntries.forEach(({ node, segments }) => {
    if (!node.parentNode) return;
    const hasSpam = segments.some(
      (s) => s.candidateIdx !== -1 && batchRes.results[s.candidateIdx]?.label === "Spam"
    );
    if (!hasSpam) return;

    const fragment = document.createDocumentFragment();
    segments.forEach((seg) => {
      if (seg.candidateIdx !== -1 && batchRes.results[seg.candidateIdx]?.label === "Spam") {
        const pred = batchRes.results[seg.candidateIdx];
        const mark = document.createElement("mark");
        mark.className = "bilstm-spam-highlight";
        mark.title = `BiLSTM Spam Confidence: ${(pred.score * 100).toFixed(1)}%`;
        Object.assign(mark.style, {
          backgroundColor: "#fee2e2",
          color: "#991b1b",
          padding: "2px 6px",
          borderRadius: "6px",
          borderBottom: "2px solid #dc2626",
          boxDecorationBreak: "clone"
        });
        mark.textContent = seg.text;
        fragment.appendChild(mark);
        highlightedCount++;
      } else {
        fragment.appendChild(document.createTextNode(seg.text));
      }
    });

    node.parentNode.replaceChild(fragment, node);
  });

  return highlightedCount;
}

async function scanPage() {
  clearHighlights();

  const config = await chrome.storage.sync.get(DEFAULT_CONFIG);
  const targetEl = config.selector ? document.querySelector(config.selector) : document.body;
  const text = targetEl ? targetEl.innerText.trim() : "";
  if (!text) return { error: "No text found to analyze." };

  const overallResult = await new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        action: "ANALYZE_TEXT",
        payload: {
          apiUrl: config.apiUrl,
          text,
          maxLen: config.maxLen,
          threshold: config.threshold
        }
      },
      resolve
    );
  });

  if (!overallResult || overallResult.error) {
    return overallResult || { error: "Failed to connect to API." };
  }

  let highlightedCount = 0;
  if (config.highlightSpam) {
    highlightedCount = await highlightSpamText(targetEl, config);
  }

  showBadge(overallResult.label, overallResult.score, highlightedCount);
  return { ...overallResult, highlightedCount };
}

function showBadge(label, score, highlightedCount) {
  let badge = document.getElementById("bilstm-result-badge");
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "bilstm-result-badge";
    Object.assign(badge.style, {
      position: "fixed",
      bottom: "18px",
      right: "18px",
      zIndex: "2147483646",
      padding: "10px 16px",
      borderRadius: "14px",
      color: "#fff",
      fontSize: "13px",
      fontWeight: "600",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      boxShadow: "0 6px 16px rgba(0, 0, 0, 0.18)"
    });
    document.body.appendChild(badge);
  }
  const isSpam = label.toLowerCase() === "spam";
  badge.style.backgroundColor = isSpam ? "#dc2626" : "#16a34a";
  const hlText = highlightedCount > 0 ? ` • ${highlightedCount} highlighted` : "";
  badge.textContent = `BiLSTM: ${label} (${(score * 100).toFixed(1)}%)${hlText}`;
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "TOGGLE_PANEL") {
    toggleFloatingPanel();
  }
});

chrome.storage.sync.get({ autoScan: false }, ({ autoScan }) => {
  if (autoScan) scanPage();
});
# BiLSTM Text Analyzer (Chrome Extension)

A Manifest V3 Chrome Extension powered by a local PyTorch Bidirectional LSTM (BiLSTM) model and FastAPI backend for real-time spam detection and sentence-level highlighting on webpages.

---

## Key Features

- **Real-Time Spam Detection:** Classifies webpage or email content into `Spam` or `Ham` with probability confidence scores using a custom-trained PyTorch BiLSTM model (`selected_bilstm.pt`).
- **Modern Floating Panel UI:** Built with Shadow DOM to provide a rounded, floating overlay card isolated from host webpage styles.
- **Sentence-Level Spam Highlighting:** Scans text nodes via `TreeWalker`, evaluates sentences in batch, and highlights spam sentences directly on the page with hover tooltips showing confidence scores.
- **Customizable & Synced Settings:** Persists API URL, confidence threshold, max sequence length, CSS selector targeting, auto-scan, and highlight preferences via `chrome.storage.sync`.

---

## How It Works (Architecture)

1. **Text Extraction (`content.js`):** When triggered, the content script extracts text from the target CSS selector (or `document.body` if blank) and splits readable text nodes into candidate sentences using `TreeWalker`.
2. **Background Messaging (`background.js`):** The content script forwards text payloads to the Manifest V3 Service Worker, which handles HTTP requests to the local API server.
3. **BiLSTM Inference (`backend/app.py`):**
   - Tokenizes lowercase alphanumeric words (`[a-z0-9]+`) and maps them to token IDs using the saved vocabulary (`<UNK>` for unknown words, `<PAD>` for padding up to `max_len`).
   - Passes the sequence through `Embedding -> BiLSTM -> Concatenated Forward/Backward Hidden States -> Linear Classifier`.
   - Returns `Spam` if the predicted probability meets or exceeds the configured `threshold`, otherwise `Ham`.
4. **UI Rendering (`content.js`):** Wraps detected spam sentences in styled `<mark>` tags and displays a floating status badge at the bottom-right corner of the page.

---

## Project Structure

```text
bilstm-extension/
├── backend/
│   ├── app.py               # FastAPI server & PyTorch BiLSTM inference logic
│   ├── selected_bilstm.pt   # Trained BiLSTM model weights and vocabulary
│   └── requirements.txt     # Python dependencies (torch, fastapi, uvicorn)
├── extension/
│   ├── manifest.json        # Chrome Extension Manifest V3 configuration
│   ├── background.js        # Service worker handling API calls & toolbar clicks
│   └── content.js           # Floating Panel UI, DOM scanner & sentence highlighter
├── .gitignore
└── README.md
// Shows a "NeuroContext" button when text is highlighted on a page, and opens a panel to analyze it.
(() => {
  if (window.__neurocontextLoaded) return;
  window.__neurocontextLoaded = true;

  // Match the website's limits. The server enforces them too.
  const TEXT_MAX = 1000;
  const CONTEXT_MAX = 10000;
  const PDF_MAX_BYTES = 500 * 1024;

  const host = document.createElement("div");
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      button, input, textarea { font: inherit; }
      .trigger {
        position: fixed; z-index: 2147483647; padding: 4px 10px; border: none; border-radius: 999px;
        background: #4dd0c4; color: #000; font-size: 13px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.3);
      }
      .panel {
        position: fixed; top: 16px; right: 16px; z-index: 2147483647; width: 340px; max-height: 80vh;
        overflow: auto; box-sizing: border-box; padding: 12px; background: #111; color: #eee;
        border: 1px solid #333; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,.4);
        font-family: system-ui, sans-serif; font-size: 14px;
      }
      .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
      .close { background: none; border: none; color: #aaa; font-size: 18px; cursor: pointer; }
      .modes { display: flex; gap: 6px; margin-bottom: 8px; }
      .mode { flex: 1; padding: 6px; background: #1c1c1c; color: #ccc; border: 1px solid #333; border-radius: 4px; cursor: pointer; font-size: 12px; }
      .mode.active { background: #4dd0c4; color: #000; border-color: #4dd0c4; }
      input, textarea {
        width: 100%; box-sizing: border-box; margin-bottom: 8px; padding: 6px; background: #1c1c1c;
        color: #eee; border: 1px solid #333; border-radius: 4px;
      }
      textarea { min-height: 90px; }
      .analyze { width: 100%; padding: 8px; background: #4dd0c4; color: #000; border: none; border-radius: 4px; cursor: pointer; }
      .analyze:disabled { opacity: .6; cursor: default; }
      .meter { margin-bottom: 10px; }
      .bar { height: 6px; background: #333; border-radius: 3px; overflow: hidden; }
      .fill { height: 100%; background: #4dd0c4; }
      .meter a { color: #4dd0c4; }
      .meter-text { font-size: 12px; color: #aaa; margin-top: 4px; }
      .count { margin: -4px 0 8px; font-size: 12px; color: #aaa; text-align: right; }
      .count.over { color: #f88; }
      .note { margin-bottom: 8px; color: #e8c170; font-size: 12px; line-height: 1.4; }
      .status { color: #f88; margin-top: 8px; font-size: 13px; }
      .heading { margin: 12px 0 4px; font-size: 13px; font-weight: 600; color: #4dd0c4; }
      .summary { margin: 0; font-size: 13px; line-height: 1.5; }
      .points { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.5; }
      .note-none { margin-top: 8px; font-size: 13px; }
      .item { margin-top: 8px; padding: 6px; background: #1c1c1c; border-radius: 4px; }
      [hidden] { display: none !important; }
    </style>
    <button class="trigger" hidden>NeuroContext</button>
    <div class="panel" hidden>
      <div class="header">
        <strong>NeuroContext</strong>
        <button class="close" aria-label="Close">×</button>
      </div>
      <div class="meter" hidden>
        <div class="bar"><div class="fill"></div></div>
        <div class="meter-text"></div>
        <div class="meter-text auth"></div>
      </div>
      <div class="modes">
        <button class="mode active" data-mode="text">Paste short text</button>
        <button class="mode" data-mode="context">Paste longer text</button>
        <button class="mode" data-mode="pdf">Upload PDF</button>
      </div>
      <div class="text-area">
        <div class="note" hidden>
          Google Docs only lets us read the pages currently loaded, so part of your selection may be missing.
          To include more, zoom out in Docs so more of the document fits on screen, then select again.
          Or select a few paragraphs at a time.
        </div>
        <textarea class="text" placeholder="Text to explain"></textarea>
        <div class="count"></div>
      </div>
      <div class="context-area" hidden>
        <input class="context" placeholder="Where is this from? (optional, e.g. a news article)" />
      </div>
      <div class="pdf-area" hidden>
        <input class="file" type="file" accept="application/pdf" />
      </div>
      <button class="analyze">Analyze</button>
      <div class="status"></div>
      <div class="results"></div>
    </div>
  `;

  const trigger = root.querySelector(".trigger");
  const panel = root.querySelector(".panel");
  const textEl = root.querySelector(".text");
  const noteEl = root.querySelector(".note");
  const countEl = root.querySelector(".count");
  const contextEl = root.querySelector(".context");
  const fileEl = root.querySelector(".file");
  const analyzeButton = root.querySelector(".analyze");
  const statusEl = root.querySelector(".status");
  const resultsEl = root.querySelector(".results");
  const textArea = root.querySelector(".text-area");
  const contextArea = root.querySelector(".context-area");
  const pdfArea = root.querySelector(".pdf-area");
  const modeButtons = root.querySelectorAll(".mode");
  const meterEl = root.querySelector(".meter");
  const meterFill = root.querySelector(".fill");
  const meterText = root.querySelector(".meter-text");
  const authEl = root.querySelector(".auth");

  let mode = "text";
  let selectedText = "";
  let selectionMayBeCutOff = false;

  // Shows "N credits of M remaining", the same as the website header.
  function renderMeter(credits) {
    if (!credits) return;
    const { remaining, limit } = credits;
    meterEl.hidden = false;
    meterFill.style.width = `${limit > 0 ? (remaining / limit) * 100 : 0}%`;
    meterText.textContent = `${remaining} credits of ${limit} remaining`;
    renderAuth(credits);
  }

  // The website's address, used for the links below. Sent by the background worker with the credits response.
  let siteUrl = null;

  // The extension shares the website's login: signing in or out there changes it here too.
  function renderAuth(credits) {
    authEl.textContent = "";
    if (!siteUrl) return;

    const line = (...parts) => {
      const div = document.createElement("div");
      div.append(...parts);
      authEl.append(div);
    };
    const link = (text, path) => {
      const a = document.createElement("a");
      a.href = `${siteUrl}${path}`;
      a.target = "_blank";
      a.textContent = text;
      return a;
    };

    if (credits.anonymous) {
      line(link("Create an account", "/signup"), " or ", link("login", "/login"), " for more credits and view your history");
      return;
    }

    const logout = document.createElement("a");
    logout.href = "#";
    logout.textContent = "Log out";
    logout.addEventListener("click", async (event) => {
      event.preventDefault();
      const response = await chrome.runtime.sendMessage({ type: "logout" });
      if (!response?.ok) return showStatus(response?.error ?? "Couldn't log out.");
      refreshMeter();
    });
    line(`Logged in as ${credits.email} · `, logout);
    if (credits.plan === "free" || credits.plan === "silver") {
      line("Want more credits? ", link("Upgrade", "/pricing"), " your plan");
    }
    line("View your ", link("history", "/history"), " here");
  }

  function refreshMeter() {
    chrome.runtime
      .sendMessage({ type: "credits" })
      .then((response) => {
        if (response?.siteUrl) siteUrl = response.siteUrl;
        renderMeter(response?.credits);
      })
      .catch(() => {});
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function bytesToBase64(bytes) {
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  // Shows how many characters are in the box, out of the limit for the current mode.
  function updateCount() {
    const max = mode === "context" ? CONTEXT_MAX : TEXT_MAX;
    const length = textEl.value.length;
    countEl.textContent = `${length.toLocaleString("en-US")}/${max.toLocaleString("en-US")} characters`;
    countEl.classList.toggle("over", length > max);
  }

  function setMode(newMode) {
    mode = newMode;
    modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === newMode));
    textArea.hidden = newMode === "pdf";
    contextArea.hidden = newMode !== "context";
    pdfArea.hidden = newMode !== "pdf";
    updateCount();
    statusEl.textContent = "";
    resultsEl.innerHTML = "";
  }

  function showStatus(message) {
    statusEl.textContent = message;
    resultsEl.innerHTML = "";
  }

  // Shows the summary and key points (longer text and PDF modes), then the implicit language, like the website.
  function renderResults(explanations, summary) {
    statusEl.textContent = "";
    let html = "";
    if (summary) {
      html += `<div class="heading">Summary</div><p class="summary">${escapeHtml(summary.summary)}</p>`;
      if (summary.keyPoints?.length) {
        html += `<div class="heading">Key Points</div><ul class="points">${summary.keyPoints
          .map((point) => `<li>${escapeHtml(point)}</li>`)
          .join("")}</ul>`;
      }
    }
    if (!explanations || explanations.length === 0) {
      html += `<div class="note-none">No implicit language found.</div>`;
    } else {
      html += `<div class="heading">Implicit Language in the Text</div>`;
      html += explanations
        .map(
          (item) =>
            `<div class="item"><strong>${escapeHtml(item.phrase)}</strong> (${escapeHtml(item.type)})<br>${escapeHtml(item.explanation)}</div>`,
        )
        .join("");
    }
    resultsEl.innerHTML = html;
  }

  function openPanel(text) {
    textEl.value = text;
    noteEl.hidden = !selectionMayBeCutOff;
    setMode("text");
    panel.hidden = false;
    trigger.hidden = true;
    refreshMeter();
  }

  // Google Docs draws text on a canvas, so docs-selection.js works the selection out instead.
  const isDocs = location.hostname === "docs.google.com" && location.pathname.startsWith("/document/");

  // Shows the button first so its size can be measured, then keeps it inside the visible window.
  // A big selection can end below the window or start left of it.
  function placeTrigger(left, top) {
    trigger.hidden = false;
    const maxLeft = window.innerWidth - trigger.offsetWidth - 8;
    const maxTop = window.innerHeight - trigger.offsetHeight - 8;
    trigger.style.left = `${Math.min(Math.max(8, left), maxLeft)}px`;
    trigger.style.top = `${Math.min(Math.max(8, top), maxTop)}px`;
  }

  // `pointer` is where the mouse was released, which is where the user stopped highlighting.
  // The button goes there, so it follows the direction of the drag. Without a pointer (keyboard
  // selections), it falls back to the selection itself.
  function updateDocsTrigger(pointer) {
    const selection = window.neurocontextGetDocsSelection?.();
    if (!selection) {
      trigger.hidden = true;
      return;
    }
    selectedText = selection.text;
    selectionMayBeCutOff = selection.mayBeCutOff;
    // Above the pointer or the first line, because Docs puts its own toolbar below the selection.
    if (pointer) placeTrigger(pointer.x, pointer.y - 44);
    else placeTrigger(selection.left, selection.top - 36);
  }

  function updateTrigger(pointer) {
    if (isDocs) return updateDocsTrigger(pointer);
    const selection = window.getSelection();
    const text = selection && !selection.isCollapsed ? selection.toString().trim() : "";
    if (!text) {
      trigger.hidden = true;
      return;
    }
    selectedText = text;
    selectionMayBeCutOff = false;
    if (pointer) {
      placeTrigger(pointer.x, pointer.y + 14);
    } else {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      placeTrigger(rect.left, rect.bottom + 6);
    }
  }

  async function analyze() {
    statusEl.textContent = "";
    resultsEl.innerHTML = "";

    const payload = { type: "analyze", mode };
    if (mode === "pdf") {
      const file = fileEl.files[0];
      if (!file) return showStatus("Choose a PDF first.");
      if (file.size > PDF_MAX_BYTES) return showStatus("PDF must be 500 KB or smaller.");
      payload.pdfName = file.name;
      payload.pdfBase64 = bytesToBase64(new Uint8Array(await file.arrayBuffer()));
    } else {
      const text = textEl.value.trim();
      if (!text) return showStatus("Add some text first.");
      const max = mode === "context" ? CONTEXT_MAX : TEXT_MAX;
      if (text.length > max) {
        return showStatus(`Text can't be longer than ${max.toLocaleString("en-US")} characters in this mode.`);
      }
      payload.text = text;
      if (mode === "context") {
        const context = contextEl.value.trim();
        if (context) payload.context = context;
      }
    }

    analyzeButton.disabled = true;
    analyzeButton.textContent = "Analyzing...";
    try {
      const response = await chrome.runtime.sendMessage(payload);
      if (!response?.ok) return showStatus(response?.error ?? "Something went wrong.");
      renderResults(response.explanations, response.summary);
      renderMeter(response.credits);
    } catch {
      showStatus("Couldn't reach the extension. Reload it and try again.");
    } finally {
      analyzeButton.disabled = false;
      analyzeButton.textContent = "Analyze";
    }
  }

  trigger.addEventListener("click", () => openPanel(selectedText));
  root.querySelector(".close").addEventListener("click", () => {
    panel.hidden = true;
  });
  modeButtons.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  analyzeButton.addEventListener("click", analyze);
  textEl.addEventListener("input", updateCount);

  // Ignore clicks inside our own UI, so using the panel doesn't hide the button.
  // Docs repaints its highlight a moment after the click, so it gets a short delay.
  const updateDelay = isDocs ? 250 : 0;
  document.addEventListener(
    "mouseup",
    (event) => {
      if (host.contains(event.target)) return;
      const pointer = { x: event.clientX, y: event.clientY };
      setTimeout(() => updateTrigger(pointer), updateDelay);
    },
    true,
  );

  // Selecting with Shift and the arrow keys in Docs doesn't involve the mouse.
  if (isDocs) {
    let keyTimer;
    document.addEventListener(
      "keyup",
      () => {
        clearTimeout(keyTimer);
        keyTimer = setTimeout(() => updateTrigger(), updateDelay);
      },
      true,
    );
  }
})();

// The popup handles pasted text and PDFs. Requests go through the background worker,
// which handles saving history and the same modes as the highlight panel.

const textInput = document.getElementById("text");
const TEXT_MAX = 1000;
const CONTEXT_MAX = 10000;
const contextInput = document.getElementById("context");
const countBox = document.getElementById("count");
const modeButtons = document.querySelectorAll(".mode");
let mode = "text";

const explainButton = document.getElementById("explain");
const analyzeTabPdfButton = document.getElementById("analyze-tab-pdf");
const pdfFileInput = document.getElementById("pdf-file");
const analyzeUploadButton = document.getElementById("analyze-upload");
const errorBox = document.getElementById("error");
const resultBox = document.getElementById("result");
const meter = document.getElementById("meter");
const meterFill = document.getElementById("meter-fill");
const meterText = document.getElementById("meter-text");
const authBox = document.getElementById("auth");

// The website's address, used for the links below. Sent by the background worker with the credits response.
let siteUrl = null;

// Shows "N credits of M remaining", the same as the website header.
function renderMeter(credits) {
  if (!credits) return;
  const { remaining, limit } = credits;
  meter.hidden = false;
  meterFill.style.width = `${limit > 0 ? (remaining / limit) * 100 : 0}%`;
  meterText.textContent = `${remaining} credits of ${limit} remaining`;
  renderAuth(credits);
}

// The extension shares the website's login: signing in or out there changes it here too.
function renderAuth(credits) {
  authBox.textContent = "";
  if (!siteUrl) return;

  const line = (...parts) => {
    const div = document.createElement("div");
    div.append(...parts);
    authBox.append(div);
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
    if (!response?.ok) return showError(response?.error ?? "Couldn't log out.");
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

function showError(message) {
  errorBox.textContent = message;
  resultBox.innerHTML = "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// Shows the summary and key points (longer text and PDF modes), then the implicit language, like the website.
function renderResults(items, summary) {
  let html = "";
  if (summary) {
    html += `<div class="heading">Summary</div><p class="summary">${escapeHtml(summary.summary)}</p>`;
    if (summary.keyPoints?.length) {
      html += `<div class="heading">Key Points</div><ul class="points">${summary.keyPoints
        .map((point) => `<li>${escapeHtml(point)}</li>`)
        .join("")}</ul>`;
    }
  }
  if (!items || items.length === 0) {
    html += `<div>No implicit language found.</div>`;
  } else {
    html += `<div class="heading">Implicit Language in the Text</div>`;
    html += items
      .map(
        (item) =>
          `<div class="item"><strong>${escapeHtml(item.phrase)}</strong> (${escapeHtml(item.type)})<br>${escapeHtml(item.explanation)}</div>`,
      )
      .join("");
  }
  resultBox.innerHTML = html;
}

// Sends a request to the background worker and shows the result, with the button disabled meanwhile.
async function runAnalysis(button, message) {
  errorBox.textContent = "";
  resultBox.innerHTML = "";

  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Analyzing...";
  try {
    const response = await chrome.runtime.sendMessage(message);
    if (!response?.ok) return showError(response?.error ?? "Something went wrong.");
    renderResults(response.explanations, response.summary);
    renderMeter(response.credits);
  } catch {
    showError("Couldn't reach the extension. Reload it and try again.");
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

// Shows "N/max characters" under the box, red when over the limit.
function updateCount() {
  const max = mode === "context" ? CONTEXT_MAX : TEXT_MAX;
  const length = textInput.value.length;
  countBox.textContent = `${length.toLocaleString("en-US")}/${max.toLocaleString("en-US")} characters`;
  countBox.classList.toggle("over", length > max);
}

function setMode(newMode) {
  mode = newMode;
  modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === newMode));
  contextInput.hidden = newMode !== "context";
  updateCount();
  errorBox.textContent = "";
  resultBox.innerHTML = "";
}

modeButtons.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
textInput.addEventListener("input", updateCount);
updateCount();

// Load the meter when the popup opens, so it reflects the current website login.
refreshMeter();

explainButton.addEventListener("click", () => {
  const text = textInput.value.trim();
  if (!text) return showError("Paste some text first.");
  const max = mode === "context" ? CONTEXT_MAX : TEXT_MAX;
  if (text.length > max) {
    return showError(`Text can't be longer than ${max.toLocaleString("en-US")} characters in this mode.`);
  }
  const message = { type: "analyze", mode, text };
  if (mode === "context") {
    const context = contextInput.value.trim();
    if (context) message.context = context;
  }
  return runAnalysis(explainButton, message);
});

analyzeTabPdfButton.addEventListener("click", async () => {
  // Needs the tab's URL. Chrome grants it to the popup when the extension is clicked.
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return showError(
      "Couldn't read this tab's address. If this PDF is a file on your computer, turn on \"Allow access to file URLs\" for NeuroContext on chrome://extensions, or use Upload PDF instead.",
    );
  return runAnalysis(analyzeTabPdfButton, { type: "analyzePdfUrl", url: tab.url });
});

analyzeUploadButton.addEventListener("click", async () => {
  const file = pdfFileInput.files[0];
  if (!file) return showError("Choose a PDF first.");
  if (file.size > 500 * 1024) return showError("PDF must be 500 KB or smaller.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return runAnalysis(analyzeUploadButton, {
    type: "analyze",
    mode: "pdf",
    pdfName: file.name,
    pdfBase64: btoa(binary),
  });
});

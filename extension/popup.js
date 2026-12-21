// The popup handles pasted text and PDFs. Requests go through the background worker,
// which handles saving history and the same modes as the highlight panel.

const tokenInput = document.getElementById("token");
const textInput = document.getElementById("text");
const explainButton = document.getElementById("explain");
const analyzeTabPdfButton = document.getElementById("analyze-tab-pdf");
const pdfFileInput = document.getElementById("pdf-file");
const analyzeUploadButton = document.getElementById("analyze-upload");
const errorBox = document.getElementById("error");
const resultBox = document.getElementById("result");
const meter = document.getElementById("meter");
const meterFill = document.getElementById("meter-fill");
const meterText = document.getElementById("meter-text");

// Shows "N credits of M remaining", the same as the website header.
function renderMeter(credits) {
  if (!credits) return;
  const { remaining, limit } = credits;
  meter.hidden = false;
  meterFill.style.width = `${limit > 0 ? (remaining / limit) * 100 : 0}%`;
  meterText.textContent = `${remaining} credits of ${limit} remaining`;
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

function renderResults(items) {
  if (!items || items.length === 0) {
    resultBox.textContent = "No implicit language found.";
    return;
  }
  resultBox.innerHTML = items
    .map(
      (item) =>
        `<div class="item"><strong>${escapeHtml(item.phrase)}</strong> (${escapeHtml(item.type)})<br>${escapeHtml(item.explanation)}</div>`,
    )
    .join("");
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
    renderResults(response.explanations);
    renderMeter(response.credits);
  } catch {
    showError("Couldn't reach the extension. Reload it and try again.");
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

chrome.storage.local.get("token").then(({ token }) => {
  if (token) tokenInput.value = token;
});

// Load the meter when the popup opens. Token changes take effect on the next refresh.
chrome.runtime
  .sendMessage({ type: "credits" })
  .then((response) => renderMeter(response?.credits))
  .catch(() => {});

document.getElementById("saveToken").addEventListener("click", async () => {
  await chrome.storage.local.set({ token: tokenInput.value.trim() });
  errorBox.textContent = "Token saved.";
  chrome.runtime
    .sendMessage({ type: "credits" })
    .then((response) => renderMeter(response?.credits))
    .catch(() => {});
});

explainButton.addEventListener("click", () => {
  const text = textInput.value.trim();
  if (!text) return showError("Paste some text first.");
  return runAnalysis(explainButton, { type: "analyze", mode: "text", text });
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

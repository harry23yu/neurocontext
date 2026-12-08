// Development build: points at the local dev server. Change to https://neurocontext.app for release.
const API_BASE = "http://localhost:3000";

const tokenInput = document.getElementById("token");
const textInput = document.getElementById("text");
const explainButton = document.getElementById("explain");
const errorBox = document.getElementById("error");
const resultBox = document.getElementById("result");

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

chrome.storage.local.get("token").then(({ token }) => {
  if (token) tokenInput.value = token;
});

document.getElementById("saveToken").addEventListener("click", async () => {
  await chrome.storage.local.set({ token: tokenInput.value.trim() });
  errorBox.textContent = "Token saved.";
});

explainButton.addEventListener("click", async () => {
  errorBox.textContent = "";
  resultBox.innerHTML = "";

  const { token } = await chrome.storage.local.get("token");
  const text = textInput.value.trim();
  if (!token) return showError("Save your token first.");
  if (!text) return showError("Paste some text first.");

  explainButton.disabled = true;
  explainButton.textContent = "Explaining...";
  try {
    const headers = { "Content-Type": "application/json" };
    // Only signed-in extension users send a token. Without one, the request is anonymous.
    headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}/api/explain`, {
      method: "POST",
      headers,
      body: JSON.stringify({ text, mode: "text" }),
    });
    const data = await response.json();
    if (!response.ok) return showError(data.error ?? "Something went wrong.");

    const items = data.explanations ?? [];
    if (items.length === 0) {
      resultBox.textContent = "No implicit language found.";
      return;
    }
    resultBox.innerHTML = items
      .map(
        (item) =>
          `<div class="item"><strong>${escapeHtml(item.phrase)}</strong> (${escapeHtml(item.type)})<br>${escapeHtml(item.explanation)}</div>`,
      )
      .join("");
  } catch {
    showError("Couldn't reach NeuroContext. Is the dev server running?");
  } finally {
    explainButton.disabled = false;
    explainButton.textContent = "Explain";
  }
});

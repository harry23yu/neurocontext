// The popup is the fallback for typing or pasting text. Requests go through the background worker,
// which handles saving history and the same modes as the highlight panel.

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

  const text = textInput.value.trim();
  if (!text) return showError("Paste some text first.");

  explainButton.disabled = true;
  explainButton.textContent = "Explaining...";
  try {
    const response = await chrome.runtime.sendMessage({ type: "analyze", mode: "text", text });
    if (!response?.ok) return showError(response?.error ?? "Something went wrong.");

    const items = response.explanations ?? [];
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
    showError("Couldn't reach the extension. Reload it and try again.");
  } finally {
    explainButton.disabled = false;
    explainButton.textContent = "Explain";
  }
});

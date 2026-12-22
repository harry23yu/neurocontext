// Development build: points at the local dev server. Change to https://neurocontext.app for release.
const API_BASE = "http://localhost:3000";

// All API calls go through this service worker. Content scripts run on the page's origin, so
// their requests would be blocked by CORS. The worker's origin is the one the server allows.

async function callApi(path, { body, form }) {
  const headers = {};

  let init;
  if (form) {
    init = { method: "POST", headers, body: form, credentials: "include" };
  } else {
    headers["Content-Type"] = "application/json";
    init = { method: "POST", headers, body: JSON.stringify(body), credentials: "include" };
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw Object.assign(new Error("Couldn't reach NeuroContext. Is the dev server running?"), {});
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    // Non-JSON error responses fall through to the generic message below.
  }
  if (!res.ok) {
    throw Object.assign(new Error(data.error || "Something went wrong."), {
      code: data.code,
      anonymous: data.anonymous,
    });
  }
  return data;
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// Mirrors the website's flow: text uses /api/explain. Context and PDF use /api/analyze, which returns the
// summary and the implicit language together and refunds the credits if either part fails.
async function analyze({ mode, text, context, pdfBase64, pdfName }) {
  let inputText = text;
  if (mode === "pdf") {
    const form = new FormData();
    form.append("file", new File([base64ToBytes(pdfBase64)], pdfName, { type: "application/pdf" }));
    const pdf = await callApi("/api/pdf", { form });
    inputText = pdf.text;
  }

  const body = { text: inputText, mode };
  if (context) body.context = context;

  let summary;
  let explanations;
  if (mode === "text") {
    explanations = (await callApi("/api/explain", { body })).explanations;
  } else {
    const result = await callApi("/api/analyze", { body });
    summary = result.summary;
    explanations = result.explanations;
  }

  // Sent back with every result so the popup and panel can update the meter. It also says whether
  // the user is signed in on the website, which is what decides if the result is saved.
  let credits = null;
  try {
    credits = await fetchCredits();
  } catch {
    // The results are still valid if the meter can't be refreshed.
  }

  // Saving needs an account. Anonymous results are shown but not saved.
  if (credits && !credits.anonymous) {
    try {
      await callApi("/api/history", {
        body: {
          mode,
          inputText,
          inputContext: context ?? null,
          resultSummary: summary,
          resultExplanations: explanations,
        },
      });
    } catch {
      // A failed save shouldn't hide results the user already got.
    }
  }

  return { summary, explanations, credits };
}

async function fetchCredits() {
  const res = await fetch(`${API_BASE}/api/credits`, { credentials: "include" });
  if (!res.ok) throw new Error("Couldn't load credits.");
  return res.json();
}

// Signs out of the website, which also signs out the extension, since they share the login.
async function logout() {
  const res = await fetch(`${API_BASE}/api/logout`, { method: "POST", credentials: "include" });
  if (!res.ok) throw new Error("Couldn't log out. Please try again.");
  return {};
}

const PDF_MAX_BYTES = 500 * 1024;

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// Downloads the PDF open in the active tab and analyzes it. Needs the activeTab permission,
// which Chrome grants when the user clicks the extension icon.
async function analyzePdfUrl(url) {
  const isFile = /^file:\/\//i.test(url || "");
  if (!isFile && !/^https?:\/\//i.test(url || "")) {
    throw new Error("Open a PDF in this tab first.");
  }

  // Local files only work if the user turned on "Allow access to file URLs" for this extension.
  const downloadError = isFile
    ? "Chrome blocked access to this file. Turn on \"Allow access to file URLs\" for NeuroContext on chrome://extensions, or use Upload PDF below."
    : "Couldn't download this PDF. Download it and use Upload PDF instead.";
  let res;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(downloadError);
  }
  // Responses from file:// URLs have status 0 in some Chrome versions, so only check http errors.
  if (!isFile && !res.ok) throw new Error(downloadError);

  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > PDF_MAX_BYTES) throw new Error("PDF must be 500 KB or smaller.");

  const pdfName = url.split("?")[0].split("/").pop() || "document.pdf";
  return analyze({ mode: "pdf", pdfBase64: bytesToBase64(bytes), pdfName });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!["analyze", "analyzePdfUrl", "credits", "logout"].includes(message?.type)) return false;

  let run;
  if (message.type === "analyze") run = analyze(message);
  else if (message.type === "analyzePdfUrl") run = analyzePdfUrl(message.url);
  else if (message.type === "logout") run = logout();
  else run = fetchCredits().then((credits) => ({ credits, siteUrl: API_BASE }));
  run
    .then((result) => sendResponse({ ok: true, ...result }))
    .catch((err) =>
      sendResponse({
        ok: false,
        error: err.message || "Something went wrong.",
        code: err.code,
        anonymous: err.anonymous,
      }),
    );
  return true; // Keeps the message channel open for the async response.
});

// Development build: points at the local dev server. Change to https://neurocontext.app for release.
const API_BASE = "http://localhost:3000";

// All API calls go through this service worker. Content scripts run on the page's origin, so
// their requests would be blocked by CORS. The worker's origin is the one the server allows.

async function callApi(path, { token, body, form }) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let init;
  if (form) {
    init = { method: "POST", headers, body: form };
  } else {
    headers["Content-Type"] = "application/json";
    init = { method: "POST", headers, body: JSON.stringify(body) };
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

// Mirrors the website's flow: text uses only /api/explain. Context and PDF also call /api/summarize.
async function analyze({ mode, text, context, pdfBase64, pdfName }) {
  const { token } = await chrome.storage.local.get("token");
  const auth = token || null;

  let inputText = text;
  if (mode === "pdf") {
    const form = new FormData();
    form.append("file", new File([base64ToBytes(pdfBase64)], pdfName, { type: "application/pdf" }));
    const pdf = await callApi("/api/pdf", { token: auth, form });
    inputText = pdf.text;
  }

  const body = { text: inputText, mode };
  if (context) body.context = context;

  let summary;
  if (mode !== "text") {
    summary = await callApi("/api/summarize", { token: auth, body });
  }
  const explained = await callApi("/api/explain", { token: auth, body });

  // Saving needs an account. Anonymous results are shown but not saved.
  if (auth) {
    try {
      await callApi("/api/history", {
        token: auth,
        body: {
          mode,
          inputText,
          inputContext: context ?? null,
          resultSummary: summary,
          resultExplanations: explained.explanations,
        },
      });
    } catch {
      // A failed save shouldn't hide results the user already got.
    }
  }

  return { explanations: explained.explanations };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "analyze") return false;

  analyze(message)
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

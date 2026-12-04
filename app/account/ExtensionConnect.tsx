"use client";

import { useState } from "react";

export default function ExtensionConnect() {
  const [token, setToken] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleConnect() {
    setPending(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/extension-tokens", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setToken(data.token);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function handleCopy() {
    if (!token) return;
    await navigator.clipboard.writeText(token);
    setCopied(true);
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        background: "var(--color-panel)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        padding: "1.75rem",
      }}
    >
      <div>
        <p style={{ color: "var(--color-text)", fontSize: "1.1rem", fontWeight: 600, margin: 0 }}>
          Chrome extension
        </p>
        <p style={{ color: "var(--color-muted)", fontSize: 14, margin: "0.25rem 0 0" }}>
          Connect the extension to save its results to your history.
        </p>
      </div>

      {error && (
        <p
          style={{
            background: "var(--color-error-bg)",
            color: "var(--color-error)",
            borderRadius: "var(--radius-sm)",
            padding: "0.75rem 1rem",
            margin: 0,
          }}
        >
          {error}
        </p>
      )}

      {token ? (
        <>
          <p style={{ color: "var(--color-accent)", fontSize: 14, margin: 0 }}>
            Copy this token now. For your security, it won&apos;t be shown again.
          </p>
          <input
            readOnly
            value={token}
            onFocus={(e) => e.currentTarget.select()}
            style={{
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-sm)",
              color: "var(--color-text)",
              padding: "0.65rem 0.85rem",
              fontFamily: "monospace",
              fontSize: 13,
            }}
          />
          <button
            type="button"
            onClick={handleCopy}
            style={{
              background: "transparent",
              color: "var(--color-text)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-sm)",
              padding: "0.7rem 1rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {copied ? "Copied" : "Copy token"}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={handleConnect}
          disabled={pending}
          style={{
            background: "transparent",
            color: "var(--color-text)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-sm)",
            padding: "0.7rem 1rem",
            fontWeight: 600,
            cursor: pending ? "not-allowed" : "pointer",
            opacity: pending ? 0.7 : 1,
          }}
        >
          {pending ? "Connecting..." : "Connect Chrome extension"}
        </button>
      )}
    </div>
  );
}

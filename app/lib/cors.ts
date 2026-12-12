// Lets the Chrome extension call the API. Only the one extension named in EXTENSION_ORIGIN
// (for example "chrome-extension://abcdefghijklmnop") is allowed. If the variable is not set,
// no CORS headers are sent, so the website behaves exactly as before.
// Extension requests authenticate with a Bearer token, not cookies, so credentials are not allowed.

function allowedOrigin(request: Request): string | null {
  const allowed = process.env.EXTENSION_ORIGIN;
  const origin = request.headers.get("origin");
  if (!allowed || !origin || origin !== allowed) return null;
  return origin;
}

export function extensionPreflight(request: Request): Response {
  const origin = allowedOrigin(request);
  if (!origin) return new Response(null, { status: 403 });

  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "600",
      Vary: "Origin",
    },
  });
}

export function withExtensionCors(request: Request, response: Response): Response {
  const origin = allowedOrigin(request);
  if (origin) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Vary", "Origin");
  }
  return response;
}

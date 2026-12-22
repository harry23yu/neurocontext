import { extensionPreflight, withExtensionCors } from "@/app/lib/cors";
import { requireCredit, CreditsExhaustedError } from "@/app/lib/credits";
import { maxCharsForMode } from "@/app/lib/limits";
import { explainText, analysisErrorResponse } from "@/app/lib/analysis";

export function OPTIONS(request: Request) {
  return extensionPreflight(request);
}

export async function POST(request: Request) {
  return withExtensionCors(request, await handlePost(request));
}

async function handlePost(request: Request) {
  const { text, context, mode } = await request.json();

  if (typeof text !== "string" || !text.trim()) {
    return Response.json({ error: "Missing or empty 'text' field" }, { status: 400 });
  }

  const maxChars = maxCharsForMode(mode);
  if (text.length > maxChars) {
    return Response.json(
      { error: `Text can't be longer than ${maxChars.toLocaleString("en-US")} characters.` },
      { status: 400 },
    );
  }

  const cost = mode === "context" || mode === "pdf" ? 0 : 1;
  let refundCredit = async () => {};
  try {
    refundCredit = await requireCredit(cost);
  } catch (e) {
    if (e instanceof CreditsExhaustedError) {
      return Response.json(
        {
          error: "You've used all your credits this week. Come back after Monday.",
          code: "OUT_OF_CREDITS",
          anonymous: e.anonymous,
        },
        { status: 429 },
      );
    }
    throw e;
  }

  try {
    return Response.json(await explainText(text, context));
  } catch (e) {
    await refundCredit();
    return analysisErrorResponse(e);
  }
}

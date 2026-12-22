import { extensionPreflight, withExtensionCors } from "@/app/lib/cors";
import { requireCredit, CreditsExhaustedError } from "@/app/lib/credits";
import { maxCharsForMode } from "@/app/lib/limits";
import { explainText, summarizeText, analysisErrorResponse } from "@/app/lib/analysis";

// Longer text and PDF analysis in one request: the summary and the implicit language together.
// It charges 3 credits once and gives them all back if either part fails, so a failed
// analysis costs nothing and never returns a half result.

export function OPTIONS(request: Request) {
  return extensionPreflight(request);
}

export async function POST(request: Request) {
  return withExtensionCors(request, await handlePost(request));
}

async function handlePost(request: Request) {
  const { text, context, mode } = await request.json();

  if (mode !== "context" && mode !== "pdf") {
    return Response.json({ error: "Invalid mode" }, { status: 400 });
  }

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

  let refundCredit = async () => {};
  try {
    refundCredit = await requireCredit(3);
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
    const [summary, explained] = await Promise.all([summarizeText(text, context), explainText(text, context)]);
    return Response.json({ summary, explanations: explained.explanations });
  } catch (e) {
    await refundCredit();
    return analysisErrorResponse(e);
  }
}

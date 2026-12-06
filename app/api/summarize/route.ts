import Anthropic from "@anthropic-ai/sdk";
import { extensionPreflight, withExtensionCors } from "@/app/lib/cors";
import { requireCredit, CreditsExhaustedError } from "@/app/lib/credits";
import { maxCharsForMode } from "@/app/lib/limits";

const client = new Anthropic();

const SYSTEM_PROMPT = `You help neurodivergent readers (autistic and ADHD folks) get an accessible overview of a longer passage before reading it in full.

Given a passage, respond ONLY with JSON matching this shape, no other text. Do not use Markdown formatting in your response:

{
  "summary": "a short, plain-language summary of the passage (2-4 sentences)",
  "keyPoints": ["a key point from the passage", "another key point", ...]
}`;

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

  let userMessage = text;
  if (context && typeof context === "string" && context.trim()) {
    userMessage = `This text is from: ${context}\n\nUse this context to better understand the text and reference the source when relevant in your summary and key points.\n\n${text}`;
  }

  let response;
  try {
    response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });
  } catch (e) {
    await refundCredit();
    console.error("Summarize request failed:", e);
    return Response.json(
      { error: "NeuroContext is temporarily unavailable. Please try again later.", code: "SERVICE_UNAVAILABLE" },
      { status: 503 },
    );
  }

  const block = response.content.find((b) => b.type === "text");
  if (!block) {
    return Response.json({ error: "No text response from model" }, { status: 502 });
  }

  let jsonText = block.text.trim();
  if (jsonText.startsWith("```json")) {
    jsonText = jsonText.slice(7).trimStart();
    const endIdx = jsonText.lastIndexOf("```");
    if (endIdx !== -1) jsonText = jsonText.slice(0, endIdx).trimEnd();
  }

  return Response.json(JSON.parse(jsonText));
}

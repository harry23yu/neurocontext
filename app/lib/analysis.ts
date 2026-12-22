import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// The model calls behind the explain and summary features, shared by /api/explain,
// /api/summarize, and /api/analyze. Each function either returns well-formed data or throws an AnalysisError.

const client = new Anthropic();
const MODEL = "claude-haiku-4-5-20251001";

const EXPLAIN_PROMPT = `You help neurodivergent readers (autistic and ADHD folks) understand implicit language in text — idioms, figurative speech, sarcasm, and social cues.

IMPORTANT: Only flag language that is genuinely implicit or figurative. Do NOT flag literal language under any circumstances.

Only flag a phrase if its literal, word-for-word meaning would be misleading, confusing, or incomplete for the reader — i.e. the intended meaning genuinely diverges from what the words say. Be extremely conservative: when in doubt, do not flag it. Do not flag everyday metaphorical language that has become standard usage (e.g. "impactful", "passionate", "creative") — only flag language where a reader would actually be confused by taking it literally.

Do NOT flag:
- Plain, literal, sincere statements (even if emotional or urgent)
- Technical jargon or standard professional terms used literally
- Ordinary phrasing that happens to match an idiom but is used literally
- Normal communication habits like questions, invitations, or requests
- Everyday adjectives and metaphorical language that's become standard (e.g. "impactful", "passionate", "bring to the table") unless they would genuinely confuse a reader who interprets them literally

Do flag ONLY:
- Idioms: True idioms where the literal meaning is misleading (e.g. "break the ice", "piece of cake", "raining cats and dogs")
- Slang: Informal, non-standard words or phrases that may be unfamiliar (e.g. "sus", "ghosting", "vibe check")
- Figurative language: Metaphors, similes, and other creative language (e.g. "drowning in paperwork", "burning bridges", "heart of gold")
- Sarcasm: Irony where the intended meaning clearly opposes the literal words (e.g. saying "Great job!" when someone fails)
- Social cues: Unspoken expectations, hints, or indirect communication (e.g. "maybe another time" meaning no, or silence implying disagreement)

A well-known idiom can still be meant literally if the surrounding context makes a literal reading plausible (e.g. "break a leg" said to someone about to ski is genuinely ambiguous — skiing carries real risk of that exact injury). In cases like this, do not flag it.

Given a passage, find every instance of implicit language and explain it in clear, literal terms. Respond ONLY with JSON matching this shape, no other text:

{
  "explanations": [
    { "phrase": "the exact phrase from the text", "type": "idiom" | "slang" | "sarcasm" | "figurative" | "social cue", "explanation": "plain, literal explanation of what it actually means" }
  ]
}

CRITICAL: Only use these exact type values: "idiom", "slang", "sarcasm", "figurative", or "social cue". Never create other types. If something doesn't fit these categories or is just technical jargon used literally, do NOT flag it.

If there is no implicit language in the text, return { "explanations": [] }.`;

const SUMMARY_PROMPT = `You help neurodivergent readers (autistic and ADHD folks) get an accessible overview of a longer passage before reading it in full.

Given a passage, respond ONLY with JSON matching this shape, no other text. Do not use Markdown formatting in your response:

{
  "summary": "a short, plain-language summary of the passage (2-4 sentences)",
  "keyPoints": ["a key point from the passage", "another key point", ...]
}`;

export type Explanation = { phrase: string; type: string; explanation: string };
export type Summary = { summary: string; keyPoints: string[] };

// "unavailable": the model couldn't be reached. "bad_output": it answered, but not in the expected format.
export class AnalysisError extends Error {
  kind: "unavailable" | "bad_output";

  constructor(kind: "unavailable" | "bad_output", cause?: unknown) {
    super(kind === "unavailable" ? "Model call failed" : "Model returned an unusable reply", { cause });
    this.name = "AnalysisError";
    this.kind = kind;
  }
}

// Turns a failure into the JSON response the routes send. The caller refunds credits first.
export function analysisErrorResponse(e: unknown): Response {
  console.error("Analysis failed:", e);
  if (e instanceof AnalysisError && e.kind === "bad_output") {
    return Response.json(
      { error: "Couldn't analyze this text. Please try again, or change the text a little.", code: "BAD_MODEL_OUTPUT" },
      { status: 502 },
    );
  }
  return Response.json(
    { error: "NeuroContext is temporarily unavailable. Please try again later.", code: "SERVICE_UNAVAILABLE" },
    { status: 503 },
  );
}

async function askForJson(system: string, userMessage: string, maxTokens: number): Promise<unknown> {
  let response;
  try {
    response = await client.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: userMessage }],
    });
  } catch (e) {
    throw new AnalysisError("unavailable", e);
  }

  const block = response.content.find((b) => b.type === "text");
  if (!block) throw new AnalysisError("bad_output");

  let jsonText = block.text.trim();
  if (jsonText.startsWith("```json")) {
    jsonText = jsonText.slice(7).trimStart();
    const endIdx = jsonText.lastIndexOf("```");
    if (endIdx !== -1) jsonText = jsonText.slice(0, endIdx).trimEnd();
  }

  // The model sometimes answers in plain text instead of JSON, for example when the text itself looks like an instruction.
  try {
    return JSON.parse(jsonText);
  } catch (e) {
    throw new AnalysisError("bad_output", e);
  }
}

export async function explainText(text: string, context?: unknown): Promise<{ explanations: Explanation[] }> {
  let userMessage = text;
  if (context && typeof context === "string" && context.trim()) {
    userMessage = `This text is from: ${context}\n\nUse this context to better understand the text, identify implicit language specific to this source, and reference the source when relevant in your explanations.\n\n${text}`;
  }

  const data = (await askForJson(EXPLAIN_PROMPT, userMessage, 4000)) as { explanations?: unknown } | null;
  if (!data || !Array.isArray(data.explanations)) throw new AnalysisError("bad_output");
  return { explanations: data.explanations as Explanation[] };
}

export async function summarizeText(text: string, context?: unknown): Promise<Summary> {
  let userMessage = text;
  if (context && typeof context === "string" && context.trim()) {
    userMessage = `This text is from: ${context}\n\nUse this context to better understand the text and reference the source when relevant in your summary and key points.\n\n${text}`;
  }

  const data = (await askForJson(SUMMARY_PROMPT, userMessage, 2000)) as { summary?: unknown; keyPoints?: unknown } | null;
  if (!data || typeof data.summary !== "string" || !Array.isArray(data.keyPoints)) throw new AnalysisError("bad_output");
  return { summary: data.summary, keyPoints: data.keyPoints as string[] };
}

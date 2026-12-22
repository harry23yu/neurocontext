// Must come before "pdf-parse": it sets up DOMMatrix, which pdf-parse needs when it loads, and
// it makes the deployed function include the @napi-rs/canvas files. Without it, /api/pdf crashes on Vercel.
import "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import { extensionPreflight, withExtensionCors } from "@/app/lib/cors";
import { checkRateLimit } from "@/app/lib/rate-limit";
import { PDF_MAX_BYTES, PDF_MAX_CHARS } from "@/app/lib/limits";

export function OPTIONS(request: Request) {
  return extensionPreflight(request);
}

export async function POST(request: Request) {
  return withExtensionCors(request, await handlePost(request));
}

const PDF_REQUESTS_PER_HOUR = 20;

async function handlePost(request: Request) {
  if (!(await checkRateLimit("pdf", PDF_REQUESTS_PER_HOUR))) {
    return Response.json(
      { error: "Too many PDF uploads. Please try again in an hour." },
      { status: 429 },
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return Response.json({ error: "Missing 'file' field" }, { status: 400 });
  }

  if (file.type !== "application/pdf") {
    return Response.json({ error: "File must be a PDF" }, { status: 400 });
  }

  if (file.size > PDF_MAX_BYTES) {
    return Response.json({ error: "PDF must be 500 KB or smaller" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    if (result.text.length > PDF_MAX_CHARS) {
      return Response.json(
        { error: `PDF text can't be longer than ${PDF_MAX_CHARS.toLocaleString("en-US")} characters.` },
        { status: 400 },
      );
    }
    return Response.json({ text: result.text });
  } finally {
    await parser.destroy();
  }
}

// Input limits shared by the browser and the API routes.
export const TEXT_MAX_CHARS = 1000;
export const CONTEXT_MAX_CHARS = 10000;
export const PDF_MAX_CHARS = 10000;
export const PDF_MAX_BYTES = 500 * 1024;

export function maxCharsForMode(mode: unknown): number {
  if (mode === "context") return CONTEXT_MAX_CHARS;
  if (mode === "pdf") return PDF_MAX_CHARS;
  return TEXT_MAX_CHARS;
}

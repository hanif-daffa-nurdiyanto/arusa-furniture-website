import "server-only";

type PublicContentCode = "CONTENT_NOT_PUBLISHED" | "CONTENT_UNAVAILABLE" | "CONTENT_NOT_FOUND" | "CONTENT_VERSION_CHANGED" | "INVALID_CONTENT_QUERY";
const errors: Record<PublicContentCode, { status: number; message: string }> = {
  CONTENT_NOT_PUBLISHED: { status: 503, message: "Content has not been published." },
  CONTENT_UNAVAILABLE: { status: 503, message: "Content is temporarily unavailable." },
  CONTENT_NOT_FOUND: { status: 404, message: "Content was not found." },
  CONTENT_VERSION_CHANGED: { status: 409, message: "Content has changed. Restart pagination without a cursor." },
  INVALID_CONTENT_QUERY: { status: 400, message: "The content query is invalid." },
};
class PublicContentError extends Error {
  readonly status: number;
  readonly code: PublicContentCode;
  constructor(code: PublicContentCode) { super(errors[code].message); this.code = code; this.status = errors[code].status; }
}
const publicContentResponse = async (operation: () => Promise<unknown>) => {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  try { return Response.json(await operation(), { headers }); }
  catch (cause) {
    const error = cause instanceof PublicContentError ? cause : new PublicContentError("CONTENT_UNAVAILABLE");
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers });
  }
};
export { PublicContentError, publicContentResponse };

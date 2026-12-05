import "server-only";

class CmsError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export { CmsError };

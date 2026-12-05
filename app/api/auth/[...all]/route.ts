import { getAuth } from "@/shared/server/auth";

const allowed = new Map([["/sign-in/email", "POST"], ["/sign-out", "POST"]]);

const handler = async (request: Request) => {
  const path = new URL(request.url).pathname.slice("/api/auth".length);
  if (allowed.get(path) !== request.method) return Response.json({ error: "Not found." }, { status: 404 });
  try {
    const response = await getAuth().handler(request);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return Response.json({ error: "Admin sign-in is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
};

export { handler as GET, handler as POST };

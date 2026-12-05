import { getAdmin } from "@/modules/admin/server";

const GET = async (request: Request) => {
  try {
    const admin = await getAdmin(request.headers);
    return Response.json(admin ? { admin } : { error: "Admin access required." }, { status: admin ? 200 : 401, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Admin access is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
};

export { GET };

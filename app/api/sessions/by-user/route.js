// app/api/sessions/by-user/route.js
import cloudinary from "@/lib/cloudinary";
import { NextResponse } from "next/server";
// export const runtime = "nodejs";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const tenant = searchParams.get("tenant") || "default";
  const user = searchParams.get("user"); // userId or anonymousId
  if (!user)
    return NextResponse.json(
      { ok: false, error: "missing user" },
      { status: 400 }
    );

  const expr = `resource_type:raw AND public_id:sessions/${tenant}/${user}/*`;
  const search = await cloudinary.search
    .expression(expr)
    .max_results(500)
    .execute();

  // Extract unique sessionIds
  const sessionIds = Array.from(
    new Set(
      (search.resources || []).map((r) => r.public_id.split("/")[3]) // 0:sessions 1:tenant 2:user 3:sessionId 4:ts
    )
  ).filter(Boolean);

  return NextResponse.json({ ok: true, sessions: sessionIds });
}

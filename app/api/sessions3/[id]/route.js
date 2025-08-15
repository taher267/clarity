import cloudinary from "@/lib/cloudinary";
import { NextResponse } from "next/server";

export async function GET(_req, { params }) {
  const { id: sessionId } = await params; // Next.js 15
  // match any tenant/user structure
  const expression = `resource_type:raw AND public_id:sessions/*/*/${sessionId}/*`;

  let resources = [];
  let next_cursor;
  do {
    const r = await cloudinary.search
      .expression(expression)
      .sort_by("public_id", "asc")
      .max_results(500)
      .next_cursor(next_cursor)
      .execute();
    resources = resources.concat(r.resources || []);
    next_cursor = r.next_cursor;
  } while (next_cursor);

  if (!resources.length) {
    return NextResponse.json(
      { ok: false, error: "Session not found" },
      { status: 404 }
    );
  }

  const events = [];
  for (const file of resources) {
    try {
      const resp = await fetch(file.secure_url, { cache: "no-store" });
      const json = await resp.json().catch(() => null);
      if (json?.events?.length) events.push(...json.events);
    } catch {
      console.error("[session] error fetching file:", file.secure_url);
    }
  }

  return NextResponse.json({
    ok: true,
    data: { sessionId, chunks: resources.length, events },
  });
}

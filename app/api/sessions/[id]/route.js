import cloudinary from "@/lib/cloudinary";
import { NextResponse } from "next/server";

// export const runtime = "nodejs";

export async function GET(_req, { params }) {
  const { id: sessionId } = await params;
  console.log("[session get] sessionId:", sessionId);
  if (!sessionId) {
    return NextResponse.json(
      { ok: false, error: "missing id" },
      { status: 400 }
    );
  }

  try {
    // Find all raw JSON batches under sessions/<sessionId>/
    const search = await cloudinary.search
      .expression(`resource_type:raw AND public_id:sessions/${sessionId}/*`)
      .sort_by("public_id", "asc")
      .max_results(200)
      .execute();

    const resources = search.resources || [];
    if (!resources.length) {
      return NextResponse.json(
        { ok: false, error: "no batches found" },
        { status: 404 }
      );
    }

    // Fetch and merge
    const all = [];
    for (const r of resources) {
      const res = await fetch(r.secure_url, { cache: "no-store" });
      const json = await res.json();
      all.push(json);
    }

    const merged = {
      sessionId,
      meta: all[0]?.meta || {},
      events: all.flatMap((x) => x.events || []),
    };

    return NextResponse.json({ ok: true, data: merged });
  } catch (e) {
    console.error("[session get] error:", e);
    return NextResponse.json(
      { ok: false, error: e?.message || "server error" },
      { status: 500 }
    );
  }
}

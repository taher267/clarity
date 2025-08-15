import cloudinary from "@/lib/cloudinary";
import { NextResponse } from "next/server";

// export const runtime = "nodejs";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  console.log("[sessions list] id:", id);

  try {
    // Get everything under sessions/*
    const search = await cloudinary.search
      .expression(
        `resource_type:raw AND (public_id:sessions/${id}/* OR public_id:sessions/sessions/${id}/*)`
      )
      .sort_by("public_id", "asc")
      .max_results(200)
      .execute();

    const resources = search.resources || [];
    // Extract sessionId from public_id: sessions/<sessionId>/<timestamp>
    const ids = Array.from(
      new Set(
        resources
          .map((r) => r.public_id)
          .map((id) => id.split("/")[1])
          .filter(Boolean)
      )
    );
    console.log("[sessions list] ids:", ids);

    return NextResponse.json({ ok: true, sessions: ids });
  } catch (e) {
    console.error("[sessions list] error:", e);
    return NextResponse.json(
      { ok: false, error: e?.message || "server error" },
      { status: 500 }
    );
  }
}

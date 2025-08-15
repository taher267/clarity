import cloudinary from "@/lib/cloudinary";
import { NextResponse } from "next/server";
// export const runtime = "nodejs";

export async function GET() {
  try {
    // Find all raw files under sessions/
    const search = await cloudinary.search
      .expression("resource_type:raw AND folder:sessions")
      .max_results(500)
      .execute();

    const resources = search.resources || [];

    // Extract sessionId from public_id
    const ids = Array.from(
      new Set(
        resources
          .map((r) => {
            // r.public_id example: sessions/sessions/<id>/<timestamp>
            const parts = r.public_id.split("/");
            // If "sessions/sessions", ID is parts[2]; else ID is parts[1]
            return parts[0] === "sessions" && parts[1] === "sessions"
              ? parts[2]
              : parts[1];
          })
          .filter(Boolean)
      )
    );

    return NextResponse.json({ ok: true, sessions: ids });
  } catch (e) {
    console.error("[sessions list] error:", e);
    return NextResponse.json(
      { ok: false, error: e?.message || "server error" },
      { status: 500 }
    );
  }
}

// app/api/users/route.js
import cloudinary from "@/lib/cloudinary";
import { NextResponse } from "next/server";
// export const runtime = "nodejs";

export async function GET() {
  try {
    const search = await cloudinary.search
      .expression("resource_type:raw AND folder:sessions")
      .max_results(500)
      .execute();

    const users = new Set();
    for (const r of search.resources || []) {
      const parts = r.public_id.split("/"); // sessions/<tenant>/<user>/<session>/<ts>
      if (parts[0] === "sessions" && parts.length >= 4) {
        users.add(`${parts[1]}::${parts[2]}`); // tenant::user
      }
    }
    const result = Array.from(users).map((s) => {
      const [tenant, user] = s.split("::");
      return { tenant, userId: user };
    });

    return NextResponse.json({ ok: true, users: result });
  } catch (e) {
    console.error("[users] error:", e);
    return NextResponse.json(
      { ok: false, error: e?.message || "server error" },
      { status: 500 }
    );
  }
}

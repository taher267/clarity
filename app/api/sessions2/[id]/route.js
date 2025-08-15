// app/api/session/[id]/route.js
import cloudinary from "@/lib/cloudinary";
export const runtime = "nodejs";

export async function GET(_req, { params }) {
  const { id } = await params; // Next 15
  try {
    const search = await cloudinary.search
      .expression(
        `resource_type:raw AND (public_id:sessions/${id}/* OR public_id:sessions/sessions/${id}/*)`
      )
      .sort_by("public_id", "asc")
      .max_results(200)
      .execute();

    const resources = search.resources || [];
    if (!resources.length) {
      return new Response(
        JSON.stringify({ ok: false, error: "no batches found" }),
        { status: 404 }
      );
    }

    const all = [];
    for (const r of resources) {
      const res = await fetch(r.secure_url, { cache: "no-store" });
      all.push(await res.json());
    }

    const merged = {
      sessionId: id,
      meta: all[0]?.meta || {},
      events: all.flatMap((x) => x.events || []),
    };

    return new Response(JSON.stringify({ ok: true, data: merged }), {
      status: 200,
    });
  } catch (e) {
    console.error("[session get] error:", e);
    return new Response(
      JSON.stringify({ ok: false, error: e?.message || "server error" }),
      { status: 500 }
    );
  }
}

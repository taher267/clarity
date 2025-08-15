import cloudinary from "@/lib/cloudinary";
export const runtime = "nodejs";
// api/sessions3/route.js
export async function GET() {
  // match anything under sessions/*
  const expression = `resource_type:raw AND public_id:sessions/*/*/*/*`;
  let resources = [];
  let next_cursor;
  do {
    const r = await cloudinary.search
      .expression(expression)
      .sort_by("public_id", "desc")
      .max_results(500)
      .next_cursor(next_cursor)
      .execute();
    resources = resources.concat(r.resources || []);
    next_cursor = r.next_cursor;
  } while (next_cursor);

  // public_id: sessions/<tenant>/<user>/<sessionId>/<ts>
  const sessionIds = Array.from(
    new Set(resources.map((r) => r.public_id.split("/")[3]).filter(Boolean))
  );

  return new Response(JSON.stringify({ ok: true, sessions: sessionIds }), {
    status: 200,
  });
}

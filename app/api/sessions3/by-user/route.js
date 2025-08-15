import cloudinary from "@/lib/cloudinary";
export const runtime = "nodejs";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const tenant = searchParams.get("tenant") || "default";
  const user = searchParams.get("user");
  if (!user)
    return new Response(JSON.stringify({ ok: false, error: "missing user" }), {
      status: 400,
    });

  const expression = `resource_type:raw AND public_id:sessions/${tenant}/${user}/*/*`;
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

  const sessionIds = Array.from(
    new Set(resources.map((r) => r.public_id.split("/")[3]).filter(Boolean))
  );

  return new Response(JSON.stringify({ ok: true, sessions: sessionIds }), {
    status: 200,
  });
}

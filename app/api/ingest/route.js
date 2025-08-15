// app/api/ingest/route.js
import cloudinary from "@/lib/cloudinary";

// export const runtime = "nodejs";
// export const dynamic = "force-dynamic";

function corsHeadersFrom(req) {
  const origin = req.headers.get("origin") || "*";
  const reqMethod = req.headers.get("access-control-request-method") || "POST";
  const reqHeaders =
    req.headers.get("access-control-request-headers") || "content-type";

  return {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": `POST, OPTIONS, ${reqMethod}`,
    "Access-Control-Allow-Headers": reqHeaders,
    "Access-Control-Max-Age": "86400",
  };
}

export async function OPTIONS(req) {
  console.log("[ingest] OPTIONS hit");
  return new Response(null, { status: 204, headers: corsHeadersFrom(req) });
}

export async function POST(req) {
  const cors = corsHeadersFrom(req);
  try {
    const body = await req.json();
    if (
      !body?.sessionId ||
      !Array.isArray(body.events) ||
      body.events.length === 0
    ) {
      return new Response(
        JSON.stringify({ ok: false, error: "invalid payload" }),
        {
          status: 400,
          headers: cors,
        }
      );
    }

    const publicId = `sessions/${body.sessionId}/${Date.now()}`;
    console.log("[ingest] publicId:", publicId);
    const dataUri = `data:application/json;base64,${Buffer.from(
      JSON.stringify(body)
    ).toString("base64")}`;
    // console.log("[ingest] dataUri:", dataUri);
    const uploadRes = await cloudinary.uploader.upload(dataUri, {
      resource_type: "raw",
      public_id: publicId,
      overwrite: false,
      folder: "sessions",
    });
    console.log("[ingest] uploadRes:", uploadRes);
    return new Response(JSON.stringify({ ok: true, id: uploadRes.public_id }), {
      status: 200,
      headers: cors,
    });
  } catch (e) {
    console.error("[ingest] error:", e);
    return new Response(
      JSON.stringify({ ok: false, error: e?.message || "server error" }),
      {
        status: 500,
        headers: cors,
      }
    );
  }
}

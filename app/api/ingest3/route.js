import Fingerprint from "@/ models/Fingerprint";
import cloudinary from "@/lib/cloudinary";
import { dbConnect } from "@/lib/dbConnect";
import moment from "moment";

export const runtime = "nodejs";

function corsHeadersFrom(req) {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}
export async function OPTIONS(req) {
  return new Response(null, { status: 204, headers: corsHeadersFrom(req) });
}

async function readJsonSafe(req) {
  const ct = (req.headers.get("content-type") || "").toLowerCase();
  if (ct.includes("application/json")) {
    try {
      return await req.json();
    } catch {}
  }
  const text = await req.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function POST(req) {
  const cors = corsHeadersFrom(req);
  try {
    const body = await readJsonSafe(req);
    if (
      !body ||
      !body.sessionId ||
      !Array.isArray(body.events) ||
      body.events.length === 0
    ) {
      return new Response(
        JSON.stringify({ ok: false, error: "invalid or empty payload" }),
        {
          status: 400,
          headers: cors,
        }
      );
    }
    const { events, user, ...rest } = body;
    console.log("[ingest] rest:", rest);
    const tenant = (body.user?.tenant || "default").toString();
    const userFolder = (
      body.user?.userId ||
      body.user?.anonymousId ||
      "anonymous"
    ).toString();

    // NOTE: If you have a Cloudinary preset that already sets folder="sessions",
    // use: const publicId = `${tenant}/${userFolder}/${body.sessionId}/${Date.now()}`
    // Otherwise keep explicit "sessions/" here:
    const publicId = `sessions/${tenant}/${userFolder}/${
      body.sessionId
    }/${Date.now()}`;
    // console.log("[ingest] publicId:", publicId);

    const dataUri = `data:application/json;base64,${Buffer.from(
      JSON.stringify(body)
    ).toString("base64")}`;
    const uploadRes = await cloudinary.uploader.upload(dataUri, {
      resource_type: "raw",
      public_id: publicId,
      overwrite: false,
    });

    console.log("[ingest] uploadRes:", {
      secure_url: uploadRes.secure_url,
      publicId,
    });
    const fingerprint = user?.fingerprint;
    if (fingerprint) {
      saveData({ fp: fingerprint });
    } else {
      console.log("[ingest] no fingerprint");
    }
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

async function saveData({ fp }) {
  try {
    await dbConnect();
    const date = moment().startOf("day").toDate();
    console.log("[saveData] date:", date, typeof date);
    console.log("[saveData] fp:", fp);
    await Fingerprint.updateOne(
      {
        date,
      },
      { $push: { fp } },
      { upsert: true }
    );
  } catch (error) {
    console.error("[saveData] error:", error);
  }
}

export async function GET(req) {
  const cors = corsHeadersFrom(req);
  try {
    const date = moment().startOf("day").toDate();
    const fingerprint = await Fingerprint.find({ date });
    return new Response(JSON.stringify({ ok: true, fingerprint }), {
      status: 200,
      headers: cors,
    });
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), {
      status: 500,
      headers: cors,
    });
    console.error("[getFingerprint] error:", error);
  }
}

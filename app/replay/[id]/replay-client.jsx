"use client";

import { useEffect, useRef, useState } from "react";

export default function ReplayClient({ sessionId }) {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        if (!window.rrwebPlayer && !window.RRWebPlayer) {
          await new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src =
              "https://cdn.jsdelivr.net/npm/rrweb-player@latest/dist/index.js";
            s.onload = () => resolve();
            s.onerror = () => reject(new Error("Failed to load rrweb-player"));
            document.head.appendChild(s);
          });
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href =
            "https://cdn.jsdelivr.net/npm/rrweb-player@latest/dist/style.css";
          document.head.appendChild(link);
        }

        const r = await fetch(`/api/sessions3/${sessionId}`, {
          cache: "no-store",
        });
        const json = await r.json();
        if (!json.ok) throw new Error(json.error || "Failed to load session");

        const events = json.data.events;

        const PlayerCtor = window.rrwebPlayer || window.RRWebPlayer;
        if (!PlayerCtor) throw new Error("rrweb-player not loaded");

        new PlayerCtor({
          target: containerRef.current,
          props: { events, showController: true, autoPlay: true },
        });
      } catch (e) {
        setError(e.message || "Replay error");
      }
    })();
  }, [sessionId]);

  if (error) return <p style={{ color: "crimson" }}>{error}</p>;
  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: 600, border: "1px solid #eee" }}
    />
  );
}

"use client";

import { useEffect, useRef } from "react";
import { record } from "rrweb";
import { v4 as uuidv4 } from "uuid";

const BATCH_MS = 4000;

export default function Recorder() {
  const bufferRef = useRef([]);
  const sessionIdRef = useRef(uuidv4());
  const timerRef = useRef(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    // Start rrweb recording
    const stop = record({
      emit(event) {
        bufferRef.current.push(event);
      },
      // Example: maskInputOptions: { password: true, text: false },
    });

    // Flush batched events
    async function flush(reason) {
      const events = bufferRef.current;
      if (!events.length) return;
      bufferRef.current = [];

      const payload = {
        sessionId: sessionIdRef.current,
        meta: {
          url: location.href,
          ua: navigator.userAgent,
          screen: { w: window.innerWidth, h: window.innerHeight },
          tzOffset: new Date().getTimezoneOffset(),
          startedAt: performance.timing?.navigationStart || Date.now(),
          reason,
        },
        events,
      };

      try {
        if (reason === "unload" && "sendBeacon" in navigator) {
          const blob = new Blob([JSON.stringify(payload)], {
            type: "application/json",
          });
          navigator.sendBeacon("/api/ingest", blob);
        } else {
          await fetch("/api/ingest", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            keepalive: reason === "unload",
          });
        }
      } catch {
        // Ignore errors for MVP
      }
    }

    // Send every few seconds
    timerRef.current = setInterval(() => flush("interval"), BATCH_MS);

    // Flush on unload
    const onUnload = () => flush("unload");
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush("unload");
    });

    return () => {
      stop();
      if (timerRef.current) clearInterval(timerRef.current);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, []);

  return null;
}

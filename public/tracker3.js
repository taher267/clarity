(function () {
  var current =
    document.currentScript || document.scripts[document.scripts.length - 1];
  var base = current ? new URL(current.src).origin : location.origin;

  var userId = current?.dataset.userId || null;
  var tenant = current?.dataset.tenant || "default";

  function uuidv4() {
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, function (c) {
      return (
        c ^
        (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
      ).toString(16);
    });
  }

  // Anonymous/browser-level id (persists across visits on same browser)
  var anonKey = "_tracker_anonymous_id";
  var anonymousId = localStorage.getItem(anonKey) || uuidv4();
  localStorage.setItem(anonKey, anonymousId);

  // Session-level id (new each load)
  var sessionId = uuidv4();
  var buf = [];

  // ---------- FingerprintJS integration ----------
  // Cache in sessionStorage to avoid repeated network/computation per tab
  var fpCacheKey = "_tracker_fp_visitorId";
  var fingerprintPromise = (async function () {
    try {
      var cached = sessionStorage.getItem(fpCacheKey);
      if (cached) return cached;

      // Load FP library
      await new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src =
          "https://cdn.jsdelivr.net/npm/@fingerprintjs/fingerprintjs@4/dist/fp.min.js";
        s.async = true;
        s.onload = resolve;
        s.onerror = function () {
          reject(new Error("Failed to load FingerprintJS"));
        };
        document.head.appendChild(s);
      });

      // Initialize + get visitorId
      // global is FingerprintJS; create() returns a promise
      var fp = await FingerprintJS.load();
      var result = await fp.get();
      var visitorId = result?.visitorId || null;

      if (visitorId) sessionStorage.setItem(fpCacheKey, visitorId);
      return visitorId;
    } catch (e) {
      // Non-fatal: just proceed without a fingerprint
      return null;
    }
  })();
  // ------------------------------------------------

  function loadRRWeb(cb) {
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/rrweb@latest/dist/rrweb.min.js";
    s.onload = function () {
      cb(window.rrweb && window.rrweb.record);
    };
    s.onerror = function () {
      console.error("[tracker2] failed to load rrweb");
    };
    document.head.appendChild(s);
  }

  async function buildPayload(reason) {
    // Try to get fingerprint, but don't block for too long
    var fingerprint = null;
    try {
      fingerprint = await Promise.race([
        fingerprintPromise,
        new Promise(function (resolve) {
          setTimeout(function () {
            resolve(null);
          }, 1500);
        }),
      ]);
    } catch (_) {}

    return {
      sessionId,
      user: { userId, anonymousId, tenant, fingerprint }, // ← add fingerprint here
      meta: { url: location.href, ua: navigator.userAgent, reason },
      events: buf,
    };
  }

  async function send(reason) {
    if (!buf.length) return;

    var payload = await buildPayload(reason);
    buf = [];

    var url = base + "/api/ingest3"; // your endpoint
    if (reason === "unload" && navigator.sendBeacon) {
      try {
        var blob = new Blob([JSON.stringify(payload)], {
          type: "application/json",
        });
        navigator.sendBeacon(url, blob);
        return;
      } catch (e) {}
    }

    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: reason === "unload",
      mode: "cors",
    }).catch(function (err) {
      console.error("[tracker2] ingest error", err);
    });
  }

  function start(record) {
    if (!record) {
      console.error("[tracker2] rrweb record missing");
      return;
    }

    record({
      emit: function (ev) {
        buf.push(ev);
      },
    });

    setInterval(function () {
      send("interval");
    }, 4000);
    addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") send("unload");
    });
    addEventListener("pagehide", function () {
      send("unload");
    });
    addEventListener("beforeunload", function () {
      send("unload");
    });

    // Log after fingerprint resolves (non-blocking)
    fingerprintPromise.then(function (fp) {
      console.log(
        "[tracker2] sessionId:",
        sessionId,
        "userId:",
        userId,
        "anon:",
        anonymousId,
        "tenant:",
        tenant,
        "fingerprint:",
        fp || "(none)"
      );
    });
  }

  loadRRWeb(start);
})();

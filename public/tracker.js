(function () {
  // Resolve base from the script tag so it works on any page/origin
  var current =
    document.currentScript ||
    (function () {
      var scripts = document.getElementsByTagName("script");
      return scripts[scripts.length - 1];
    })();
  var base = current ? new URL(current.src).origin : location.origin;

  // Canonical uuid v4 one-liner (no extra parentheses)
  function uuidv4() {
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, function (c) {
      return (
        c ^
        (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
      ).toString(16);
    });
  }

  var sid = uuidv4();
  var buf = [];
  var timer = null;

  function loadRRWeb(cb) {
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/rrweb@latest/dist/rrweb.min.js";
    s.onload = function () {
      cb(window.rrweb && window.rrweb.record);
    };
    s.onerror = function () {
      console.error("[tracker] failed to load rrweb");
    };
    document.head.appendChild(s);
  }

  function send(reason) {
    if (!buf.length) return;

    var payload = {
      sessionId: sid,
      meta: { url: location.href, ua: navigator.userAgent, reason: reason },
      events: buf,
    };
    buf = [];

    var url = base + "/api/ingest";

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
    })
      .then(function (r) {
        if (!r.ok) console.error("[tracker] ingest failed", r.status);
      })
      .catch(function (err) {
        console.error("[tracker] ingest error", err);
      });
  }

  function start(record) {
    if (!record) {
      console.error("[tracker] rrweb record missing");
      return;
    }
    record({
      emit: function (ev) {
        buf.push(ev);
      },
    });

    timer = setInterval(function () {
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

    console.log("[tracker] sessionId:", sid);
  }

  loadRRWeb(start);
})();

(function () {
  var current =
    document.currentScript ||
    document.getElementsByTagName("script").item(document.scripts.length - 1);
  var base = current ? new URL(current.src).origin : location.origin;

  // from HTML attribute (preferred) or anonymous cookie/localStorage
  var userId = (current && current.dataset.userId) || null;
  var tenant = (current && current.dataset.tenant) || "default";

  function uuidv4() {
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) =>
      (
        c ^
        (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))
      ).toString(16)
    );
  }

  // Persist anonymousId per browser so multiple pageviews share it
  var anonKey = "_claritylite_anonymous_id";
  var anonymousId = localStorage.getItem(anonKey) || uuidv4();
  localStorage.setItem(anonKey, anonymousId);

  // New session per page load (or persist if you prefer)
  var sessionId = uuidv4();
  var buf = [];

  function loadRRWeb(cb) {
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/rrweb@latest/dist/rrweb.min.js";
    s.onload = function () {
      cb(window.rrweb && window.rrweb.record);
    };
    document.head.appendChild(s);
  }

  function send(reason) {
    if (!buf.length) return;
    var payload = {
      sessionId,
      user: { userId, anonymousId, tenant },
      meta: { url: location.href, ua: navigator.userAgent, reason },
      events: buf,
    };
    buf = [];
    fetch(base + "/api/ingest2", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: reason === "unload",
      mode: "cors",
    });
  }

  function start(record) {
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
    console.log(
      "[tracker] sessionId:",
      sessionId,
      "userId:",
      userId,
      "anonymousId:",
      anonymousId
    );
  }

  loadRRWeb(start);
})();

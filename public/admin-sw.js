// Minimal service worker so the admin panel can be installed as an app.
// Network-first: never serves stale business data; only shows an offline note when there is no connection.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(
    fetch(e.request).catch(
      () => new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;background:#071D2B;color:#fff;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h2>इंटरनेट नाही</h2><p>कनेक्शन आल्यावर पुन्हा उघडा.</p></div>',
        { headers: { "Content-Type": "text/html; charset=utf-8" } },
      ),
    ),
  );
});

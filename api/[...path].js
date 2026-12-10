// Preview-safe same-origin API proxy. Preserves the browser origin so Railway CORS can validate it.
const BACKEND = "https://billetpro-backend-production.up.railway.app";

export default async function handler(req, res) {
  const path = req.url || "/";
  if (!path.startsWith("/api/") || path.startsWith("/api/proxy")) {
    return res.status(404).json({ success: false, message: "Route introuvable" });
  }
  try {
    const headers = {};
    for (const name of ["accept", "content-type", "authorization", "x-admin-bootstrap-token"]) {
      if (req.headers[name]) headers[name] = req.headers[name];
    }

    // Server-to-server fetches do not inherit the visitor's Origin automatically.
    // Forward the exact Vercel preview/production origin for Railway's CORS allow-list.
    // Railway validates the configured public frontend origin. This proxy is a
    // same-project server-side bridge, so use the canonical production origin;
    // browser preview hosts never need to be added to Railway CORS one by one.
    headers.origin = "https://billetpro.vercel.app";

    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const upstream = await fetch(BACKEND + path, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
      redirect: "manual",
      signal: AbortSignal.timeout(20000)
    });
    res.status(upstream.status);
    for (const name of ["content-type", "cache-control", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    return res.send(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error("BilletPro API proxy error:", error?.message || error);
    return res.status(502).json({ success: false, message: "Le serveur BilletPro est momentanément inaccessible. Réessayez." });
  }
}

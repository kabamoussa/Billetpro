// Same-origin proxy for BilletPro preview API calls.
// Production Railway service and its environment variables are not modified.
const BACKEND = "https://billetpro-backend-production.up.railway.app";

export default async function handler(req, res) {
  const incoming = new URL(req.url || "/", "http://localhost");
  const path = incoming.pathname + incoming.search;

  if (!path.startsWith("/api/")) {
    return res.status(404).json({ success: false, message: "Route introuvable" });
  }

  try {
    const headers = {};
    for (const name of ["accept", "content-type", "authorization", "x-admin-bootstrap-token"]) {
      if (req.headers[name]) headers[name] = req.headers[name];
    }

    const chunks = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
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
    const payload = Buffer.from(await upstream.arrayBuffer());
    return res.send(payload);
  } catch (error) {
    console.error("BilletPro preview API proxy failed:", error?.message || error);
    return res.status(502).json({
      success: false,
      message: "Le serveur BilletPro est momentanément inaccessible. Réessayez."
    });
  }
}

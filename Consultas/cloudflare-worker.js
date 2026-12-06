const DELEGATES = ["TOSCANO","RUMY","NENO","JOSE","BINETA","MARCELO","JUANMA","RAFA"];

const cors = origin => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    // El único origen autorizado para enviar consultas es la web pública de GitHub Pages.
    // Se valida también el preflight CORS antes de procesar el POST.
    const allowedOrigins = ["https://titinoytitinamarcob-sudo.github.io"];
    if (!allowedOrigins.includes(origin)) {
      return new Response("Origin not allowed", {
        status: 403,
        headers: { "Vary": "Origin", "Access-Control-Allow-Origin": "null" }
      });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { ...cors(origin), "Access-Control-Max-Age": "86400" }
      });
    }

    const url = new URL(request.url);
    if (url.pathname === "/list" && request.method === "GET") {
      const result = await env.DB.prepare(
        "SELECT id, recipient, category, full_name, phone, question, created_at FROM consultations ORDER BY created_at DESC"
      ).all();
      return json({ ok: true, consultations: result.results || [] }, 200, origin);
    }

    if (url.pathname === "/get" && request.method === "GET") {
      const id = String(url.searchParams.get("id") || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Consulta no válida" }, 400, origin);
      const item = await env.DB.prepare(
        "SELECT id, recipient, category, full_name, phone, question, created_at FROM consultations WHERE id = ?"
      ).bind(id).first();
      return item ? json({ ok: true, consultation: item }, 200, origin) : json({ error: "La consulta ya no existe o ha sido resuelta." }, 404, origin);
    }

    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Invalid JSON" }, 400, origin); }

    if (url.pathname === "/activate") {
      const id = String(body.id || "").toUpperCase();
      const code = String(body.code || "");
      if (!DELEGATES.includes(id) || !code) return json({ error: "Datos no válidos" }, 400, origin);
      const expected = env["CODE_" + id];
      if (!expected || !safeEqual(code, expected)) return json({ error: "Código incorrecto" }, 403, origin);
      return json({ externalId: "ugt-" + id.toLowerCase() }, 200, origin);
    }

    if (url.pathname === "/resolve") {
      const id = String(body.id || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Consulta no válida" }, 400, origin);
      const result = await env.DB.prepare("DELETE FROM consultations WHERE id = ?").bind(id).run();
      return json({ ok: true, deleted: result.meta?.changes > 0 }, 200, origin);
    }

    if (url.pathname === "/send") {
      const recipient = String(body.recipient || "").toUpperCase();
      const category = String(body.category || "").slice(0, 40);
      const fullName = String(body.fullName || "").trim();
      const phone = String(body.phone || "").trim();
      const question = String(body.question || "").trim();
      if (body.website) return json({ ok: true }, 200, origin);
      if (!DELEGATES.includes(recipient) || !fullName || fullName.length > 120 || !/^[0-9+() .-]{7,25}$/.test(phone) || !question || question.length > 1800) {
        return json({ error: "Consulta no válida" }, 400, origin);
      }

      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO consultations (id, recipient, category, full_name, phone, question, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(id, recipient, category, fullName, phone, question, createdAt).run();

      const delegateNames = {
        TOSCANO: "Toscano", RUMY: "Rumy", NENO: "Neno", JOSE: "Jose",
        BINETA: "Bineta", MARCELO: "Marcelo", JUANMA: "Juanma", RAFA: "Rafa"
      };
      const primaryIds = ["ugt-" + recipient.toLowerCase()];
      let coordinationIds = [];
      if (recipient === "TOSCANO" || recipient === "RUMY") coordinationIds = ["ugt-neno"];
      else if (recipient !== "NENO") coordinationIds = ["ugt-toscano", "ugt-rumy", "ugt-neno"];

      const title = "UGT · Nueva consulta";
      const primaryContent = `${category}: ${question}`.slice(0, 1900);
      const coordinationContent = `Destinatario original: ${delegateNames[recipient]}\n${category}: ${question}`.slice(0, 1900);
      const detailUrl = `${env.PUBLIC_SITE_URL}recibidas.html?id=${encodeURIComponent(id)}`;
      const makePayload = (ids, content) => ({
        app_id: env.ONESIGNAL_APP_ID,
        include_aliases: { external_id: ids },
        target_channel: "push",
        headings: { es: title, en: title },
        contents: { es: content, en: content },
        url: detailUrl
      });
      const notifications = [makePayload(primaryIds, primaryContent)];
      if (coordinationIds.length) notifications.push(makePayload(coordinationIds, coordinationContent));
      // La consulta ya está guardada en D1. Las notificaciones se envían
      // en segundo plano para que OneSignal nunca bloquee la respuesta al formulario.
      const sendNotifications = async () => {
        const results = await Promise.all(notifications.map(async payload => {
          try {
            const result = await fetch("https://api.onesignal.com/notifications", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Authorization": `Key ${env.ONESIGNAL_REST_API_KEY}` },
              body: JSON.stringify(payload),
              signal: AbortSignal.timeout(10000)
            });
            const responseBody = await result.json().catch(() => ({}));
            if (!result.ok) console.error("OneSignal rechazó la notificación:", result.status, responseBody);
          } catch (error) {
            console.error("Error enviando notificación OneSignal:", error?.message || error);
          }
        }));
      };
      ctx.waitUntil(sendNotifications());
      return json({ ok: true, id, notificationsQueued: true }, 200, origin);
}

    return json({ error: "Not found" }, 404, origin);
  }
};

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let n = 0;
  for (let i = 0; i < a.length; i++) n |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return n === 0;
}

const DELEGATES = ["TOSCANO","RUMY","NENO","JOSE","BINETA","MARCELO","JUANMA","RAFA"];

const cors = origin => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim());

    if (!allowed.includes(origin)) {
      return new Response("Origin not allowed", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors(origin) });
    }

    const url = new URL(request.url);

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, origin);
    }

    if (url.pathname === "/activate") {
      const id = String(body.id || "").toUpperCase();
      const code = String(body.code || "");

      if (!DELEGATES.includes(id) || !code) {
        return json({ error: "Datos no válidos" }, 400, origin);
      }

      const expected = env["CODE_" + id];

      if (!expected || !safeEqual(code, expected)) {
        return json({ error: "Código incorrecto" }, 403, origin);
      }

      return json({ externalId: "ugt-" + id.toLowerCase() }, 200, origin);
    }

    if (url.pathname === "/send") {
      const recipient = String(body.recipient || "").toUpperCase();
      const category = String(body.category || "").slice(0, 40);
      const question = String(body.question || "").trim();

      if (body.website) {
        return json({ ok: true }, 200, origin);
      }

      if (!DELEGATES.includes(recipient) || !question || question.length > 1800) {
        return json({ error: "Consulta no válida" }, 400, origin);
      }

      // Distribución privada:
      // - Toscano recibe sus consultas y Neno recibe una copia.
      // - Rumy recibe sus consultas y Neno recibe una copia.
      // - Neno recibe en exclusiva las consultas dirigidas a él.
      // - Los demás delegados: coordinación (Toscano, Rumy y Neno).
      // El destinatario original no recibe información sobre las copias privadas.
      const ids = recipient === "TOSCANO"
        ? ["ugt-toscano", "ugt-neno"]
        : recipient === "RUMY"
        ? ["ugt-rumy", "ugt-neno"]
        : recipient === "NENO"
        ? ["ugt-neno"]
        : ["ugt-toscano", "ugt-rumy", "ugt-neno"];

      const delegateNames = {
        TOSCANO: "Toscano",
        RUMY: "Rumy",
        NENO: "Neno",
        JOSE: "Jose",
        BINETA: "Bineta",
        MARCELO: "Marcelo",
        JUANMA: "Juanma",
        RAFA: "Rafa"
      };

      const title = "UGT · Nueva consulta";
      const primaryLine = `Destinatario original: ${delegateNames[recipient]}`;
      const content = `${primaryLine}\n${category}: ${question}`.slice(0, 1900);

      const payload = {
        app_id: env.ONESIGNAL_APP_ID,
        include_aliases: { external_id: ids },
        target_channel: "push",
        headings: { es: title, en: title },
        contents: { es: content, en: content },
        url: env.PUBLIC_SITE_URL
      };

      const result = await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Key ${env.ONESIGNAL_REST_API_KEY}`
        },
        body: JSON.stringify(payload)
      });

      const response = await result.json().catch(() => ({}));

      if (!result.ok) {
        return json(
          { error: "El servicio de notificaciones no ha aceptado el envío." },
          502,
          origin
        );
      }

      return json({ ok: true, id: response.id || null }, 200, origin);
    }

    return json({ error: "Not found" }, 404, origin);
  }
};

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors(origin),
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;

  let n = 0;
  for (let i = 0; i < a.length; i++) {
    n |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return n === 0;
}

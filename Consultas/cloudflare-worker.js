const DELEGATES = ["TOSCANO","RUMY","NENO","JOSE","BINETA","MARCELO","JUANMA","RAFA"];
const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_TOTAL_SIZE = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf","jpg","jpeg","png","webp","txt","doc","docx","xls","xlsx"]);
const ALLOWED_MIME = new Set([
  "application/pdf","image/jpeg","image/png","image/webp","text/plain",
  "application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/octet-stream"
]);

const cors = origin => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
});

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const configuredOrigins = (env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
    const publicOrigin = (() => {
      try { return new URL(env.PUBLIC_SITE_URL || "").origin; } catch { return ""; }
    })();
    // Orígenes oficiales desde los que se sirve la bandeja de consultas.
    const knownOrigins = [
      "https://titinoytitinamarcob-sudo.github.io",
      "https://titinoytitinamarcob-sudo.github.io/UGT/Consultas"
    ];
    const allowed = new Set([...configuredOrigins, publicOrigin, ...knownOrigins].filter(Boolean));
    // Vercel genera dominios de despliegue distintos para previews y ramas.
    // Se acepta cualquier origen HTTPS de vercel.app para que el preflight
    // de /login no quede bloqueado cuando cambia el alias del despliegue.
    const requestUrl = new URL(request.url);
    const isVercelPreview = /^https:\/\/(?:[a-z0-9-]+\.)*vercel\.app$/i.test(origin);
    // La bandeja puede abrirse desde distintas instalaciones HTTPS (GitHub Pages,
    // WebAPK y despliegues de vista previa). CORS no sustituye la autenticación:
    // /login valida INBOX_PASSWORD y el resto de rutas protegidas exige Bearer.
    const inboxPaths = ["/login", "/list", "/get", "/file", "/resolve"];
    const isSecureInboxOrigin = inboxPaths.includes(requestUrl.pathname) &&
      /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(origin);
    const isDirectFileDownload = requestUrl.pathname === "/file" && request.method === "GET";
    if (!allowed.has(origin) && !isVercelPreview && !isSecureInboxOrigin && !(isDirectFileDownload && !origin)) {
      console.error("[UGT Consultas] Origen rechazado:", origin, "Orígenes configurados:", [...allowed]);
      return new Response("Origin not allowed", { status: 403, headers: { "Vary": "Origin" } });
    }
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(origin) });

    const url = new URL(request.url);

    // La bandeja y los adjuntos requieren la clave común del equipo.
    if (url.pathname === "/login" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Solicitud no válida" }, 400, origin); }
      const supplied = String(body.password || "");
      const expected = String(env.INBOX_PASSWORD || "");
      if (!expected) return json({ error: "La clave de acceso aún no está configurada." }, 503, origin);
      if (!safeEqual(supplied, expected)) return json({ error: "Clave incorrecta." }, 401, origin);
      return json({ ok: true }, 200, origin);
    }
    const protectedPaths = ["/list", "/get", "/file", "/resolve"];
    if (protectedPaths.includes(url.pathname)) {
      const supplied = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const expected = String(env.INBOX_PASSWORD || "");
      if (!expected || !supplied || !safeEqual(supplied, expected)) return json({ error: "Acceso no autorizado. Introduce la clave del equipo." }, 401, origin);
    }

    if (url.pathname === "/file" && request.method === "GET") {
      const id = String(url.searchParams.get("id") || "");
      const fileId = String(url.searchParams.get("fileId") || "");
      if (!validId(id) || !validId(fileId)) return json({ error: "Archivo no válido" }, 400, origin);
      const attachment = await env.DB.prepare(
        "SELECT id, consultation_id, r2_key AS object_key, filename AS file_name, content_type AS mime_type FROM consultation_attachments WHERE id = ? AND consultation_id = ?"
      ).bind(fileId, id).first();
      if (!attachment) return json({ error: "El archivo no existe o la consulta ya no está disponible." }, 404, origin);
      const object = await env.FILES.get(attachment.object_key);
      if (!object) return json({ error: "El archivo ya no está disponible." }, 404, origin);
      const safeName = attachment.file_name.replace(/[\r\n"]/g, "_").replace(/\\/g, "_");
      const headers = new Headers(cors(origin));
      headers.set("Content-Type", attachment.mime_type || "application/octet-stream");
      headers.set("Content-Disposition", `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(attachment.file_name)}`);
      headers.set("Cache-Control", "private, no-store");
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(object.body, { headers });
    }

    if (url.pathname === "/list" && request.method === "GET") {
      const result = await env.DB.prepare(
        "SELECT id, recipient, category, question, created_at FROM consultations ORDER BY created_at DESC"
      ).all();
      const consultations = result.results || [];
      const attachments = await getAttachments(env.DB, consultations.map(item => item.id));
      for (const item of consultations) item.attachments = attachments[item.id] || [];
      return json({ ok: true, consultations }, 200, origin);
    }

    if (url.pathname === "/get" && request.method === "GET") {
      const id = String(url.searchParams.get("id") || "");
      if (!validId(id)) return json({ error: "Consulta no válida" }, 400, origin);
      const item = await env.DB.prepare(
        "SELECT id, recipient, category, question, created_at FROM consultations WHERE id = ?"
      ).bind(id).first();
      if (!item) return json({ error: "La consulta ya no existe o ha sido resuelta." }, 404, origin);
      const attachments = await getAttachments(env.DB, [id]);
      item.attachments = attachments[id] || [];
      return json({ ok: true, consultation: item }, 200, origin);
    }

    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

    if (url.pathname === "/send") {
      let recipient, category, question, website, files = [], audioFile = null;
      try {
        if ((request.headers.get("Content-Type") || "").includes("multipart/form-data")) {
          const form = await request.formData();
          recipient = form.get("recipient");
          category = form.get("category");
          question = form.get("question");
          website = form.get("website");
          files = form.getAll("files").filter(file => file && typeof file.arrayBuffer === "function" && file.size > 0);
          const submittedAudio = form.get("audio");
          if (submittedAudio && typeof submittedAudio.arrayBuffer === "function" && submittedAudio.size > 0) audioFile = submittedAudio;
        } else {
          const body = await request.json();
          recipient = body.recipient; category = body.category; question = body.question; website = body.website;
        }
      } catch {
        return json({ error: "No se han podido leer los datos del formulario." }, 400, origin);
      }
      recipient = String(recipient || "").toUpperCase();
      category = String(category || "").slice(0, 40);
      question = String(question || "").trim();
      if (website) return json({ ok: true }, 200, origin);
      if (!DELEGATES.includes(recipient) || (!question && !audioFile) || question.length > 1800) {
        return json({ error: "Consulta no válida" }, 400, origin);
      }
      if (files.length > MAX_FILES) return json({ error: "Puedes adjuntar un máximo de 5 archivos, además del mensaje de audio." }, 400, origin);
      if (audioFile) files.push(audioFile);

      let totalSize = 0;
      for (const file of files) {
        totalSize += file.size;
        const extension = String(file.name || "").split(".").pop().toLowerCase();
        const mime = String(file.type || "application/octet-stream").toLowerCase();
        const isAudio = Boolean(audioFile && file === audioFile);
        const validAudio = isAudio && mime.startsWith("audio/") && ["m4a","mp4","webm","ogg","oga","wav","mp3"].includes(extension);
        if (isAudio ? !validAudio : (!ALLOWED_EXTENSIONS.has(extension) || !ALLOWED_MIME.has(mime))) {
          return json({ error: isAudio ? "Formato de audio no compatible. Usa M4A, MP4, WebM, OGG, WAV o MP3." : "Formato no permitido. Usa PDF, JPG, PNG, WebP, TXT, DOC, DOCX, XLS o XLSX." }, 400, origin);
        }
        if (file.size > MAX_FILE_SIZE) return json({ error: "Cada archivo debe ocupar como máximo 10 MB." }, 400, origin);
      }
      if (totalSize > MAX_TOTAL_SIZE) return json({ error: "El tamaño total de los adjuntos no puede superar 25 MB." }, 400, origin);

      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const uploadedKeys = [];
      try {
        await env.DB.prepare(
          "INSERT INTO consultations (id, recipient, category, question, created_at) VALUES (?, ?, ?, ?, ?)"
        ).bind(id, recipient, category, question, createdAt).run();
        for (const file of files) {
          const fileId = crypto.randomUUID();
          const originalName = String(file.name || "adjunto").replace(/[\r\n]/g, "_").slice(0, 180);
          const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
          const key = `consultations/${id}/${fileId}-${safeName}`;
          const mime = String(file.type || "application/octet-stream").toLowerCase();
          await env.FILES.put(key, file.stream(), {
            httpMetadata: { contentType: mime },
            customMetadata: { consultationId: id, fileId }
          });
          uploadedKeys.push(key);
          await env.DB.prepare(
            "INSERT INTO consultation_attachments (id, consultation_id, r2_key, filename, content_type, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
          ).bind(fileId, id, key, originalName, mime, file.size, createdAt).run();
        }
      } catch (error) {
        await Promise.all(uploadedKeys.map(key => env.FILES.delete(key).catch(() => {})));
        await env.DB.prepare("DELETE FROM consultation_attachments WHERE consultation_id = ?").bind(id).run().catch(() => {});
        await env.DB.prepare("DELETE FROM consultations WHERE id = ?").bind(id).run().catch(() => {});
        console.error("[UGT Consultas] Error guardando consulta o adjuntos:", error);
        return json({ error: "No se ha podido guardar la consulta con sus adjuntos. Inténtalo de nuevo." }, 500, origin);
      }

      const delegateNames = {
        TOSCANO: "Toscano", RUMY: "Rumy", NENO: "Neno", JOSE: "Jose",
        BINETA: "Bineta", MARCELO: "Marcelo", JUANMA: "Juanma", RAFA: "Rafa"
      };
      const primaryIds = ["ugt-" + recipient.toLowerCase()];
      let coordinationIds = [];
      if (recipient === "TOSCANO" || recipient === "RUMY") coordinationIds = ["ugt-neno"];
      else if (recipient !== "NENO") coordinationIds = ["ugt-toscano", "ugt-rumy", "ugt-neno"];

      const title = "UGT · Nueva consulta";
      const attachmentNote = files.length ? ` · ${files.length} archivo(s) adjunto(s)` : "";
      const primaryContent = `Dirigido a: ${delegateNames[recipient]}\n${category}: ${question || "Mensaje de audio"}${attachmentNote}`.slice(0, 1900);
      const coordinationContent = `Destinatario original: ${delegateNames[recipient]}\n${category}: ${question || "Mensaje de audio"}${attachmentNote}`.slice(0, 1900);
      // Mantener el origen estable donde está instalada la PWA del equipo.
      // No usar la URL temporal de esta vista previa: el aviso debe abrir la app ya instalada.
      const notificationSiteUrl = "https://ugt-consultas-pruebas-git-pwa-consultas-ugt-pruebs.vercel.app/";
      const detailUrl = `${notificationSiteUrl}recibidas.html?id=${encodeURIComponent(id)}`;
      // Resolver primero los external_id a suscripciones Push activas.
      // Evita el rechazo invalid_aliases que devuelve /notifications aunque
      // el usuario y su suscripción existan en OneSignal.
      const resolvePushSubscriptions = async externalIds => {
        const subscriptionIds = [];
        for (const externalId of [...new Set(externalIds)]) {
          const lookupUrl = `https://api.onesignal.com/apps/${encodeURIComponent(env.ONESIGNAL_APP_ID)}/users/by/external_id/${encodeURIComponent(externalId)}`;
          const lookup = await fetch(lookupUrl, {
            method: "GET",
            headers: { "Authorization": `Key ${env.ONESIGNAL_REST_API_KEY}`, "Accept": "application/json" },
            signal: AbortSignal.timeout(10000)
          });
          const user = await lookup.json().catch(() => ({}));
          if (!lookup.ok) {
            throw new Error(`No se pudo resolver el usuario ${externalId} en OneSignal (HTTP ${lookup.status}): ${JSON.stringify(user).slice(0, 500)}`);
          }
          const activePush = (Array.isArray(user.subscriptions) ? user.subscriptions : [])
            .filter(subscription => subscription.enabled === true && Number(subscription.notification_types) > 0 &&
              /push/i.test(String(subscription.type || "")));
          if (!activePush.length) {
            throw new Error(`El usuario ${externalId} existe en OneSignal, pero no tiene una suscripción Push activa.`);
          }
          subscriptionIds.push(...activePush.map(subscription => subscription.id).filter(Boolean));
        }
        return [...new Set(subscriptionIds)];
      };
      const makePayload = async (externalIds, messageContent) => {
        try {
          return {
            externalIds,
            subscriptionIds: await resolvePushSubscriptions(externalIds),
            requestBody: {
              app_id: env.ONESIGNAL_APP_ID,
              target_channel: "push",
              // Prioridad alta para favorecer la entrega urgente en Chrome Android.
              priority: 10,
              // Icono circular UGT: URL absoluta pública, sin depender de variables de entorno.
              chrome_web_icon: 'https://titinoytitinamarcob-sudo.github.io/UGT/Consultas/recibidas-192.png?v=20261215-7',
              chrome_web_badge: 'https://titinoytitinamarcob-sudo.github.io/UGT/Consultas/recibidas-192.png?v=20261215-7',
              headings: { es: title, en: title },
              contents: { es: messageContent, en: messageContent },
              url: detailUrl
            }
          };
        } catch (error) {
          return { externalIds, subscriptionIds: [], resolutionError: String(error?.message || error) };
        }
      };
      const notificationTargets = [{ ids: primaryIds, content: primaryContent }];
      if (coordinationIds.length) {
        // Cada miembro de coordinación se resuelve y notifica por separado:
        // si uno no está registrado o no tiene Push activo, no bloquea a los demás.
        for (const coordinationId of coordinationIds) {
          notificationTargets.push({ ids: [coordinationId], content: coordinationContent });
        }
      }
      const notifications = await Promise.all(notificationTargets.map(item => makePayload(item.ids, item.content)));
      console.info("[UGT Consultas] Diagnóstico OneSignal: notificaciones preparadas", {
        recipient,
        primaryIds,
        coordinationIds,
        appIdConfigured: Boolean(env.ONESIGNAL_APP_ID),
        restApiKeyConfigured: Boolean(env.ONESIGNAL_REST_API_KEY),
        notificationCount: notifications.length
      });
      // Esperar la respuesta real de OneSignal: guardar la consulta no implica
      // que el aviso se haya aceptado. Se conserva el mismo conjunto y orden
      // lógico de destinatarios definido arriba.
      const notificationResults = await Promise.all(notifications.map(async payload => {
        const externalIds = payload.externalIds;
        try {
          console.info("[UGT Consultas] Enviando a OneSignal", {
            externalIds,
            subscriptionCount: payload.subscriptionIds.length,
            appIdConfigured: Boolean(env.ONESIGNAL_APP_ID),
            restApiKeyConfigured: Boolean(env.ONESIGNAL_REST_API_KEY)
          });
          if (!env.ONESIGNAL_APP_ID || !env.ONESIGNAL_REST_API_KEY) {
            throw new Error("Falta configurar ONESIGNAL_APP_ID o ONESIGNAL_REST_API_KEY en Cloudflare.");
          }
          if (payload.resolutionError) throw new Error(payload.resolutionError);
          const result = await fetch("https://api.onesignal.com/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Key ${env.ONESIGNAL_REST_API_KEY}` },
            body: JSON.stringify({ ...payload.requestBody, include_subscription_ids: payload.subscriptionIds }),
            signal: AbortSignal.timeout(12000)
          });
          const responseBody = await result.json().catch(() => ({}));
          const accepted = result.ok && Boolean(responseBody.id) &&
            !(Array.isArray(responseBody.errors) && responseBody.errors.length);
          console.info("[UGT Consultas] Respuesta de OneSignal", {
            status: result.status,
            ok: result.ok,
            accepted,
            externalIds,
            response: responseBody
          });
          if (!accepted) {
            console.error("[UGT Consultas] OneSignal no aceptó la notificación:", result.status, responseBody);
          }
          return { externalIds, accepted, status: result.status, response: responseBody };
        } catch (error) {
          const message = String(error?.message || error);
          console.error("[UGT Consultas] Falló el envío de una notificación:", { externalIds, error: message });
          return { externalIds, accepted: false, error: message };
        }
      }));
      // Solo se considera fallo el aviso dirigido al delegado elegido.
      // Los avisos secundarios de coordinación no deben generar una falsa
      // incidencia si el destinatario principal sí recibió/aceptó su aviso.
      const primaryNotificationResult = notificationResults[0];
      const failedNotifications = primaryNotificationResult && !primaryNotificationResult.accepted
        ? [primaryNotificationResult]
        : [];
      if (failedNotifications.length) {
        const failedTargets = failedNotifications.map(result => {
          const targets = (result.externalIds || []).join(", ");
          const reason = result.error || JSON.stringify(result.response || {}).slice(0, 900) || "OneSignal rechazó la notificación";
          return targets + ": " + reason;
        }).join("\n");
        const logId = crypto.randomUUID();
        const logTime = new Date().toISOString();
        const logQuestion = [
          "Ha fallado el envío de una notificación de OneSignal.",
          "Consulta original: " + id,
          "Destinatario original: " + recipient,
          "Fecha: " + logTime,
          "Destinos con error:",
          failedTargets
        ].join("\n").slice(0, 1800);
        try {
          await env.DB.prepare(
            "INSERT INTO consultations (id, recipient, category, question, created_at) VALUES (?, ?, ?, ?, ?)"
          ).bind(logId, "ONESIGNAL", "OneSignal ha fallado", logQuestion, logTime).run();
          console.error("[UGT Consultas] REGISTRO DE FALLO ONESIGNAL", {logId, consultationId:id, recipient, failedNotifications});
        } catch (logError) {
          console.error("[UGT Consultas] No se pudo guardar el registro de fallo OneSignal en la bandeja", {
            consultationId:id, recipient, error:String(logError?.message || logError), failedNotifications
          });
        }
      }
      // La respuesta pública nunca expone estados, errores ni datos técnicos de OneSignal.
      return json({ ok: true, id }, 200, origin);
    }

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
      if (!validId(id)) return json({ error: "Consulta no válida" }, 400, origin);
      const objects = await env.DB.prepare("SELECT r2_key AS object_key FROM consultation_attachments WHERE consultation_id = ?").bind(id).all();
      const keys = (objects.results || []).map(item => item.object_key);
      await env.DB.prepare("DELETE FROM consultation_attachments WHERE consultation_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM consultations WHERE id = ?").bind(id).run();
      await Promise.all(keys.map(key => env.FILES.delete(key).catch(error => console.error("[UGT Consultas] No se pudo borrar un adjunto:", error))));
      return json({ ok: true, deleted: true }, 200, origin);
    }

    return json({ error: "Not found" }, 404, origin);
  }
};

async function getAttachments(db, ids) {
  if (!ids.length) return {};
  const result = await db.prepare(
    `SELECT id, consultation_id, filename AS file_name, content_type AS mime_type, size FROM consultation_attachments WHERE consultation_id IN (${ids.map(() => "?").join(",")}) ORDER BY created_at ASC`
  ).bind(...ids).all();
  const grouped = {};
  for (const item of result.results || []) {
    (grouped[item.consultation_id] ||= []).push({
      id: item.id, file_name: item.file_name, mime_type: item.mime_type, size: item.size
    });
  }
  return grouped;
}
function validId(id) { return /^[0-9a-f-]{36}$/i.test(id); }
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

// Despliegue de audio: actualización de activación automática desde GitHub.

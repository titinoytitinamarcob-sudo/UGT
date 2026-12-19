const $ = selector => document.querySelector(selector);
const worker = window.UGT_CONFIG?.workerUrl || "";
const params = new URLSearchParams(location.search);
let requestedId = params.get("id");
let accessKey = "";
function showProtected() {
  $("#access-overlay").classList.add("is-hidden");
  document.body.classList.remove("access-lock-active", "access-unlocking");
  $("#access").classList.add("hidden");
  $("#protected-content").classList.remove("hidden");
}
function prepareLockImage() {
  const image = $("#lock-image");
  const shackle = $("#lock-shackle");
  if (!image || !shackle || image.dataset.keyed === "true") return;
  const makeTransparent = () => {
    try {
      const makeCanvas = () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const data = pixels.data;
        for (let i = 0; i < data.length; i += 4) {
          const red = data[i], green = data[i + 1], blue = data[i + 2];
          if (red > 175 && blue > 175 && green < 105 && Math.abs(red - blue) < 100) data[i + 3] = 0;
        }
        context.putImageData(pixels, 0, 0);
        return { canvas, context };
      };
      const base = makeCanvas();
      const arch = makeCanvas();
      const drawShackleShape = context => {
        context.save();
        context.scale(image.naturalWidth / 1376, image.naturalHeight / 1927);
        context.beginPath();
        context.moveTo(330, 690);
        context.lineTo(330, 420);
        context.bezierCurveTo(330, 270, 490, 150, 695, 150);
        context.bezierCurveTo(900, 150, 1062, 270, 1062, 420);
        context.lineTo(1062, 690);
        context.lineTo(927, 690);
        context.lineTo(927, 420);
        context.bezierCurveTo(927, 330, 825, 265, 695, 265);
        context.bezierCurveTo(565, 265, 465, 330, 465, 420);
        context.lineTo(465, 690);
        context.closePath();
        context.restore();
      };
      base.context.save();
      base.context.globalCompositeOperation = "destination-out";
      drawShackleShape(base.context);
      base.context.fill();
      base.context.restore();
      arch.context.save();
      arch.context.globalCompositeOperation = "destination-in";
      drawShackleShape(arch.context);
      arch.context.fill();
      arch.context.restore();
      image.src = base.canvas.toDataURL("image/png");
      shackle.src = arch.canvas.toDataURL("image/png");
      image.dataset.keyed = "true";
    } catch (error) {
      console.warn("[UGT Consultas] No se pudo preparar la transparencia del candado:", error);
    }
  };
  if (image.complete && image.naturalWidth) makeTransparent();
  else image.addEventListener("load", makeTransparent, { once: true });
}
function replayLockEntrance() {
  document.body.classList.add("access-lock-active");
  $("#access-overlay").classList.remove("is-hidden");
  $("#access").classList.remove("hidden");
  const stage = $(".lock-stage");
  stage.classList.remove("lock-arrival");
  void stage.offsetWidth;
  stage.classList.add("lock-arrival");
  prepareLockImage();
}
function wait(ms) {
  return new Promise(resolve => window.setTimeout(resolve, ms));
}
function explodePasswordCharacters() {
  return new Promise(resolve => {
    const input = $("#access-password");
    const wrap = $(".access-password-wrap");
    const value = input.value;
    if (!value) return resolve();
    const layer = document.createElement("div");
    layer.className = "password-explosion-layer";
    const style = getComputedStyle(input);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    context.font = style.font;
    const widths = [...value].map(char => context.measureText(char).width);
    const total = widths.reduce((sum, width) => sum + width, 0);
    let cursor = (input.clientWidth - total) / 2;
    [...value].forEach((char, index) => {
      const letter = document.createElement("span");
      letter.className = "password-explosion-letter";
      letter.textContent = char;
      letter.style.left = (input.offsetLeft + cursor) + "px";
      letter.style.top = (input.offsetTop + input.clientHeight / 2) + "px";
      letter.style.setProperty("--delay", (index * 75) + "ms");
      letter.style.setProperty("--burst-x", ((Math.random() - .5) * 70) + "px");
      letter.style.setProperty("--burst-y", ((Math.random() - .5) * 70 - 18) + "px");
      layer.appendChild(letter);
      cursor += widths[index];
    });
    wrap.appendChild(layer);
    input.classList.add("password-text-hidden");
    const duration = Math.max(650, value.length * 75 + 520);
    window.setTimeout(() => {
      layer.remove();
      input.classList.remove("password-text-hidden");
      resolve();
    }, duration);
  });
}
function playUnlockSequence() {
  return new Promise(async resolve => {
    const overlay = $("#access-overlay");
    const welcome = $("#access-welcome");
    const stage = $(".lock-stage");
    document.body.classList.add("access-unlocking");
    await explodePasswordCharacters();
    $("#access-password").value = "";
    await wait(1000);
    welcome.classList.add("is-visible");
    stage.classList.add("lock-fading");
    await wait(1450);
    overlay.classList.add("is-hidden");
    document.body.classList.remove("access-lock-active", "access-unlocking");
    resolve();
  });
}
replayLockEntrance();

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}
function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("es-ES", { dateStyle:"medium", timeStyle:"short" });
}
async function api(path, options = {}) {
  const response = await fetch(worker + path, { ...options, headers: { "Content-Type":"application/json", ...(accessKey ? { "Authorization": "Bearer " + accessKey } : {}), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "No se ha podido completar la operación.");
  return data;
}
async function animateResolvedCard(card) {
  if (!card) return;
  card.style.position = "relative";
  card.style.overflow = "hidden";
  const layer = document.createElement("div");
  layer.style.cssText = "position:absolute;inset:0;z-index:20;pointer-events:none;overflow:visible";
  card.appendChild(layer);
  const symbols = ["✦","✧","⋆","✦","·","✧","⋆","✦","✧","⋆","✦","·","✧","✦","⋆","✧","✦","⋆","✧","✦","⋆","✧"];
  const starAnimations = symbols.map(symbol => {
    const star = document.createElement("span");
    star.textContent = symbol;
    star.style.cssText = "position:absolute;left:50%;top:50%;display:block;color:#e2b83f;font-size:"+(13+Math.random()*17)+"px;font-weight:900;text-shadow:0 0 7px #fff8c8,0 0 16px #f0c84b,0 0 24px #e6bd4b;opacity:0";
    layer.appendChild(star);
    const dx = (Math.random()-.5)*Math.max(180,card.clientWidth*.9);
    const dy = (Math.random()-.5)*Math.max(130,card.clientHeight*1.1);
    const delay = Math.random()*650;
    return star.animate([
      {opacity:0,transform:"translate(-50%,-50%) scale(.2) rotate(0deg)",filter:"blur(0px)"},
      {opacity:1,offset:.18,transform:"translate(-50%,-50%) scale(1) rotate(35deg)"},
      {opacity:0,transform:"translate(calc(-50% + "+dx+"px),calc(-50% + "+dy+"px)) scale(.12) rotate(190deg)",filter:"blur(3px)"}
    ],{duration:2200,delay,easing:"ease-out",fill:"forwards"});
  });
  const cardAnimation = card.animate([
    {opacity:1,filter:"blur(0px)",transform:"scale(1)"},
    {opacity:.78,offset:.32,filter:"blur(1.5px)",transform:"scale(.985)"},
    {opacity:0,filter:"blur(13px)",transform:"scale(.9)"}
  ],{duration:2800,easing:"ease-in-out",fill:"forwards"});
  await Promise.all([cardAnimation.finished,...starAnimations.map(animation=>animation.finished)]);
  layer.remove();
}
function renderCard(item, selected = false, showRecipient = true) {
  const attachmentMarkup = item.attachments?.length ? item.attachments.map(file => {
    const url = `${worker}/file?id=${encodeURIComponent(item.id)}&fileId=${encodeURIComponent(file.id)}`;
    const isAudio = String(file.mime_type || "").startsWith("audio/");
    const name = escapeText(file.file_name);
    const size = (Number(file.size || 0) / 1024 / 1024).toFixed(2);
    return isAudio
      ? `<li><button type="button" class="inbox-secondary protected-audio" data-url="${escapeText(url)}">▶ Escuchar audio</button><audio class="inbox-audio-player hidden" controls preload="none"></audio> <small>${name} · ${size} MB</small></li>`
      : `<li><a href="${url}" class="protected-file" data-id="${escapeText(item.id)}" data-file-id="${escapeText(file.id)}">${name}</a> <small>(${size} MB)</small></li>`;
  }).join("") : "";
  return `<article class="consultation-item ${selected ? "is-selected" : ""}">
    <div class="consultation-meta"><strong>${escapeText(item.category || "Consulta")}</strong><time>${escapeText(formatDate(item.created_at))}</time></div>
    ${showRecipient ? `<p class="consultation-recipient">Dirigida originalmente a: <span class="recipient-name">${escapeText(item.recipient)}</span></p>` : ""}
    <p class="consultation-question">${escapeText(item.question || "Consulta enviada mediante mensaje de audio.")}</p>
    ${attachmentMarkup ? `<div class="consultation-attachments"><strong>Archivos adjuntos (${item.attachments.length})</strong><ul>${attachmentMarkup}</ul></div>` : ""}
    <div class="consultation-actions">
      <button type="button" class="inbox-secondary copy-question" data-id="${escapeText(item.id)}">Copiar</button>
      <button type="button" class="inbox-resolve" data-id="${escapeText(item.id)}">Resuelta</button>
    </div>
  </article>`;
}
async function loadList() {
  $("#status").textContent = "Cargando consultas…";
  try {
    const data = await api("/list");
    const items = data.consultations || [];
    $("#status").textContent = items.length ? `${items.length} consulta(s) pendiente(s).` : "No hay consultas.";
    $("#status").classList.toggle("is-empty", items.length === 0);
    const toggleButton = $("#toggle-list");
    const wasEmpty = toggleButton.classList.contains("hidden");
    toggleButton.classList.toggle("hidden", items.length < 2);
    if (!items.length) {
      $("#all-consultations").classList.remove("hidden");
      toggleButton.setAttribute("aria-expanded", "false");
      toggleButton.textContent = "Ver todas las consultas";
    } else if (wasEmpty) {
      $("#all-consultations").classList.add("hidden");
      toggleButton.setAttribute("aria-expanded", "false");
      toggleButton.textContent = "Ver todas las consultas";
    }
    $("#consultations").innerHTML = items.map(item => renderCard(item, item.id === requestedId)).join("");
    if (requestedId) await showRequested(requestedId);
  } catch (error) {
    $("#status").textContent = error.message;
  }
}
async function showRequested(id) {
  try {
    const data = await api("/get?id=" + encodeURIComponent(id));
    $("#detail").classList.remove("hidden");
    $("#detail").innerHTML = `<div class="inbox-heading"><h2>Consulta abierta desde la notificación</h2><a href="recibidas.html">Ver bandeja</a></div>${renderCard(data.consultation, true, false)}`;
  } catch (error) {
    $("#detail").classList.remove("hidden");
    $("#detail").textContent = error.message;
  }
}
$("#access-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const password = $("#access-password").value;
  button.disabled = true;
  $("#access-error").textContent = "Comprobando clave…";
  try {
    if (!worker) throw new Error("No se ha cargado la dirección del servicio de acceso.");
    let response;
    const loginController = new AbortController();
    const loginTimeout = window.setTimeout(() => loginController.abort(), 12000);
    try {
      response = await fetch(worker.replace(/\/$/, "") + "/login", {
        method: "POST",
        mode: "cors",
        cache: "no-store",
        credentials: "omit",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ password }),
        signal: loginController.signal
      });
    } catch (networkError) {
      console.error("[UGT Consultas] Fallo al validar el acceso:", networkError);
      if (networkError?.name === "AbortError") {
        throw new Error("El servicio de acceso no ha respondido en 12 segundos. No es un rechazo de contraseña.");
      }
      throw new Error("No se pudo conectar con el servicio de acceso (" + (networkError?.name || "error de red") + ").");
    } finally {
      window.clearTimeout(loginTimeout);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "No se ha podido validar la clave.");
    accessKey = password;
    $("#access-error").textContent = "";
    await playUnlockSequence();
    showProtected();
    await loadList();
  } catch (error) { $("#access-error").textContent = error.message; }
  finally { button.disabled = false; }
});
document.addEventListener("click", async event => {
  const audioButton = event.target.closest(".protected-audio");
  if (audioButton) {
    audioButton.disabled = true;
    audioButton.textContent = "Preparando audio…";
    try {
      const response = await fetch(audioButton.dataset.url, { headers: { "Authorization": "Bearer " + accessKey } });
      if (!response.ok) throw new Error("No se ha podido cargar el audio.");
      const blob = await response.blob();
      const player = audioButton.parentElement.querySelector(".inbox-audio-player");
      player.src = URL.createObjectURL(blob);
      player.classList.remove("hidden");
      audioButton.textContent = "Audio listo";
    } catch (error) {
      audioButton.disabled = false;
      audioButton.textContent = "▶ Escuchar audio";
      alert(error.message);
    }
    return;
  }

  const fileLink = event.target.closest(".protected-file");
  if (fileLink) {
    event.preventDefault();
    try {
      const response = await fetch(fileLink.href, { headers: { "Authorization": "Bearer " + accessKey } });
      if (!response.ok) throw new Error("No se ha podido descargar el archivo.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = fileLink.textContent; a.click();
      URL.revokeObjectURL(url);
    } catch (error) { alert(error.message); }
    return;
  }
  const copy = event.target.closest(".copy-question");
  const resolve = event.target.closest(".inbox-resolve");
  if (copy) {
    const item = await api("/get?id=" + encodeURIComponent(copy.dataset.id));
    const text = `${item.consultation.category}\nDestinatario: ${item.consultation.recipient}\nFecha: ${formatDate(item.consultation.created_at)}\n\n${item.consultation.question}`;
    try { await navigator.clipboard.writeText(text); copy.textContent = "Copiada"; }
    catch { alert("No se ha podido copiar. Mantén pulsado el texto para seleccionarlo."); }
  }
  if (resolve) {
    const ok = window.confirm("¿Quieres marcar esta consulta como resuelta y eliminarla definitivamente?");
    if (!ok) return;
    resolve.disabled = true;
    const card = resolve.closest(".consultation-item");
    try {
      await animateResolvedCard(card);
      await api("/resolve", { method:"POST", body:JSON.stringify({ id:resolve.dataset.id }) });
      if (requestedId === resolve.dataset.id) {
        $("#detail").classList.add("hidden");
        history.replaceState(null, "", "recibidas.html");
      }
      await loadList();
    } catch (error) {
      alert(error.message);
      resolve.disabled = false;
      if (card) card.classList.remove("is-resolving");
      await loadList();
    }
  }
});
$("#toggle-push-code").addEventListener("click", () => {
  const input = $("#push-code");
  const visible = input.type === "password";
  input.type = visible ? "text" : "password";
  $("#toggle-push-code").setAttribute("aria-label", visible ? "Ocultar código" : "Mostrar código");
  $("#toggle-push-code").setAttribute("aria-pressed", String(visible));
  $("#toggle-push-code").textContent = visible ? "🙈" : "👁";
});

$("#toggle-password").addEventListener("click", () => {
  const input = $("#access-password");
  const visible = input.type === "password";
  input.type = visible ? "text" : "password";
  $("#toggle-password").setAttribute("aria-label", visible ? "Ocultar contraseña" : "Mostrar contraseña");
  $("#toggle-password").setAttribute("aria-pressed", String(visible));
  $("#toggle-password").textContent = visible ? "🙈" : "👁";
});
$("#refresh").addEventListener("click", loadList);
$("#toggle-list").addEventListener("click", () => {
  const content = $("#all-consultations");
  const opening = content.classList.contains("hidden");
  content.classList.toggle("hidden", !opening);
  $("#toggle-list").setAttribute("aria-expanded", String(opening));
  $("#toggle-list").textContent = opening ? "Ocultar consultas" : "Ver todas las consultas";
});
function lockInbox() {
  accessKey = "";
  $("#protected-content").classList.add("hidden");
  $("#access").classList.remove("hidden");
  $("#access-overlay").classList.remove("is-hidden");
  $("#access-welcome").classList.remove("is-visible");
  $(".lock-stage").classList.remove("lock-opening", "lock-leaving", "lock-fading");
  replayLockEntrance();
  $("#access-password").value = "";
  $("#access-password").type = "password";
  $("#toggle-password").textContent = "👁";
  $("#toggle-password").setAttribute("aria-label", "Mostrar contraseña");
  $("#toggle-password").setAttribute("aria-pressed", "false");
  $("#access-error").textContent = "";
  $("#access-form button[type=submit]").disabled = false;
}
history.pushState({ ugtInbox: true }, "", location.href);
window.addEventListener("popstate", () => {
  lockInbox();
  history.pushState({ ugtInbox: true }, "", location.href);
});
window.addEventListener("pageshow", event => {
  if (event.persisted) lockInbox();
});
// Cada carga completa de esta página exige validar de nuevo la clave.

let deferredInstallPrompt = null;
const installButton = $("#install-app");
const installHelp = $("#install-help");
const installPanel = installButton.closest(".pwa-install");
let pushActivationConfirmed = false;
function updateInstallVisibility() {
  const isInstalled = window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
  installPanel.classList.toggle("hidden", isInstalled || !pushActivationConfirmed);
}
updateInstallVisibility();
window.matchMedia("(display-mode: standalone)").addEventListener?.("change", updateInstallVisibility);
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
});
installButton.addEventListener("click", async () => {
  if (!deferredInstallPrompt) {
    installHelp.classList.toggle("hidden");
    return;
  }
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installHelp.classList.add("hidden");
});
window.addEventListener("appinstalled", () => {
  installPanel.classList.add("hidden");
  installHelp.classList.add("hidden");
});

// OneSignal v16: conserva la identidad que ya tenga registrada el dispositivo.
let oneSignalInitError = null;
let resolveOneSignalReady;
const oneSignalReady = new Promise(resolve => { resolveOneSignalReady = resolve; });
window.OneSignalDeferred = window.OneSignalDeferred || [];
window.OneSignalDeferred.push(async OneSignalSDK => {
  try {
    if (!window.UGT_CONFIG?.oneSignalAppId) throw new Error("Falta el App ID de OneSignal.");
    const isVercelPreview = location.hostname === "ugt-consultas-pruebas-git-pwa-consultas-ugt-pruebs.vercel.app";
    await OneSignalSDK.init({
      appId: window.UGT_CONFIG.oneSignalAppId,
      serviceWorkerPath: isVercelPreview ? "/OneSignalSDKWorker.js" : "/UGT/Consultas/OneSignalSDKWorker.js",
      serviceWorkerParam: { scope: isVercelPreview ? "/" : "/UGT/Consultas/" },
      notificationClickHandlerMatch: "exact",
      notificationClickHandlerAction: "navigate",
      notifyButton: { enable: false }
    });
    resolveOneSignalReady(OneSignalSDK);
  } catch (error) {
    oneSignalInitError = error;
    console.error("[UGT Consultas] No se pudo iniciar OneSignal:", error);
    resolveOneSignalReady(null);
  }
});

let existingPushExternalId = null;
let pendingPushExternalId = null;
const delegateNamesByExternalId = {
  "ugt-toscano":"Toscano", "ugt-rumy":"Rumy", "ugt-neno":"Neno",
  "ugt-jose":"Jose", "ugt-bineta":"Bineta", "ugt-marcelo":"Marcelo",
  "ugt-juanma":"Juanma", "ugt-rafa":"Rafa"
};
function setPushActivated(externalId) {
  const name = delegateNamesByExternalId[String(externalId || "").toLowerCase()];
  const indicator = $("#activation-indicator");
  const delegateName = $("#delegate-name");
  pushActivationConfirmed = true;
  indicator.querySelector("span").textContent = "Activado";
  indicator.classList.remove("hidden");
  delegateName.textContent = name || "";
  delegateName.classList.toggle("visible", Boolean(name));
  updateInstallVisibility();
  $("#push-setup").classList.add("hidden");
}
async function configurePushPanel() {
  const panel = $("#push-setup");
  const state = $("#push-state");
  const message = $("#push-message");
  const identity = $("#push-identity");
  const action = $("#push-action");
  panel.classList.remove("hidden");
  $("#activation-indicator").classList.add("hidden");
  $("#delegate-name").classList.remove("visible");
  $("#delegate-name").textContent = "";
  pushActivationConfirmed = false;
  installPanel.classList.add("hidden");
  state.textContent = "Comprobando…";
  message.textContent = "Comprobando si este móvil ya tiene las notificaciones activadas.";
  const sdk = await Promise.race([
    oneSignalReady,
    new Promise(resolve => window.setTimeout(() => resolve(null), 15000))
  ]);
  if (!sdk) {
    state.textContent = "No disponible";
    message.textContent = oneSignalInitError
      ? "No se ha podido conectar con el servicio de notificaciones. La bandeja sigue funcionando; vuelve a intentarlo más tarde."
      : "El servicio de notificaciones está tardando en responder. Actualiza la página para volver a comprobarlo.";
    return;
  }
  existingPushExternalId = sdk.User?.externalId || null;
  const optedIn = Boolean(sdk.User?.PushSubscription?.optedIn && sdk.User?.PushSubscription?.id);
  if (existingPushExternalId) {
    identity.classList.add("hidden");
    action.classList.remove("hidden");
    if (optedIn) {
      setPushActivated(existingPushExternalId);
    } else {
      state.textContent = "Pendientes";
      message.textContent = "Este dispositivo conserva su identidad, pero las notificaciones están desactivadas. Puedes volver a autorizarlas.";
      action.textContent = "Reactivar notificaciones";
    }
  } else {
    state.textContent = "Sin vincular";
    message.textContent = "Para que los avisos lleguen al delegado correcto, vincula este móvil una sola vez con tu nombre y tu código privado. No necesitas abrir OneSignal ni usar su panel.";
    identity.classList.remove("hidden");
    action.classList.remove("hidden");
    action.textContent = "Comprobar identidad";
  }
}

configurePushPanel();

$("#push-action").addEventListener("click", async () => {
  const button = $("#push-action");
  const message = $("#push-message");
  const errorBox = $("#push-error");
  const sdk = await oneSignalReady;
  if (!sdk) {
    errorBox.textContent = "OneSignal no está disponible. Comprueba la conexión y vuelve a intentarlo.";
    return;
  }
  errorBox.textContent = "";
  if (!existingPushExternalId && !pendingPushExternalId) {
    const id = $("#push-delegate").value;
    const code = $("#push-code").value.trim();
    if (!id || !code) {
      errorBox.textContent = "Selecciona tu nombre e introduce tu código privado.";
      return;
    }
    button.disabled = true;
    message.textContent = "Comprobando la identidad del delegado…";
    try {
      const response = await fetch(worker + "/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, code })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.externalId) throw new Error(data.error || "No se ha podido validar el código.");
      pendingPushExternalId = data.externalId;
      $("#push-delegate").disabled = true;
      $("#push-code").disabled = true;
      button.textContent = "Permitir notificaciones";
      message.textContent = "Identidad verificada. Pulsa «Permitir notificaciones» para asociar este móvil a tu usuario y autorizar los avisos.";
    } catch (error) {
      errorBox.textContent = error.message || "No se ha podido verificar la identidad.";
      message.textContent = "Comprueba el código privado e inténtalo de nuevo.";
    } finally {
      button.disabled = false;
    }
    return;
  }
  if (window.Notification && Notification.permission === "denied") {
    errorBox.textContent = "Las notificaciones están bloqueadas en los ajustes del navegador. Permítelas para esta página y vuelve a intentarlo.";
    return;
  }
  button.disabled = true;
  message.textContent = "Registrando el dispositivo y solicitando permiso…";
  try {
    const externalId = existingPushExternalId || pendingPushExternalId;
    // Mantener el mismo orden que activar.js: primero vincular identidad y
    // después activar Push. No ejecutar login() y optIn() en paralelo.
    await sdk.login(externalId);
    await sdk.User.PushSubscription.optIn();
    if (!sdk.User.PushSubscription.optedIn) throw new Error("El dispositivo aún no figura como suscrito. Comprueba los permisos del navegador.");
    existingPushExternalId = externalId;
    pendingPushExternalId = null;
    setPushActivated(externalId);
  } catch (error) {
    errorBox.textContent = error.message || "No se ha podido activar este dispositivo.";
    button.textContent = "Reintentar";
    button.disabled = false;
  }
});

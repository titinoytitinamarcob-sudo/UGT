const $ = selector => document.querySelector(selector);

const button = $("#activate");
const status = $("#status");
const codeInput = $("#code");
const toggleCode = $("#toggle-code");

toggleCode.addEventListener("click", () => {
  const showing = codeInput.type === "password";
  codeInput.type = showing ? "text" : "password";
  toggleCode.textContent = showing ? "🙈" : "👁";
  toggleCode.setAttribute("aria-label", showing ? "Ocultar código" : "Mostrar código");
  toggleCode.setAttribute("aria-pressed", String(showing));
});

let oneSignal = null;
let oneSignalError = null;
let verifiedExternalId = null;
let activationComplete = false;

function describeOneSignalError(error) {
  const name = error && error.name ? error.name : "Error";
  const message = error && error.message ? error.message : String(error || "Sin detalle");
  return `${name}: ${message.slice(0, 240)}`;
}

// OneSignal se inicializa al abrir la página, antes del toque que solicitará permiso.
window.OneSignalDeferred = window.OneSignalDeferred || [];
window.OneSignalDeferred.push(async OneSignalSDK => {
  try {
    if (!window.UGT_CONFIG || !window.UGT_CONFIG.oneSignalAppId) {
      throw new Error("No se ha encontrado el App ID de OneSignal en config.js.");
    }

    await OneSignalSDK.init({
      appId: window.UGT_CONFIG.oneSignalAppId,
      serviceWorkerPath: "/UGT/Consultas/OneSignalSDKWorker.js",
      serviceWorkerParam: { scope: "/UGT/Consultas/" },
      // No reutilizar cualquier pestaña de Chrome del mismo origen.
      // Solo enfocar una pestaña si coincide exactamente con la URL del aviso;
      // así Android puede entregar el enlace al PWA instalado dentro de su ámbito.
      notificationClickHandlerMatch: "exact",
      notificationClickHandlerAction: "navigate",
      notifyButton: { enable: false }
    });

    oneSignal = OneSignalSDK;
    if (!verifiedExternalId) {
      status.textContent = "Servicio preparado. Selecciona tu nombre e introduce tu código.";
    }
  } catch (error) {
    oneSignalError = error;
    console.error("[UGT Consultas] Error al iniciar OneSignal:", error);
    status.textContent = `No se ha podido iniciar OneSignal. Diagnóstico: ${describeOneSignalError(error)}`;
  }
});

// Si el SDK externo no llega a ejecutar la cola, informamos de ello en vez de dejar
// la activación bloqueada indefinidamente con el mensaje «Preparando el servicio».
window.setTimeout(() => {
  if (!oneSignal && !oneSignalError) {
    oneSignalError = new Error("El SDK de OneSignal no respondió. Comprueba la conexión y que cdn.onesignal.com no esté bloqueado.");
    console.error("[UGT Consultas] El SDK de OneSignal no respondió.");
    status.textContent = `No se ha podido cargar OneSignal. Diagnóstico: ${describeOneSignalError(oneSignalError)}`;
  }
}, 15000);

button.addEventListener("click", async () => {
  if (activationComplete) return;

  // Paso 1: validar el código con el Worker. No se solicita permiso todavía.
  if (!verifiedExternalId) {
    const id = $("#delegate").value;
    const code = $("#code").value.trim();

    if (!id || !code) {
      status.textContent = "Selecciona tu nombre e introduce tu código.";
      return;
    }

    if (!window.UGT_CONFIG ||
        !window.UGT_CONFIG.workerUrl ||
        window.UGT_CONFIG.workerUrl.includes("REEMPLAZAR") ||
        !window.UGT_CONFIG.oneSignalAppId ||
        window.UGT_CONFIG.oneSignalAppId.includes("REEMPLAZAR")) {
      status.textContent = "Falta configurar el servicio de notificaciones.";
      return;
    }

    button.disabled = true;
    status.textContent = "Verificando el código privado…";

    try {
      const response = await fetch(`${window.UGT_CONFIG.workerUrl}/activate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, code })
      });
      const data = await response.json();

      if (!response.ok || !data.externalId) {
        throw new Error(data.error || "No se pudo verificar el código.");
      }

      if (!oneSignal) {
        throw new Error("OneSignal todavía se está preparando. Espera unos segundos y vuelve a comprobar el código.");
      }
      // Vincular primero el usuario externo. No mezclar login() y optIn():
      // ejecutarlos en paralelo puede dejar la suscripción desactivada en OneSignal.
      await oneSignal.login(data.externalId);
      verifiedExternalId = data.externalId;
      $("#delegate").disabled = true;
      $("#code").disabled = true;
      button.textContent = "Permitir notificaciones";
      status.textContent = "Código correcto. Pulsa ahora «Permitir notificaciones» para autorizar este dispositivo.";
    } catch (error) {
      status.textContent = error.message || "No se pudo verificar el código. Inténtalo de nuevo.";
    } finally {
      button.disabled = false;
    }
    return;
  }

  // Paso 2: optIn se invoca directamente desde este segundo toque del usuario.
  if (oneSignalError) {
    status.textContent = `OneSignal no está disponible. Diagnóstico: ${describeOneSignalError(oneSignalError)}`;
    return;
  }
  if (!oneSignal) {
    status.textContent = "El servicio de notificaciones todavía se está preparando. Espera unos segundos y vuelve a pulsar.";
    return;
  }

  button.disabled = true;
  status.textContent = "Solicitando permiso y registrando este dispositivo…";

  try {
    // La identidad ya quedó vinculada y confirmada en el paso anterior.
    // Aquí solo se solicita el alta Push, directamente desde el toque del usuario.
    await oneSignal.User.PushSubscription.optIn();

    if (!oneSignal.User.PushSubscription.optedIn) {
      if (window.Notification && Notification.permission === "denied") {
        throw new Error("El navegador ha bloqueado las notificaciones. Actívalas en los ajustes del sitio y vuelve a intentarlo.");
      }
      throw new Error("El dispositivo aún no figura como suscrito. Comprueba los permisos y vuelve a intentarlo.");
    }

    activationComplete = true;
    button.textContent = "Dispositivo activado";
    status.textContent = "Dispositivo activado correctamente. Ya puede recibir los avisos que correspondan a tu función.";
  } catch (error) {
    console.error("[UGT Consultas] Error al activar el dispositivo:", error);
    status.textContent = error.message || "No se pudo activar este dispositivo. Comprueba los permisos y vuelve a intentarlo.";
    button.textContent = "Reintentar permiso";
    button.disabled = false;
  }
});

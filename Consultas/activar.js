const $ = selector => document.querySelector(selector);

const button = $("#activate");
const status = $("#status");

let oneSignal = null;
let oneSignalError = null;
let verifiedExternalId = null;
let activationComplete = false;

// OneSignal se inicializa al abrir la página, antes del toque que solicitará permiso.
window.OneSignalDeferred = window.OneSignalDeferred || [];
window.OneSignalDeferred.push(async OneSignalSDK => {
  try {
    await OneSignalSDK.init({
      appId: window.UGT_CONFIG.oneSignalAppId,
      serviceWorkerPath: "/UGT/Consultas/OneSignalSDKWorker.js",
      serviceWorkerParam: { scope: "/UGT/Consultas/" },
      notifyButton: { enable: false }
    });
    oneSignal = OneSignalSDK;
    if (!verifiedExternalId) {
      status.textContent = "Servicio preparado. Selecciona tu nombre e introduce tu código.";
    }
  } catch (error) {
    oneSignalError = error;
    status.textContent = "No se ha podido iniciar OneSignal. Comprueba la configuración y vuelve a cargar la página.";
  }
});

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
    status.textContent = "OneSignal no ha podido iniciarse. Recarga la página y vuelve a intentarlo.";
    return;
  }
  if (!oneSignal) {
    status.textContent = "El servicio de notificaciones todavía se está preparando. Espera unos segundos y vuelve a pulsar.";
    return;
  }

  button.disabled = true;
  status.textContent = "Solicitando permiso y registrando este dispositivo…";

  try {
    // Iniciar ambas operaciones antes de esperar para conservar el gesto del usuario
    // al llamar a optIn(), que puede mostrar el diálogo de permiso del navegador.
    const loginPromise = oneSignal.login(verifiedExternalId);
    const optInPromise = oneSignal.User.PushSubscription.optIn();
    await Promise.all([loginPromise, optInPromise]);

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
    status.textContent = error.message || "No se pudo activar este dispositivo. Comprueba los permisos y vuelve a intentarlo.";
    button.textContent = "Reintentar permiso";
    button.disabled = false;
  }
});

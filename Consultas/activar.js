const $ = selector => document.querySelector(selector);

$("#activate").addEventListener("click", async () => {
  const status = $("#status");
  const id = $("#delegate").value;
  const code = $("#code").value.trim();
  const button = $("#activate");

  if (!id || !code) {
    status.textContent = "Selecciona tu nombre e introduce tu código.";
    return;
  }
  if (!window.UGT_CONFIG ||
      window.UGT_CONFIG.workerUrl.includes("REEMPLAZAR") ||
      window.UGT_CONFIG.oneSignalAppId.includes("REEMPLAZAR")) {
    status.textContent = "Falta configurar el servicio de notificaciones.";
    return;
  }

  button.disabled = true;
  status.textContent = "Verificando y preparando este dispositivo…";

  try {
    const response = await fetch(`${window.UGT_CONFIG.workerUrl}/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, code })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo verificar.");

    // La identidad externa coincide con el alias al que el Worker envía.
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    await new Promise((resolve, reject) => {
      window.OneSignalDeferred.push(async OneSignal => {
        try {
          await OneSignal.init({
            appId: window.UGT_CONFIG.oneSignalAppId,
            serviceWorkerPath: "/UGT/Consultas/OneSignalSDKWorker.js",
            serviceWorkerParam: { scope: "/UGT/Consultas/" },
            notifyButton: { enable: false }
          });

          await OneSignal.login(data.externalId);

          if (!OneSignal.Notifications.permission) {
            await OneSignal.Notifications.requestPermission();
          }

          // Confirmar el estado de suscripción después de solicitar permiso.
          const optedIn = OneSignal.User.PushSubscription.optedIn;
          if (!optedIn) {
            throw new Error(
              "Este dispositivo aún no está suscrito. Permite las notificaciones y vuelve a intentarlo."
            );
          }
          resolve();
        } catch (error) {
          reject(error);
        }
      });
    });

    status.textContent =
      "Dispositivo activado correctamente. Ya puede recibir avisos Push de las consultas asignadas.";
  } catch (error) {
    status.textContent = error.message ||
      "No se pudo activar este dispositivo. Comprueba los permisos y vuelve a intentarlo.";
  } finally {
    button.disabled = false;
  }
});

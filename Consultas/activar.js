document.querySelector("#activate").addEventListener("click",async()=>{
 const status=document.querySelector("#status"), id=document.querySelector("#delegate").value, code=document.querySelector("#code").value.trim();
 if(!id||!code){status.textContent="Selecciona tu nombre e introduce tu código.";return;}
 if(!window.UGT_CONFIG||window.UGT_CONFIG.workerUrl.includes("REEMPLAZAR")){status.textContent="Falta configurar el servicio de notificaciones.";return;}
 status.textContent="Verificando…";
 try{
  const r=await fetch(window.UGT_CONFIG.workerUrl+"/activate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,code})});
  const data=await r.json(); if(!r.ok) throw new Error(data.error||"No se pudo verificar.");
  window.OneSignalDeferred=window.OneSignalDeferred||[];
  window.OneSignalDeferred.push(async OneSignal=>{
    await OneSignal.init({
      appId:window.UGT_CONFIG.oneSignalAppId,
      serviceWorkerPath:"/UGT/Consultas/OneSignalSDKWorker.js",
      serviceWorkerParam:{scope:"/UGT/Consultas/"},
      notifyButton:{enable:false}
    });
    await OneSignal.login(data.externalId);
    await OneSignal.Slidedown.promptPush();
    status.textContent="Solicitud de activación completada. Comprueba que has permitido las notificaciones.";
  });
 }catch(e){status.textContent=e.message;}
});
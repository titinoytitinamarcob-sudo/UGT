
// El botón Atrás del navegador lleva siempre a la página principal de UGT.
(()=>{
  const homeUrl="https://titinoytitinamarcob-sudo.github.io/UGT/";
  try { window.history.pushState({ugtConsultasPage:true},"",window.location.href); } catch (_) {}
  window.addEventListener("popstate",()=>{ window.location.replace(homeUrl); });
})();
/* Vídeo de bienvenida: reproduce desde el inicio en silencio y el toque activa el audio sin reiniciarlo. */
(()=>{
  const screen=document.getElementById("introVideoScreen");
  const video=document.getElementById("introVideo");
  const consultButton=document.getElementById("introConsult");
  if(!screen||!video) return;

  document.body.classList.add("intro-video-running");
  let finished=false;
  let userStartedVideo=false;

  const revealPage=()=>{
    if(finished) return;
    finished=true;
    screen.classList.add("is-ending");
    window.setTimeout(()=>{
      document.body.classList.remove("intro-video-running");
      document.body.classList.add("intro-video-revealed");
      screen.classList.add("is-hidden");
      window.setTimeout(()=>screen.remove(),1000);
    },850);
  };

  video.autoplay=false;
  video.removeAttribute("autoplay");
  video.muted=true;
  video.volume=1;
  video.playsInline=true;
  video.pause();
  video.currentTime=0;
  video.addEventListener("play",()=>{
    if(!userStartedVideo){
      video.pause();
      video.currentTime=0;
    }
  });

  video.addEventListener("ended",revealPage,{once:true});
  video.addEventListener("error",revealPage,{once:true});

  if(consultButton){
    consultButton.addEventListener("click",()=>{
      // El vídeo permanece detenido hasta este toque; ahora comienza con audio.
      userStartedVideo=true;
      video.muted=false;
      video.volume=1;
      consultButton.classList.add("is-activated");
      consultButton.disabled=true;
      video.currentTime=0;
      video.play().catch(error=>{
        console.warn("[UGT Consultas] No se pudo iniciar el vídeo:",error);
        consultButton.disabled=false;
        consultButton.classList.remove("is-activated");
      });
    },{once:true});
  }

})();

const DELEGATES = [
  {id:"TOSCANO",name:"Toscano",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Toscano-611099805.jpg"},
  {id:"RUMY",name:"Rumy",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Rumy-674956345.jpg"},
  {id:"NENO",name:"Neno",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Neno-%20605482267.png"},
  {id:"JOSE",name:"Jose",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/jose-658081286.jpg"},
  {id:"BINETA",name:"Bineta",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Bineta-652660116.jpg"},
  {id:"MARCELO",name:"Marcelo",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Marcelo-635609039%20%20.jpg"},
  {id:"JUANMA",name:"Juanma",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Juanma-600284711.png"},
  {id:"RAFA",name:"Rafa",photo:"https://titinoytitinamarcob-sudo.github.io/UGT/Delegados/Rafa-666015778.jpg"}
];
const avatarFallback = name => {
  const initials = name.split(/\\s+/).map(part => part[0]).join("").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" rx="80" fill="#c90018"/><text x="80" y="99" text-anchor="middle" font-family="Arial,sans-serif" font-size="54" font-weight="700" fill="#fff">${initials}</text></svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
};
const $ = s => document.querySelector(s);
const people = $("#people");
const reveal = id => $("#"+id).classList.remove("step-hidden");
const conceal = id => $("#"+id).classList.add("step-hidden");

DELEGATES.forEach(d => {
  const label=document.createElement("label");
  label.className="person";
  label.dataset.delegate=d.id;
  label.innerHTML=`<input type="radio" name="recipient" value="${d.id}" required><span class="person-card"><span class="person-avatar"><img src="${d.photo}" alt=""></span><span><b>${d.name}</b></span></span>`;
  const portrait = label.querySelector("img");
  portrait.addEventListener("error", () => { portrait.src = avatarFallback(d.name); }, { once: true });
  label.querySelector("input").addEventListener("change",()=>selectDelegate(d));
  people.appendChild(label);
});

// Al cargar la página no debe quedar ningún delegado seleccionado por defecto.
document.querySelectorAll('input[name="recipient"]').forEach(radio => { radio.checked = false; });

let animationLock=false;
function selectDelegate(delegate){
  if(animationLock) return;
  animationLock=true;
  document.body.classList.remove("delegate-screen-flash");
  void document.body.offsetWidth;
  document.body.classList.add("delegate-screen-flash");
  window.setTimeout(()=>document.body.classList.remove("delegate-screen-flash"),2600);
  const cards=[...people.querySelectorAll(".person")];
  cards.forEach(card=>{
    if(card.dataset.delegate===delegate.id) {
      const avatar=card.querySelector(".person-avatar");
      const rect=avatar.getBoundingClientRect();
      card.classList.add("chosen-card");
      // Animar una copia independiente: la foto original permanece en su tarjeta.
      const flightAvatar=avatar.cloneNode(true);
      flightAvatar.style.setProperty("--start-x",`${rect.left+rect.width/2-window.innerWidth/2}px`);
      flightAvatar.style.setProperty("--start-y",`${rect.top+rect.height/2-window.innerHeight/2}px`);
      flightAvatar.classList.add("selected-avatar-flight");
      document.body.appendChild(flightAvatar);
      const caption=document.createElement("div");
      caption.className="selection-flight-caption";
      caption.textContent="Has seleccionado a "+delegate.name;
      caption.setAttribute("aria-live","polite");
      document.body.appendChild(caption);
    } else {
      const index=cards.indexOf(card);
      card.classList.add("fly-away",`fly-${index%8}`);
    }
  });
  window.setTimeout(()=>{
    document.querySelectorAll(".selected-avatar-flight,.selection-flight-caption").forEach(el=>el.remove());
    people.classList.add("people-dismissed");
    $("#chosenPhoto").src=delegate.photo;
    $("#chosenPhoto").onerror=()=>{ $("#chosenPhoto").src=avatarFallback(delegate.name); };
    $("#chosenPhoto").alt=delegate.name;
    $("#chosenName").textContent=delegate.name;
    $("#chosenDelegate").classList.remove("hidden");
    reveal("categoryStep");
    $("#categoryStep").scrollIntoView({behavior:"smooth",block:"center"});
    animationLock=false;
  },2600);
}

$("#changeDelegate").addEventListener("click",()=>{
  animationLock=false;
  document.querySelectorAll(".selected-avatar-flight,.selection-flight-caption").forEach(el=>el.remove());
  people.classList.remove("people-dismissed");
  people.querySelectorAll(".person").forEach(card=>{
    card.classList.remove("chosen-card","fly-away",...Array.from({length:8},(_,i)=>`fly-${i}`));
    card.removeAttribute("style");
  });
  $("#chosenDelegate").classList.add("hidden");
  conceal("categoryStep"); conceal("questionStep"); conceal("privacyStep"); conceal("trapStep"); conceal("sendButton"); conceal("formNote");
  document.querySelectorAll('input[name="recipient"]').forEach(r=>{r.checked=false;});
  document.querySelectorAll('input[name="category"]').forEach(r=>{r.checked=false;});
  $("#privacy").checked=false;
  $("#question").value=""; $("#counter").textContent="0";
  if(attachmentInput){ attachmentInput.value=""; attachmentList.innerHTML=""; }
  clearRecordedAudio();
  window.scrollTo({top:0,behavior:"smooth"});
});

document.querySelectorAll('input[name="category"]').forEach(r=>r.addEventListener("change",()=>{
  reveal("questionStep"); reveal("privacyStep"); reveal("trapStep"); reveal("sendButton"); reveal("formNote");
  $("#questionStep").scrollIntoView({behavior:"smooth",block:"center"});
}));
$("#question").addEventListener("input",e=>$("#counter").textContent=e.target.value.length);


/* Grabación opcional de audio, con formatos compatibles con Safari iOS y Chrome Android. */
let recordedAudioBlob=null;
let mediaRecorder=null;
let audioStream=null;
let audioChunks=[];
let recordingTimer=null;
let recordingStartedAt=0;
let recordingGeneration=0;
const MAX_AUDIO_MS=180000;
const recordAudioButton=$("#recordAudio");
const recordAudioLabel=$("#recordAudioLabel");
const audioStatus=$("#audioStatus");
const audioPreview=$("#audioPreview");
const recordedAudio=$("#recordedAudio");
const deleteAudioButton=$("#deleteAudio");
function clearRecordedAudio(){
  recordingGeneration++;
  if(mediaRecorder && mediaRecorder.state==="recording"){try{mediaRecorder.stop();}catch(_){}}
  if(recordingTimer){clearInterval(recordingTimer);recordingTimer=null;}
  if(audioStream){audioStream.getTracks().forEach(track=>track.stop());audioStream=null;}
  if(recordedAudio?.src){URL.revokeObjectURL(recordedAudio.src);recordedAudio.removeAttribute("src");recordedAudio.load();}
  recordedAudioBlob=null; audioChunks=[]; mediaRecorder=null;
  audioPreview?.classList.add("hidden");
  if(recordAudioButton){recordAudioButton.disabled=false;recordAudioButton.classList.remove("is-recording");recordAudioButton.setAttribute("aria-pressed","false");}
  if(recordAudioLabel)recordAudioLabel.textContent="Grabar audio";
  if(audioStatus)audioStatus.textContent="Puedes escribir tu consulta o grabar un mensaje de voz de hasta 3 minutos.";
}
function supportedAudioType(){
  if(!window.MediaRecorder)return "";
  const candidates=["audio/mp4;codecs=mp4a.40.2","audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus"];
  return candidates.find(type=>MediaRecorder.isTypeSupported(type))||"";
}
async function startAudioRecording(){
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){
    alert("Tu navegador no permite grabar audio desde esta página. Puedes escribir tu consulta o adjuntar un archivo de audio."); return;
  }
  try{
    const mimeType=supportedAudioType();
    if(!mimeType){alert("Este navegador no ofrece un formato de grabación compatible. Puedes adjuntar un audio ya grabado.");return;}
    clearRecordedAudio();
    const generation=recordingGeneration;
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(generation!==recordingGeneration){stream.getTracks().forEach(track=>track.stop());return;}
    audioStream=stream;
    audioChunks=[];
    const recorder=new MediaRecorder(audioStream,{mimeType});
    mediaRecorder=recorder;
    recorder.addEventListener("dataavailable",event=>{if(event.data&&event.data.size)audioChunks.push(event.data);});
    recorder.addEventListener("stop",()=>{
      if(generation!==recordingGeneration)return;
      if(recordingTimer){clearInterval(recordingTimer);recordingTimer=null;}
      if(audioStream){audioStream.getTracks().forEach(track=>track.stop());audioStream=null;}
      const type=recorder.mimeType||mimeType;
      const blob=new Blob(audioChunks,{type});
      if(blob.size>10*1024*1024){clearRecordedAudio();audioStatus.textContent="La grabación supera los 10 MB. Repite el audio con un mensaje más corto.";return;}
      const extension=type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm";
      recordedAudioBlob=new File([blob],"consulta-ugt."+extension,{type,lastModified:Date.now()});
      recordedAudio.src=URL.createObjectURL(recordedAudioBlob);
      audioPreview.classList.remove("hidden");
      recordAudioButton.classList.remove("is-recording");
      recordAudioButton.setAttribute("aria-pressed","false");
      recordAudioLabel.textContent="Grabar de nuevo";
      audioStatus.textContent="Audio preparado. Puedes escucharlo antes de enviar la consulta.";
      recordAudioButton.disabled=false;
      mediaRecorder=null;
    });
    recordingStartedAt=Date.now();
    recorder.start(250);
    recordAudioButton.classList.add("is-recording");
    recordAudioButton.setAttribute("aria-pressed","true");
    recordAudioLabel.textContent="Detener grabación";
    audioStatus.textContent="Grabando… 0:00 / 3:00";
    recordingTimer=setInterval(()=>{
      const seconds=Math.floor((Date.now()-recordingStartedAt)/1000);
      audioStatus.textContent="Grabando… "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0")+" / 3:00";
      if(seconds*1000>=MAX_AUDIO_MS && mediaRecorder?.state==="recording")mediaRecorder.stop();
    },500);
  }catch(error){
    if(audioStream){audioStream.getTracks().forEach(track=>track.stop());audioStream=null;}
    if(error.name==="NotAllowedError"||error.name==="PermissionDeniedError")alert("No se ha concedido permiso para usar el micrófono. Permítelo en los ajustes del navegador y vuelve a intentarlo.");
    else alert("No se ha podido iniciar la grabación. Puedes escribir la consulta o adjuntar un audio.");
    console.warn("[UGT Consultas] Error de grabación:",error);
  }
}
recordAudioButton?.addEventListener("click",()=>{if(mediaRecorder?.state==="recording")mediaRecorder.stop();else startAudioRecording();});
deleteAudioButton?.addEventListener("click",clearRecordedAudio);

const attachmentInput=$("#attachments");
const attachmentList=$("#attachmentList");
if(attachmentInput && attachmentList){
  attachmentInput.addEventListener("change",()=>{
    const files=[...attachmentInput.files];
    const total=files.reduce((sum,file)=>sum+file.size,0);
    if(files.length>5 || files.some(file=>file.size>10*1024*1024) || total>25*1024*1024){
      alert("Puedes adjuntar hasta 5 archivos, de 10 MB cada uno y 25 MB en total.");
      attachmentInput.value="";
      attachmentList.innerHTML="";
      return;
    }
    attachmentList.innerHTML="";
    files.forEach((file,index)=>{
      const item=document.createElement("li");
      const name=document.createElement("span");
      name.textContent=file.name+" ("+(file.size/1024/1024).toFixed(2)+" MB)";
      const remove=document.createElement("button");
      remove.type="button"; remove.textContent="Quitar"; remove.setAttribute("aria-label","Quitar "+file.name);
      remove.addEventListener("click",()=>{
        const transfer=new DataTransfer();
        [...attachmentInput.files].forEach((current,i)=>{if(i!==index) transfer.items.add(current);});
        attachmentInput.files=transfer.files;
        attachmentInput.dispatchEvent(new Event("change"));
      });
      item.append(name,remove);
      attachmentList.appendChild(item);
    });
  });
}

$("#consultForm").addEventListener("submit", async e=>{
  e.preventDefault();
  const recipient=document.querySelector('input[name="recipient"]:checked')?.value;
  const question=$("#question").value.trim();
  const category=document.querySelector('input[name="category"]:checked')?.value;
  if(!recipient||!category||(!question&&!recordedAudioBlob)||!$("#privacy").checked||!$("#consultForm").reportValidity()){if(!question&&!recordedAudioBlob)alert("Escribe tu consulta o graba un mensaje de audio.");return;}
  if($("#website").value) return;
  if(!window.UGT_CONFIG || window.UGT_CONFIG.workerUrl.includes("REEMPLAZAR")) {
    alert("El formulario está preparado, pero todavía falta configurar el servicio seguro de notificaciones.");
    return;
  }
  const btn=$("#sendButton"); btn.disabled=true; btn.textContent="Enviando…";
  try{
    const formData=new FormData();
    formData.append("recipient",recipient);
    formData.append("category",category);
    formData.append("question",question);
    formData.append("website","");
    if(recordedAudioBlob) formData.append("audio",recordedAudioBlob,recordedAudioBlob.name||"consulta-ugt.webm");
    [...(attachmentInput?.files || [])].forEach(file=>formData.append("files",file,file.name));
    const response=await fetch(window.UGT_CONFIG.workerUrl+"/send",{
      method:"POST",
      body:formData
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"No se pudo enviar la consulta.");
    // La consulta ya está guardada aunque OneSignal no acepte el aviso.
    // Mostrar el resultado real del envío en pantalla para no depender de los logs de Cloudflare.
    const success=$("#success");
    let pushDiagnostic=$("#pushDiagnostic");
    if(!pushDiagnostic){
      pushDiagnostic=document.createElement("div");
      pushDiagnostic.id="pushDiagnostic";
      pushDiagnostic.setAttribute("role","status");
      pushDiagnostic.setAttribute("aria-live","polite");
      pushDiagnostic.style.cssText="margin-top:18px;padding:14px;border-radius:12px;background:#fff3f3;border:1px solid #d9a0a0;text-align:left;overflow-wrap:anywhere;";
      success.appendChild(pushDiagnostic);
    }
    pushDiagnostic.replaceChildren();
    const statusTitle=document.createElement("strong");
    statusTitle.textContent=data.notificationSent
      ? "Notificación aceptada por OneSignal."
      : "La consulta se ha guardado, pero la notificación NO se ha enviado.";
    pushDiagnostic.appendChild(statusTitle);
    if(!data.notificationSent){
      const explanation=document.createElement("p");
      explanation.textContent="Diagnóstico técnico del envío:";
      pushDiagnostic.appendChild(explanation);
      const details=document.createElement("ul");
      for(const result of (Array.isArray(data.notificationResults)?data.notificationResults:[])){
        const item=document.createElement("li");
        const recipients=Array.isArray(result.externalIds)?result.externalIds.join(", "):"destinatario";
        let detail=result.error||result.resolutionError||"OneSignal no confirmó la aceptación.";
        if(result.response) detail+=" · Respuesta: "+JSON.stringify(result.response);
        if(result.status) detail="HTTP "+result.status+" · "+detail;
        item.textContent=recipients+": "+detail;
        details.appendChild(item);
        if(Array.isArray(result.resolutionDiagnostics)&&result.resolutionDiagnostics.length){
          const diagnostic=document.createElement("pre");
          diagnostic.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;background:#fff;border:1px solid #e3caca;border-radius:8px;padding:10px;margin:8px 0 14px;";
          diagnostic.textContent="Respuesta real de consulta a OneSignal (sin tokens):\\n"+JSON.stringify(result.resolutionDiagnostics,null,2);
          details.appendChild(diagnostic);
        }
      }
      if(!details.children.length){
        const item=document.createElement("li");
        item.textContent="El servidor no devolvió el detalle del envío. Código de consulta: "+String(data.id||"no disponible");
        details.appendChild(item);
      }
      pushDiagnostic.appendChild(details);
      const note=document.createElement("p");
      note.textContent="No vuelvas a enviar la consulta: ya está registrada. Facilita este diagnóstico para corregir el aviso.";
      pushDiagnostic.appendChild(note);
    }else{
      pushDiagnostic.style.background="#eef8ef";
      pushDiagnostic.style.borderColor="#9ac49e";
      const note=document.createElement("p");
      note.textContent="OneSignal ha aceptado el aviso. La recepción y el sonido dependen del dispositivo y de sus permisos de notificación.";
      pushDiagnostic.appendChild(note);
    }
    $("#consultForm").classList.add("hidden"); success.classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"});
  }catch(err){alert(err.message||"No se ha podido enviar. Inténtalo de nuevo.");}
  finally{btn.disabled=false;btn.innerHTML='Enviar consulta <span>→</span>';}
});

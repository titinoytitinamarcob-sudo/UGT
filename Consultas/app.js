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

let animationLock=false;
let selectedAvatarHome=null;
function restoreSelectedAvatar(){
  if(!selectedAvatarHome) return;
  const {avatar,placeholder}=selectedAvatarHome;
  if(placeholder.parentNode) placeholder.parentNode.insertBefore(avatar,placeholder);
  placeholder.remove();
  avatar.classList.remove("selected-avatar-flight");
  selectedAvatarHome=null;
}
function selectDelegate(delegate){
  if(animationLock) return;
  animationLock=true;
  document.body.classList.remove("delegate-screen-flash");
  void document.body.offsetWidth;
  document.body.classList.add("delegate-screen-flash");
  window.setTimeout(()=>document.body.classList.remove("delegate-screen-flash"),2600);
  const caption=document.createElement("div");
  caption.className="selection-flight-caption";
  caption.textContent="Has seleccionado a "+delegate.name;
  document.body.appendChild(caption);
  window.setTimeout(()=>caption.remove(),1900);
  const cards=[...people.querySelectorAll(".person")];
  cards.forEach(card=>{
    if(card.dataset.delegate===delegate.id) {
      const avatar=card.querySelector(".person-avatar");
      const rect=avatar.getBoundingClientRect();
      card.style.setProperty("--start-x",`${rect.left+rect.width/2-window.innerWidth/2}px`);
      card.style.setProperty("--start-y",`${rect.top+rect.height/2-window.innerHeight/2}px`);
      card.classList.add("chosen-card");
      const placeholder=document.createComment("selected-avatar-home");
      avatar.parentNode.insertBefore(placeholder,avatar);
      selectedAvatarHome={avatar,placeholder};
      avatar.classList.add("selected-avatar-flight");
      document.body.appendChild(avatar);
    } else {
      const index=cards.indexOf(card);
      card.classList.add("fly-away",`fly-${index%8}`);
    }
  });
  window.setTimeout(()=>{
    restoreSelectedAvatar();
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
  restoreSelectedAvatar();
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
  window.scrollTo({top:0,behavior:"smooth"});
});

document.querySelectorAll('input[name="category"]').forEach(r=>r.addEventListener("change",()=>{
  reveal("questionStep"); reveal("privacyStep"); reveal("trapStep"); reveal("sendButton"); reveal("formNote");
  $("#questionStep").scrollIntoView({behavior:"smooth",block:"center"});
}));
$("#question").addEventListener("input",e=>$("#counter").textContent=e.target.value.length);
$("#newQuestion").addEventListener("click",()=>{
  restoreSelectedAvatar();
  $("#success").classList.add("hidden"); $("#consultForm").classList.remove("hidden");
  $("#consultForm").reset(); $("#counter").textContent="0";
  people.classList.remove("people-dismissed");
  people.querySelectorAll(".person").forEach(card=>{card.classList.remove("chosen-card","fly-away",...Array.from({length:8},(_,i)=>`fly-${i}`));card.removeAttribute("style");});
  $("#chosenDelegate").classList.add("hidden");
  ["categoryStep","questionStep","privacyStep","trapStep","sendButton","formNote"].forEach(conceal);
  window.scrollTo({top:0,behavior:"smooth"});
});
$("#consultForm").addEventListener("submit", async e=>{
  e.preventDefault();
  const recipient=document.querySelector('input[name="recipient"]:checked')?.value;
  const question=$("#question").value.trim();
  const category=document.querySelector('input[name="category"]:checked')?.value;
  if(!recipient||!category||!question||!$("#privacy").checked) return;
  if($("#website").value) return;
  if(!window.UGT_CONFIG || window.UGT_CONFIG.workerUrl.includes("REEMPLAZAR")) {
    alert("El formulario está preparado, pero todavía falta configurar el servicio seguro de notificaciones.");
    return;
  }
  const btn=$("#sendButton"); btn.disabled=true; btn.textContent="Enviando…";
  try{
    const response=await fetch(window.UGT_CONFIG.workerUrl+"/send",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({recipient,category,question,website:""})
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"No se pudo enviar la consulta.");
    $("#consultForm").classList.add("hidden"); $("#success").classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"});
  }catch(err){alert(err.message||"No se ha podido enviar. Inténtalo de nuevo.");}
  finally{btn.disabled=false;btn.innerHTML='Enviar consulta <span>→</span>';}
});

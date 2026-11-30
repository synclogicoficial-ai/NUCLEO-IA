// Módulo Neural Network: chat con NUCLEO vía POST /api/chat
(()=>{const $=id=>document.getElementById(id);
const log=$('chatLog'),input=$('chatInput'),err=$('chatErr'),btn=$('chatSend'),form=$('chatForm');
const MAX_HISTORY=20,WELCOME='NUCLEO en línea. ¿En qué puedo ayudarte?';
let history=[],sending=false;

function add(role,text,cls=''){const d=document.createElement('div'),w=document.createElement('b'),p=document.createElement('p');
 d.className='msg '+(role==='user'?'user':'bot')+(cls?' '+cls:'');w.textContent=role==='user'?'Tú':'NUCLEO';p.textContent=text; // textContent: sin HTML inyectado
 d.append(w,p);log.append(d);log.scrollTop=log.scrollHeight;return d}

function reset(){history=[];log.replaceChildren();err.textContent='';add('model',WELCOME)}

function errorText(r){const d=r.data&&r.data.detail;
 if(typeof d==='string')return d;if(d)return JSON.stringify(d);return r.error||'Error desconocido'}

async function send(){
 const text=input.value.trim();if(!text||sending)return;
 sending=true;btn.disabled=true;err.textContent='';input.value='';
 const mine=add('user',text),wait=add('model','NUCLEO está pensando','thinking');
 NX.app.setState('processing');
 const r=await NX.api.request('POST','/api/chat',{body:{message:text,history:history.slice(-MAX_HISTORY)},timeout:NX.config.CHAT_TIMEOUT_MS});
 NX.ui.log(r);wait.remove();
 if(r.ok&&r.data&&typeof r.data.reply==='string'){
  add('model',r.data.reply);history.push({role:'user',text},{role:'model',text:r.data.reply});
  NX.app.setState('online');NX.core.pulse();NX.particles.pulse()}
 else{mine.remove();input.value=text;err.textContent=errorText(r);NX.app.setState(r.status?'online':'error')}
 sending=false;btn.disabled=false;input.focus()}

form.addEventListener('submit',e=>{e.preventDefault();send()});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}});
$('chatReset').addEventListener('click',reset);
document.querySelectorAll('[data-go="neural"]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>input.focus(),50)));
reset();})();

(()=>{const $=id=>document.getElementById(id),C=NX.config,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LB={offline:'DESCONECTADO',connecting:'CONECTANDO',online:'CONECTADO',processing:'PROCESANDO',error:'ERROR'};
let busy=false,voice=true,spoken=false,raf;
function setState(s){document.body.dataset.state=s;NX.core.set(s);NX.particles.set(s);$('connText').textContent=LB[s]}
function say(){if(!voice||!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance(C.VOICE_WORD);u.lang='es-MX';u.rate=.85;u.pitch=.6;speechSynthesis.cancel();speechSynthesis.speak(u)}
async function run(method,path,opts,verify){if(busy)return;busy=true;setState(verify?'connecting':'processing');NX.core.pulse();
 try{const [r]=await Promise.all([NX.api.request(method,path,opts),sleep(600)]);NX.ui.log(r);
  if(verify?r.ok:r.status>0){setState('online');NX.core.pulse();NX.particles.pulse();
   if(verify){if(r.data&&r.data.paths)NX.ui.endpoints(r.data);if(!spoken){spoken=true;say()}}}else setState('error')}
 finally{busy=false}}
NX.app={setState,load(m,p){$('fMethod').value=m;$('fPath').value=p;go('data');$('fPath').focus()}};
function go(id){const pending=document.querySelector(`.side [data-go="${id}"][data-pending]`),view=document.getElementById('v-'+id)&&!pending?id:'pending';
 document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!=='v-'+view);
 document.querySelectorAll('.side button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.go===id));
 if(view==='pending')$('pTitle').textContent=(document.querySelector(`.side [data-go="${id}"]`)||{}).textContent||id;if(id==='api')NX.ui.spark()}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
$('verify').onclick=()=>run('GET',C.HEALTH_PATH,{},true);
$('reqForm').onsubmit=e=>{e.preventDefault();const err=$('fErr'),m=$('fMethod').value,p=$('fPath').value.trim(),t=$('fBody').value.trim();err.textContent='';
 if(!p.startsWith('/')){err.textContent='La ruta debe empezar con /';return}
 let body;if(t&&!['GET','DELETE'].includes(m)){try{body=JSON.parse(t)}catch{err.textContent='El cuerpo no es JSON válido';return}}
 run(m,p,{body})};
$('voiceBtn').onclick=e=>{voice=!voice;e.target.setAttribute('aria-pressed',voice);e.target.textContent='Voz: '+(voice?'sí':'no');if(voice)say()};
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.btn,.ico');if(!b)return;const r=b.getBoundingClientRect(),s=document.createElement('span');s.className='ripple';s.style.left=e.clientX-r.left+'px';s.style.top=e.clientY-r.top+'px';b.append(s);s.addEventListener('animationend',()=>s.remove())});
const tick=()=>$('clock').textContent=new Date().toLocaleTimeString('es-MX');tick();setInterval(tick,1000);
function loop(t){NX.particles.frame(t);NX.core.frame(t);raf=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(loop)});
$('env').textContent=C.ENV;$('mUrl').textContent=C.BASE_URL;setState('offline');NX.ui.clear();raf=requestAnimationFrame(loop);})();

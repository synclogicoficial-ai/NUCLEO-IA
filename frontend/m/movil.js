// Pantalla única móvil: encendido, chat con voz y ajustes.
(()=>{const $=id=>document.getElementById(id),C=NX.config,V=NX.voice,body=document.body;
const store={get(k,d){try{const v=localStorage.getItem('nucleo.'+k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem('nucleo.'+k,JSON.stringify(v))}catch{}}};
const prefs=Object.assign({voice:true,engine:'natural',name:'Sulafat',loop:false,user:'',style:'breve'},store.get('prefs',{}));
let history=store.get('chat',[]),on=false,sending=false,speaking=false,epoch=0;const reqs=[];
const LABEL={offline:'Apagado',connecting:'Encendiendo',online:'En línea',listening:'Escuchando',processing:'Pensando',speaking:'Hablando',error:'Sin conexión'};
function setState(s){body.dataset.state=s;NX.orb.set(s);$('statusText').textContent=LABEL[s];$('mic').classList.toggle('live',s==='listening');refresh()}
const greeting=()=>'Hola'+(prefs.user?', '+prefs.user:'')+'. ¿En qué te ayudo?';
function idle(){setState('online');$('hint').textContent=history.length?'Toca el núcleo para hablar':greeting()}
function refresh(){const has=!!$('input').value.trim(),busy=sending||speaking;
 $('send').hidden=!(has||busy);$('mic').hidden=has&&!V.listening;$('send').disabled=sending&&!speaking;
 $('send').setAttribute('aria-label',speaking&&!has?'Detener voz':'Enviar');
 $('send').innerHTML=speaking&&!has?'<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>':'<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'}

// ---------- Mensajes (Markdown básico, sin inyectar HTML) ----------
function inline(el,t){for(const p of t.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/)){if(!p)continue;let m;
 if(/^`.+`$/.test(p)){const c=document.createElement('code');c.textContent=p.slice(1,-1);el.append(c)}
 else if(/^\*\*.+\*\*$/.test(p)){const b=document.createElement('strong');b.textContent=p.slice(2,-2);el.append(b)}
 else if(m=p.match(/^\[([^\]]+)\]\((https?:[^)]+)\)$/)){const l=document.createElement('a');l.textContent=m[1];l.href=m[2];l.target='_blank';l.rel='noopener';l.style.color='#ff6b7f';el.append(l)}
 else el.append(p)}}
function markdown(root,t){t.split('```').forEach((seg,i)=>{
 if(i%2){const pre=document.createElement('pre'),c=document.createElement('code');c.textContent=seg.replace(/^[\w+-]*\n/,'');pre.append(c);root.append(pre);return}
 let list=null,para=null;
 for(const line of seg.split('\n')){let m;
  if(m=line.match(/^\s*([*-]|\d+\.)\s+(.*)/)){const tag=/\d/.test(m[1])?'OL':'UL';if(!list||list.tagName!==tag){list=document.createElement(tag);if(tag==='OL')list.start=parseInt(m[1]);root.append(list)}const li=document.createElement('li');inline(li,m[2]);list.append(li);para=null}
  else if(m=line.match(/^#{1,6}\s+(.*)/)){const h=document.createElement('h4');inline(h,m[1]);root.append(h);list=para=null}
  else if(!line.trim())list=para=null;
  else{list=null;if(!para){para=document.createElement('p');root.append(para)}else para.append('\n');inline(para,line)}}})}
function add(role,text){const d=document.createElement('article');d.className='msg '+(role==='user'?'user':'bot');
 if(role==='user')d.textContent=text;else{markdown(d,text);const tools=document.createElement('div');tools.className='tools';
  const btn=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>fn(b);tools.append(b)};
  btn('Escuchar',()=>{V.unlock();say(text,false)});
  btn('Copiar',async b=>{try{await navigator.clipboard.writeText(text);b.textContent='Copiado'}catch{b.textContent='No disponible'}});d.append(tools)}
 $('log').append(d);body.classList.remove('empty');
 if(role==='user')$('log').scrollTop=$('log').scrollHeight;else $('log').scrollTop=d.offsetTop-$('log').offsetTop-12;return d}
function paint(){$('log').replaceChildren();body.classList.add('empty');history.forEach(t=>add(t.role,t.text));$('log').scrollTop=$('log').scrollHeight}

// ---------- Voz ----------
function quiet(){epoch++;V.stop();V.cancelListen();speaking=false}
async function say(text,thenListen){quiet();const id=epoch;speaking=true;setState('processing');$('hint').textContent='Preparando voz…';
 const done=await V.speak(text,{engine:prefs.engine,voice:prefs.name,
  onStart(){if(id===epoch){setState('speaking');$('hint').textContent='Toca el núcleo para interrumpir'}},
  onFallback(msg){$('voiceNote').textContent='La voz natural no respondió, usé la del teléfono. '+msg.slice(0,140)}});
 if(id!==epoch||!done)return;speaking=false;if(!on)return;idle();if(thenListen)hear()}
function hear(){if(!on||sending)return;quiet();$('err').textContent='';
 setState('listening');$('hint').textContent='Te escucho…';
 V.listen({onText(t){$('input').value=t;grow()},
  onEnd(t){if(!on)return;idle();if(t)send(true)},
  onError(code){V.cancelListen();idle();$('err').textContent=code==='unsupported'?'Este navegador no permite dictar. Prueba con Chrome o usa el micrófono del teclado.':code==='not-allowed'||code==='service-not-allowed'?'Permite el micrófono para hablar con NUCLEO.':'No pude escucharte ('+code+').'}});
 refresh()}

// ---------- Chat ----------
async function send(spoken){const text=$('input').value.trim();if(!text||sending||!on)return;
 quiet();const id=epoch;sending=true;$('err').textContent='';$('input').value='';grow();
 const mine=add('user',text),wait=document.createElement('div');wait.className='thinking';wait.innerHTML='<i></i><i></i><i></i>';$('log').append(wait);$('log').scrollTop=$('log').scrollHeight;
 setState('processing');$('hint').textContent='Pensando…';
 const r=await request('POST','/api/chat',{body:{message:text,history:history.slice(-20),style:prefs.style,user_name:prefs.user},timeout:C.CHAT_TIMEOUT_MS});
 wait.remove();sending=false;
 // Se apagó o se borró la conversación mientras esperábamos.
 if(!on||id!==epoch){if(on)idle();else refresh();return}
 if(r.ok&&r.data&&typeof r.data.reply==='string'){
  history.push({role:'user',text},{role:'model',text:r.data.reply.slice(0,8000)});history=history.slice(-40);store.set('chat',history);
  add('model',r.data.reply);NX.orb.pulse();
  if(prefs.voice)say(r.data.reply,spoken&&prefs.loop);else{idle();if(spoken&&prefs.loop)hear()}}
 else{mine.remove();if(!history.length)body.classList.add('empty');$('input').value=text;grow();
  setState(r.status?'online':'error');$('hint').textContent='';const d=r.data&&r.data.detail;$('err').textContent=typeof d==='string'?d:r.error||'Error desconocido'}}

// ---------- Sistema ----------
async function request(method,path,opts){const r=await NX.api.request(method,path,opts);
 if(path==='/api/chat'&&r.status)NX.uso.add('chat',{ok:r.ok,status:r.status,tokens:r.data&&r.data.tokens,model:r.data&&r.data.model});reqs.unshift(r);reqs.length=Math.min(reqs.length,30);
 $('dMs').textContent=r.ms+' ms';$('hist').replaceChildren(...reqs.map(h=>li(`${h.at.toLocaleTimeString('es-MX')} ${h.method} ${h.path} ${h.status||'ERR'} ${h.ms}ms`)));return r}
const li=t=>{const e=document.createElement('li');e.textContent=t;return e};
async function check(){const r=await request('GET','/health'),d=r.data||{},ok=r.ok&&d.status==='ok';
 $('dStatus').textContent=ok?(d.gemini_configured?'En línea':'Falta GEMINI_API_KEY'):r.error||'Error';$('dModel').textContent=d.model||'—';return {ok,ready:ok&&d.gemini_configured,r}}
async function endpoints(){const r=await request('GET','/openapi.json');if(!r.ok||!r.data||!r.data.paths)return;
 $('eps').replaceChildren(...Object.entries(r.data.paths).flatMap(([p,o])=>Object.keys(o).map(m=>li(m.toUpperCase()+' '+p))))}

// ---------- Encendido ----------
async function powerOn(){V.unlock();$('power').disabled=true;$('offNote').textContent='Encendiendo núcleo…';setState('connecting');NX.orb.pulse();
 const [s]=await Promise.all([check(),new Promise(r=>setTimeout(r,900))]);$('power').disabled=false;
 if(!s.ready){setState('offline');$('offNote').textContent=s.ok?'El servidor no tiene configurada la clave de Gemini.':'No pude conectar. '+(s.r.error||'')+' Toca PRENDER para reintentar.';return}
 on=true;body.classList.remove('off');$('offNote').textContent='Toca para encender el núcleo';NX.orb.pulse();paint();idle();
 if(prefs.voice)say('Núcleo en línea. '+greeting(),false)}
function powerOff(){on=false;quiet();$('sheet').close();$('input').value='';$('err').textContent='';body.classList.add('off','empty');$('hint').textContent='';setState('offline')}

// ---------- Eventos ----------
function grow(){const i=$('input');i.style.height='auto';i.style.height=Math.min(i.scrollHeight,120)+'px';refresh()}
$('power').onclick=powerOn;
$('orbBtn').onclick=()=>{if(!on)return;V.unlock();if(V.listening)V.stopListen();else if(speaking){quiet();idle()}else hear()};
$('mic').onclick=$('orbBtn').onclick;
$('input').oninput=grow;
$('input').onfocus=()=>{if(V.listening){V.cancelListen();idle()}};
$('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();V.unlock();send(false)}};
$('form').onsubmit=e=>{e.preventDefault();V.unlock();if(speaking&&!$('input').value.trim()){quiet();idle()}else send(false)};
for(const [label,text] of [['Redactar un mensaje','Ayúdame a redactar un mensaje para un cliente'],['Dame ideas','Dame ideas para mi negocio'],['Explícame algo','Explícame de forma sencilla '],['Organizar mi día','Ayúdame a organizar mi día']]){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{V.unlock();$('input').value=text;grow();if(text.endsWith(' '))$('input').focus();else send(false)};$('chips').append(b)}
function reset(){quiet();history=[];store.set('chat',history);$('log').replaceChildren();body.classList.add('empty');$('err').textContent='';$('input').value='';grow();if(on&&!sending)idle()}
$('newBtn').onclick=reset;
$('wipe').onclick=()=>{reset();$('sheet').close()};
$('setBtn').onclick=()=>{if(V.listening){V.cancelListen();idle()}NX.uso.render();$('sheet').showModal()};
$('checkKey').onclick=async()=>{const out=$('keyNote');out.textContent='Revisando…';const r=await request('GET','/api/models');
 out.textContent=r.ok?'Clave válida: '+r.data.available.length+' modelos disponibles.':'La clave no respondió. '+String(r.data&&r.data.detail||r.error).slice(0,200)};
$('close').onclick=()=>$('sheet').close();
$('sheet').onclick=e=>{if(e.target===$('sheet'))$('sheet').close()};
for(const [id,key] of [['sVoice','voice'],['sEngine','engine'],['sName','name'],['sLoop','loop'],['sUser','user'],['sStyle','style']]){
 const el=$(id),prop=el.type==='checkbox'?'checked':'value';el[prop]=prefs[key];
 el.onchange=()=>{prefs[key]=prop==='value'?el.value.trim():el.checked;store.set('prefs',prefs);
  $('sName').disabled=prefs.engine!=='natural';if(key==='voice'&&!prefs.voice&&speaking){quiet();if(on)idle()}if(key==='user'&&on&&!speaking&&!sending)idle()}}
$('sName').disabled=prefs.engine!=='natural';
$('testVoice').onclick=()=>{V.unlock();$('voiceNote').textContent='';say('Hola, soy Núcleo. Así es como sueno cuando platicamos.',false)};
$('verify').onclick=async()=>{$('dStatus').textContent='Verificando…';const s=await check();if(s.ok)endpoints()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(reqs.map(h=>`${h.at.toISOString()} ${h.method} ${h.path} ${h.status||'ERR'} ${h.ms}ms ${h.error||''}`).join('\n'));$('copy').textContent='Copiado'}catch{$('copy').textContent='No disponible'}};
$('shutdown').onclick=powerOff;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&on){quiet();if(!sending)idle()}});
$('dEnv').textContent=C.ENV;$('dUrl').textContent=C.BASE_URL.replace(/^https?:\/\//,'');setState('offline');})();

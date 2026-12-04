// Voz: natural (Gemini TTS vía /api/tts) con respaldo en la voz del teléfono; y dictado.
(()=>{const C=NX.config;let ctx,analyser,node,run=0,ctl;
function unlock(){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 if(!ctx){ctx=new A();analyser=ctx.createAnalyser();analyser.fftSize=256;analyser.connect(ctx.destination);
  const buf=new Uint8Array(analyser.fftSize);
  NX.orb.listenTo(()=>{if(!node){return window.speechSynthesis&&speechSynthesis.speaking?.2+.25*Math.random():0}
   analyser.getByteTimeDomainData(buf);let s=0;for(const v of buf)s+=((v-128)/128)**2;return Math.min(1,Math.sqrt(s/buf.length)*4)})}
 if(ctx.state==='suspended')ctx.resume()}
const clean=t=>t.replace(/```[\s\S]*?```/g,' (te dejé el código en pantalla) ').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/https?:\/\/\S+/g,'').replace(/[*_`#>|]/g,'').replace(/\p{Extended_Pictographic}/gu,'').replace(/\s+/g,' ').trim();
function chunks(t,max){const out=[];let cur='';
 for(let s of t.match(/[^.!?;:]+[.!?;:]*\s*/g)||[t]){
  while(s.length>max){let i=s.lastIndexOf(' ',max);if(i<1)i=max;if(cur){out.push(cur);cur=''}out.push(s.slice(0,i));s=s.slice(i)}
  if(cur&&cur.length+s.length>max){out.push(cur);cur=''}cur+=s}
 if(cur.trim())out.push(cur);return out.map(s=>s.trim()).filter(Boolean)}
async function fetchAudio(text,voice,signal){const timer=setTimeout(()=>ctl.abort(),30000);
 try{const r=await fetch(C.BASE_URL+'/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voice}),signal});
  NX.uso.add('voz',{ok:r.ok,status:r.status,tokens:+r.headers.get('X-Tokens')||0,model:r.headers.get('X-Model')});
  if(!r.ok){let d='';try{d=(await r.json()).detail}catch{}throw new Error(typeof d==='string'&&d?d:'HTTP '+r.status)}
  return await ctx.decodeAudioData(await r.arrayBuffer())}finally{clearTimeout(timer)}}
const play=buf=>new Promise(done=>{const n=ctx.createBufferSource();n.buffer=buf;n.connect(analyser);n.onended=()=>{if(node===n)node=null;done()};node=n;n.start()});
function phone(text,id){return new Promise(done=>{if(!window.speechSynthesis)return done();
 const vs=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang)),
  best=vs.sort((a,b)=>score(b)-score(a))[0],parts=chunks(text,180);
 let i=0;(function next(){if(id!==run||i>=parts.length)return done();const u=new SpeechSynthesisUtterance(parts[i++]);
  u.lang=best?best.lang:'es-MX';if(best)u.voice=best;u.rate=1.02;u.onend=next;u.onerror=()=>done();speechSynthesis.speak(u)})()})}
const score=v=>(/es[-_]MX/i.test(v.lang)?4:/es[-_]US/i.test(v.lang)?3:0)+(/natural|neural|google/i.test(v.name)?2:0);
function stop(){run++;if(ctl)ctl.abort();if(node){try{node.stop()}catch{}node=null}if(window.speechSynthesis)speechSynthesis.cancel()}
// Devuelve true si terminó de hablar sin ser interrumpida.
async function speak(raw,{engine,voice,onStart,onFallback}){stop();const id=run,text=clean(raw);if(!text)return true;
 let rest=null;
 if(engine==='natural'&&ctx){ctl=new AbortController();const parts=chunks(text.slice(0,4000),420);let i=0,next;
  try{next=fetchAudio(parts[0],voice,ctl.signal);
   for(;i<parts.length;i++){const buf=await next;if(id!==run)return false;
    if(i+1<parts.length){next=fetchAudio(parts[i+1],voice,ctl.signal);next.catch(()=>{})}
    if(!i)onStart();await play(buf);if(id!==run)return false}}
  catch(e){if(id!==run)return false;rest=parts.slice(i).join(' ');onFallback(e.message)}}
 else rest=text;
 if(rest){onStart();await phone(rest,id)}
 return id===run}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
function listen({onText,onEnd,onError}){if(!SR){onError('unsupported');return}
 const r=new SR();rec=r;let final='';r.lang='es-MX';r.interimResults=true;r.continuous=false;
 r.onresult=e=>{let t='';for(const res of e.results)t+=res[0].transcript;final=t;onText(t)};
 r.onerror=e=>{if(e.error!=='aborted'&&e.error!=='no-speech')onError(e.error)};
 r.onend=()=>{if(rec!==r)return;rec=null;onEnd(final.trim())};
 try{r.start()}catch{rec=null;onError('start')}}
function cancelListen(){const r=rec;rec=null;if(r)r.abort()}
NX.voice={unlock,speak,stop,listen,cancelListen,stopListen(){if(rec)rec.stop()},get listening(){return !!rec}};})();

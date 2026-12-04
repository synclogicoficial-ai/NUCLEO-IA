// Contador de consumo de la API Key en este dispositivo. El día se corta a medianoche del Pacífico.
(()=>{const $=id=>document.getElementById(id),KEY='nucleo.uso',LIM='nucleo.limites';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let days=read(KEY),limits=read(LIM);
const TZ='America/Los_Angeles',today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const blank=()=>({n:0,fail:0,tokens:0,hit:false,model:''}),num=n=>n.toLocaleString('es-MX');
function untilReset(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const left=1440-(+p.hour*60 + +p.minute);return Math.floor(left/60)+' h '+left%60+' min'}
function add(kind,{ok,status,tokens,model}){const d=today();days=read(KEY);const day=days[d]||(days[d]={}),u=day[kind]||(day[kind]=blank());
 if(ok){u.n++;u.tokens+=tokens||0;u.hit=false}else{u.fail++;if(status===429)u.hit=true}
 if(model)u.model=model;for(const old of Object.keys(days).sort().slice(0,-7))delete days[old];write(KEY,days);render()}
function meter(kind,title){const u=(days[today()]||{})[kind]||blank(),lim=+limits[kind]||0,box=document.createElement('div'),
 pct=lim?Math.min(100,Math.round(u.n/lim*100)):0,full=u.hit||(lim&&u.n>=lim);
 box.className='meter'+(full?' full':pct>=80?' warn':'');
 const head=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=title;b.textContent=num(u.n)+(lim?' / '+num(lim):'')+' peticiones';head.append(a,b);box.append(head);
 if(lim){const p=document.createElement('progress');p.max=100;p.value=full?100:pct;p.setAttribute('aria-label',title);box.append(p)}
 const s=document.createElement('small');
 s.textContent=(u.hit?'Google avisó que se alcanzó un límite. ':lim?(full?'Llegaste a tu límite. ':'Te quedan '+num(lim-u.n)+' ('+pct+'% usado). '):'Escribe tu límite abajo para ver cuánto te queda. ')+num(u.tokens)+' tokens'+(u.fail?' · '+u.fail+' fallidas':'')+(u.model?' · '+u.model:'');
 box.append(s);return box}
function render(){if(!$('usage'))return;days=read(KEY);$('usage').replaceChildren(meter('chat','Chat'),meter('voz','Voz natural'));
 $('reset').textContent='La cuota diaria se reinicia en '+untilReset()+'.';
 const rows=Object.keys(days).sort().reverse().map(d=>{const li=document.createElement('li'),c=days[d].chat||blank(),v=days[d].voz||blank();li.textContent=`${d}: chat ${c.n} · voz ${v.n} · ${num(c.tokens+v.tokens)} tokens`;return li});
 if(!rows.length){const li=document.createElement('li');li.textContent='Sin consumo registrado.';rows.push(li)}$('days').replaceChildren(...rows)}
for(const [id,kind] of [['limChat','chat'],['limVoz','voz']]){const el=$(id);el.value=limits[kind]||'';el.oninput=()=>{limits[kind]=Math.max(0,Math.floor(+el.value||0));write(LIM,limits);render()}}
render();window.NX.uso={add,render};})();

(()=>{const $=id=>document.getElementById(id),hist=[];let cur='';const EMPTY='Sin resultados. Pulsa VERIFICAR SISTEMA.';
const fmt=d=>typeof d==='string'?d:JSON.stringify(d,null,2);
function show(r){cur=`${r.method} ${r.path}\n${r.status||'---'} · ${r.ms} ms${r.error?'\nERROR: '+r.error:''}\n\n${r.data==null?'':fmt(r.data)}`;
 $('out').textContent=cur.length>20000?cur.slice(0,20000)+'\n… (recortado)':cur}
function spark(){const c=$('spark'),w=c.clientWidth||600,h=160,x=c.getContext('2d');c.width=w;x.clearRect(0,0,w,h);const v=hist.map(r=>r.ms).reverse();if(!v.length)return;
 const mx=Math.max(...v,50);x.strokeStyle='#F00025';x.lineWidth=2;x.beginPath();v.forEach((ms,i)=>{const px=v.length<2?w/2:i/(v.length-1)*(w-20)+10,py=h-10-ms/mx*(h-30);i?x.lineTo(px,py):x.moveTo(px,py)});x.stroke();
 x.fillStyle='#858585';x.font='11px monospace';x.fillText('máx '+mx+' ms',10,12)}
NX.ui={
 log(r){hist.unshift(r);hist.length=Math.min(hist.length,50);
  $('hist').replaceChildren(...hist.map(h=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className=h.ok?'ok':'bad';
   b.textContent=`${h.at.toLocaleTimeString('es-MX')} ${h.method} ${h.path} ${h.status||'ERR'} ${h.ms}ms`;b.onclick=()=>show(h);li.append(b);return li}));
  show(r);const ok=hist.filter(h=>h.ok).length;
  $('mStatus').textContent=r.ok?'En línea':(r.status?'Responde con error':'Sin conexión');$('mReq').textContent=`${hist.length} (${ok} ok / ${hist.length-ok} error)`;
  $('mMs').textContent=r.ms+' ms';$('mHttp').textContent=r.status||'—';if(r.ok)$('mSync').textContent=r.at.toLocaleString('es-MX');spark()},
 endpoints(spec){const ul=$('eps'),items=[];for(const [p,ops] of Object.entries(spec.paths||{}))for(const m of Object.keys(ops)){if(!['get','post','put','patch','delete'].includes(m))continue;
  const li=document.createElement('li'),b=document.createElement('button'),s=document.createElement('b');b.type='button';s.textContent=m.toUpperCase();
  b.append(s,' '+p);b.onclick=()=>NX.app.load(m.toUpperCase(),p);li.append(b);items.push(li)}
  ul.replaceChildren(...items);$('epNote').textContent=items.length+' endpoints encontrados. Selecciona uno para cargarlo en Data Console.'},
 clear(){hist.length=0;$('hist').replaceChildren();$('out').textContent=EMPTY;cur='';spark()},spark};
$('clear').onclick=NX.ui.clear;
$('copy').onclick=async()=>{const b=$('copy');try{await navigator.clipboard.writeText(cur||$('out').textContent);b.textContent='Copiado'}catch{b.textContent='No disponible'}setTimeout(()=>b.textContent='Copiar',1400)};})();

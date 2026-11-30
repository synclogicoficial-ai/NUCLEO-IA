(()=>{const cv=document.getElementById('bg'),x=cv.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W,H,P=[],waves=[],mode='offline',m={x:-999,y:-999};const L=115;
function size(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);
 const n=Math.floor(Math.min(120,W*H/15000)*(reduced?.4:1));
 P=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,vx:0,vy:0,z:.3+Math.random()*.7,l:0,d:999}))}
addEventListener('resize',size);addEventListener('pointermove',e=>{m.x=e.clientX;m.y=e.clientY});addEventListener('pointerleave',()=>{m.x=m.y=-999});size();
NX.particles={set(s){mode=s},pulse(){waves.push({r:0})},
frame(){x.clearRect(0,0,W,H);const cx=W/2,cy=H/2,dim=mode==='offline'?.35:1,sp=(mode==='processing'?2.2:1)*(reduced?.25:1);
 waves=waves.filter(w=>(w.r+=7)<Math.hypot(W,H)/1.5);
 for(const p of P){p.vx+=(Math.random()-.5)*.03;p.vy+=(Math.random()-.5)*.03;
  if(mode==='connecting'){p.vx+=(cx-p.x)*.00008;p.vy+=(cy-p.y)*.00008}
  const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);if(d<130&&!reduced){p.vx+=dx/d*.05;p.vy+=dy/d*.05}
  p.vx*=.985;p.vy*=.985;p.x+=p.vx*sp*(.5+p.z)*2;p.y+=p.vy*sp*(.5+p.z)*2;
  if(p.x<0)p.x=W;else if(p.x>W)p.x=0;if(p.y<0)p.y=H;else if(p.y>H)p.y=0;
  const rc=Math.hypot(p.x-cx,p.y-cy);for(const w of waves)if(Math.abs(rc-w.r)<28)p.l=1;p.l*=.95;p.d=d}
 x.lineWidth=1;
 for(let i=0;i<P.length;i++){const a=P[i];
  for(let j=i+1;j<P.length;j++){const b=P[j],dx=a.x-b.x;if(dx>L||dx<-L)continue;const d=Math.hypot(dx,a.y-b.y);
   if(d<L){x.strokeStyle=`rgba(240,0,37,${(1-d/L)*.4*dim*(.5+Math.max(a.l,b.l))})`;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}}
  if(a.d<150){x.strokeStyle=`rgba(255,255,255,${(1-a.d/150)*.35})`;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(m.x,m.y);x.stroke()}
  x.fillStyle=a.l>.5?`rgba(255,255,255,${a.l})`:`rgba(240,0,37,${(.4+.6*a.z)*dim})`;
  x.beginPath();x.arc(a.x,a.y,1+a.z*1.2+a.l*2,0,6.283);x.fill()}}};})();

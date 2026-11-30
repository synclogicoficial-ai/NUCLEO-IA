(()=>{const cv=document.getElementById('core'),x=cv.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const img=new Image();img.src='assets/isotipo.png';
const SP={offline:0,connecting:.025,online:.006,processing:.03,error:.012},TG={offline:.25,connecting:.65,online:1,processing:1,error:.9};
let S=300,st='offline',a=0,k=.25,waves=[],last=0;
function size(){const r=cv.parentElement.getBoundingClientRect(),s=Math.round(Math.max(240,Math.min(r.width,innerHeight*.48,520))),d=Math.min(devicePixelRatio||1,2);
 cv.style.width=cv.style.height=s+'px';cv.width=cv.height=s*d;x.setTransform(d,0,0,d,0,0);S=s}
addEventListener('resize',size);size();
const arc=(r,w,al,dash,off,from=0,to=6.283)=>{x.setLineDash(dash||[]);x.lineDashOffset=off||0;x.lineWidth=w;x.strokeStyle=`rgba(240,0,37,${al*k})`;x.beginPath();x.arc(S/2,S/2,r,from,to);x.stroke()};
NX.core={set(s){st=s},pulse(){waves.push(0)},
frame(t){if(!cv.offsetParent)return;if(st==='processing'&&t-last>700){last=t;waves.push(0)}
 k+=(TG[st]-k)*.06;if(!reduced)a+=SP[st];const c=S/2,R=S*.46,bl=st==='error'?(Math.sin(t/110)+1)/2:(Math.sin(t/800)+1)/2;
 x.clearRect(0,0,S,S);
 const g=x.createRadialGradient(c,c,R*.1,c,c,R);g.addColorStop(0,`rgba(240,0,37,${.3*k*(.6+.4*bl)})`);g.addColorStop(1,'rgba(240,0,37,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
 arc(R,2,.9);arc(R*.88,1,.5,[3,9],-a*120);
 x.save();x.translate(c,c);x.rotate(a);x.translate(-c,-c);for(let i=0;i<3;i++)arc(R*.72,5,1,null,0,i*2.09,i*2.09+1.2);x.restore();
 x.save();x.translate(c,c);x.rotate(-a*1.6);x.translate(-c,-c);arc(R*.58,2,.8,[10,6]);x.restore();
 x.save();x.translate(c,c);x.rotate(a*.5);for(let i=0;i<48;i++){x.rotate(.1309);x.strokeStyle=`rgba(240,0,37,${(i%4?.25:.8)*k})`;x.lineWidth=1;x.beginPath();x.moveTo(R*.93,0);x.lineTo(R*(i%4?.96:1.0),0);x.stroke()}x.restore();
 waves=waves.map(w=>w+.018).filter(w=>w<1);for(const w of waves){x.setLineDash([]);x.lineWidth=2;x.strokeStyle=`rgba(240,0,37,${(1-w)*.8})`;x.beginPath();x.arc(c,c,R*(.3+w*.75),0,6.283);x.stroke()}
 if(img.complete){const s=R*.78*(1+.03*bl*k);x.globalCompositeOperation='lighter';x.globalAlpha=.35+.65*k;x.drawImage(img,c-s/2,c-s/2,s,s);x.globalAlpha=1;x.globalCompositeOperation='source-over'}}};})();

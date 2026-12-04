// La bolita del core: esfera animada que reacciona al estado y al audio.
(()=>{const cv=document.getElementById('orb'),x=cv.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const img=new Image();img.src='../assets/isotipo.png';
const SPEED={offline:0,connecting:.05,online:.008,listening:.02,processing:.06,speaking:.025,error:.01};
let state='offline',a=0,power=.15,level=0,waves=[],S=0,last=0,source=null;
function size(){const d=Math.min(devicePixelRatio||1,2),s=cv.clientWidth;if(!s||s===S)return;S=s;cv.width=cv.height=s*d;x.setTransform(d,0,0,d,0,0)}
function circle(r){x.beginPath();x.arc(S/2,S/2,r,0,6.283)}
function frame(t){requestAnimationFrame(frame);if(document.hidden)return;size();if(!S)return;
 power+=((state==='offline'?.15:1)-power)*.04;if(!reduced)a+=SPEED[state];
 let target=source?source():0;
 if(state==='listening')target=.25+.2*Math.abs(Math.sin(t/180));
 level+=(target-level)*.3;
 if((state==='processing'||state==='listening')&&t-last>700){last=t;waves.push(0)}
 const c=S/2,R=S*.36*(1+level*.16+(reduced?0:.015*Math.sin(t/700)));
 x.clearRect(0,0,S,S);
 let g=x.createRadialGradient(c,c,R*.7,c,c,S/2);g.addColorStop(0,`rgba(240,0,37,${(.4+level*.5)*power})`);g.addColorStop(1,'rgba(240,0,37,0)');x.fillStyle=g;x.fillRect(0,0,S,S);
 g=x.createRadialGradient(c-R*.35,c-R*.4,R*.05,c,c,R);g.addColorStop(0,`rgba(255,110,130,${power})`);g.addColorStop(.35,`rgba(170,0,28,${power})`);g.addColorStop(1,'rgba(18,0,4,1)');x.fillStyle=g;circle(R);x.fill();
 if(img.complete&&img.naturalWidth){x.save();circle(R);x.clip();x.globalCompositeOperation='lighter';x.globalAlpha=.15+.75*power;const s=R*1.45;x.drawImage(img,c-s/2,c-s/2,s,s);x.restore()}
 x.strokeStyle=`rgba(240,0,37,${.9*power})`;x.lineWidth=1.5;circle(R);x.stroke();
 for(let i=0;i<3;i++){x.beginPath();const from=a*(i%2?-1.4:1)+i*2.1;x.lineWidth=i?1.5:3;x.arc(c,c,R*(1.1+i*.07),from,from+1.1+level);x.stroke()}
 waves=waves.map(w=>w+.016).filter(w=>w<1);for(const w of waves){x.strokeStyle=`rgba(240,0,37,${(1-w)*.6})`;x.lineWidth=1.5;circle(R*(1+w*.38));x.stroke()}}
requestAnimationFrame(frame);
window.NX.orb={set(s){state=s},pulse(){waves.push(0)},listenTo(fn){source=fn}};})();

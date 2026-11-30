(()=>{
// En local (uvicorn / http.server) usa el backend en 127.0.0.1:8000.
// En producción (Vercel) la UI y la API viven en el mismo origen, así que no hay CORS ni URL fija.
const h=location.hostname,isLocal=h==='localhost'||h==='127.0.0.1'||h==='';
window.NX={config:{
 BASE_URL:isLocal?'http://127.0.0.1:8000':location.origin,
 HEALTH_PATH:'/openapi.json',
 TIMEOUT_MS:10000,CHAT_TIMEOUT_MS:60000,
 ENV:isLocal?'LOCAL':'PRODUCCIÓN',
 VOICE_WORD:'Núcleo'}};
})();

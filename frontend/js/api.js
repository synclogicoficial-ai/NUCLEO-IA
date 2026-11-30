(()=>{const C=NX.config,inflight=new Map();
NX.api={request(method,path,{body,query,timeout}={}){
 method=method.toUpperCase();let url=C.BASE_URL+path;if(query)url+='?'+new URLSearchParams(query);
 const limit=timeout||C.TIMEOUT_MS,key=method+' '+url+(body!==undefined?JSON.stringify(body):'');
 if(inflight.has(key))return inflight.get(key);
 const p=(async()=>{const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),limit),t0=performance.now();
  const r={method,path,status:0,ok:false,ms:0,data:null,error:null,at:new Date()};
  try{const o={method,signal:ctl.signal,headers:{Accept:'application/json'}};
   if(body!==undefined&&method!=='GET'&&method!=='DELETE'){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body)}
   const res=await fetch(url,o);r.status=res.status;r.ok=res.ok;const txt=await res.text();
   try{r.data=txt?JSON.parse(txt):null}catch{r.data=txt;if(res.ok){r.ok=false;r.error='La respuesta no es JSON válido'}}
   if(!res.ok)r.error='HTTP '+res.status;
  }catch(e){r.error=e.name==='AbortError'?'Tiempo agotado ('+limit/1000+' s)':'Sin conexión con el backend. Revisa que uvicorn esté activo y que CORS permita este origen.'}
  finally{clearTimeout(tm);r.ms=Math.round(performance.now()-t0)}
  return r})().finally(()=>inflight.delete(key));
 inflight.set(key,p);return p}};})();

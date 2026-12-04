# NUCLEO · Sync Logic
1. Backend: `uvicorn main:app --reload` (http://127.0.0.1:8000). Agrega el CORS de `main_cors_snippet.py` a tu main.py.
2. Frontend: `python -m http.server 5500 --directory frontend` y abre http://127.0.0.1:5500
3. Pulsa VERIFICAR SISTEMA. Hace GET a `HEALTH_PATH` (js/config.js, por defecto /openapi.json) y lista tus endpoints reales.
Ajusta BASE_URL, HEALTH_PATH y ENV en `frontend/js/config.js`. Sin build ni dependencias.


## Versión celular
En pantallas de 900 px o menos, "/" abre `/m/`: botón PRENDER, núcleo, chat con voz y ajustes. El panel completo queda en `/?panel`.
La voz natural usa `POST /api/tts` (modelo en `GEMINI_TTS_MODEL`); si falla se usa la voz del teléfono. Diagnóstico: `/api/tts/status`.
Ajustes > Consumo cuenta peticiones y tokens por dispositivo (día en hora del Pacífico, que es cuando Google reinicia la cuota).

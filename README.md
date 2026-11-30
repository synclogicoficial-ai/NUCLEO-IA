# NUCLEO · Sync Logic
1. Backend: `uvicorn main:app --reload` (http://127.0.0.1:8000). Agrega el CORS de `main_cors_snippet.py` a tu main.py.
2. Frontend: `python -m http.server 5500 --directory frontend` y abre http://127.0.0.1:5500
3. Pulsa VERIFICAR SISTEMA. Hace GET a `HEALTH_PATH` (js/config.js, por defecto /openapi.json) y lista tus endpoints reales.
Ajusta BASE_URL, HEALTH_PATH y ENV en `frontend/js/config.js`. Sin build ni dependencias.

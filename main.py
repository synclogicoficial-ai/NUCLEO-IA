"""
NUCLEO · Sync Logic — Backend FastAPI con Gemini + frontend estático.

Local:       uvicorn main:app --reload   ->  http://127.0.0.1:8000  (UI en "/", API en /api/*, docs en /docs)
Producción:  https://nucleo-ia-git-main-synclogicoficial-2781.vercel.app/
"""
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

load_dotenv()

# ---------- Configuración ----------
BASE_URL = "https://nucleo-ia-git-main-synclogicoficial-2781.vercel.app"
FRONTEND_DIR = Path(__file__).parent / "frontend"

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_TIMEOUT_MS = int(os.getenv("GEMINI_TIMEOUT_MS", "50000"))
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

# Orígenes que pueden llamar a la API desde otro dominio/puerto (la UI servida
# por esta misma app no necesita CORS).
CORS_ORIGINS = [
    BASE_URL,
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    *[o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()],
]

GEMINI_USE_VERTEX = os.getenv("GEMINI_USE_VERTEX", "auto").lower()
USE_VERTEX = GEMINI_USE_VERTEX == "true" or (
    GEMINI_USE_VERTEX == "auto" and GEMINI_API_KEY.startswith("AQ."))

SYSTEM_PROMPT = (
    "Eres NUCLEO, la inteligencia artificial de Sync Logic. "
    "Responde siempre en español, de forma clara, precisa y concisa. "
    "Si no sabes algo, dilo; no inventes datos."
)


# ---------- Modelos ----------
class Turn(BaseModel):
    role: Literal["user", "model"]
    text: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)
    history: list[Turn] = Field(default_factory=list, max_length=40)


class ChatResponse(BaseModel):
    reply: str
    model: str


# ---------- Instancia ----------
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.gemini = (
        genai.Client(vertexai=USE_VERTEX, api_key=GEMINI_API_KEY,
                     http_options=types.HttpOptions(timeout=GEMINI_TIMEOUT_MS))
        if GEMINI_API_KEY else None)
    yield


app = FastAPI(title="NUCLEO · Sync Logic API", version="1.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    # Alias y previews de Vercel del proyecto (nucleo-ia.vercel.app, nucleo-ia-git-*.vercel.app, ...)
    allow_origin_regex=r"^https://nucleo-ia[a-z0-9-]*\.vercel\.app$",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# ---------- Endpoints de API ----------
@app.get("/api/info")
async def info():
    return {"system": "NUCLEO", "company": "Sync Logic", "production_url": BASE_URL, "docs": "/docs"}


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "gemini_configured": app.state.gemini is not None,
        "model": GEMINI_MODEL,
        "provider": "vertex-ai-express" if USE_VERTEX else "gemini-developer-api",
        "environment": "production" if os.getenv("VERCEL") else "local",
    }


@app.get("/api/models")
async def models():
    """Diagnóstico: modelos que tu clave puede usar con generateContent."""
    client = app.state.gemini
    if client is None:
        raise HTTPException(503, "GEMINI_API_KEY no está configurada.")
    try:
        found = []
        async for m in await client.aio.models.list():
            if "generateContent" in (m.supported_actions or []):
                found.append(m.name)
    except Exception as exc:
        logging.exception("Fallo al listar modelos")
        raise HTTPException(
            502, f"No se pudo listar modelos ({type(exc).__name__}): {str(exc)[:300]}") from exc
    return {"configured_model": GEMINI_MODEL, "available": sorted(found)}


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    client = app.state.gemini
    if client is None:
        raise HTTPException(503, "GEMINI_API_KEY no está configurada.")

    contents = [
        types.Content(role=t.role, parts=[types.Part.from_text(text=t.text)])
        for t in req.history
    ]
    contents.append(types.Content(role="user", parts=[types.Part.from_text(text=req.message)]))

    try:
        result = await client.aio.models.generate_content(
            model=GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
        )
    except Exception as exc:
        logging.exception("Fallo al consultar Gemini")
        raise HTTPException(
            502, f"Error al consultar Gemini ({type(exc).__name__}): {str(exc)[:300]}") from exc

    if not result.text:
        raise HTTPException(502, "Gemini no devolvió texto (posible bloqueo de seguridad).")
    return ChatResponse(reply=result.text, model=GEMINI_MODEL)


# ---------- Frontend (debe ir al final, después de todas las rutas) ----------
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")

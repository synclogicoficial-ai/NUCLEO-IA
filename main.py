"""
NUCLEO · Sync Logic — Backend FastAPI con Gemini + frontend estático.

Local:       uvicorn main:app --reload   ->  http://127.0.0.1:8000  (UI en "/", API en /api/*, docs en /docs)
Producción:  https://nucleo-ia-git-main-synclogicoficial-2781.vercel.app/
"""
import base64
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Response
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

# Voz natural (Gemini TTS). Si falla, la app móvil usa la voz del teléfono.
GEMINI_TTS_MODEL = os.getenv("GEMINI_TTS_MODEL", "gemini-3.8-flash-lite-tts")
TTS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
TTS_STYLE = ("Habla en español de México, con tono cálido, cercano y natural, "
             "como en una conversación entre dos personas.")
Voice = Literal["Sulafat", "Kore", "Aoede", "Leda", "Achird", "Puck", "Charon", "Orus"]
STYLES = {
    "breve": "Contesta en pocas frases.",
    "normal": "",
    "detallado": "Explica con detalle y ejemplos cuando ayuden.",
}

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
    style: Literal["breve", "normal", "detallado"] = "normal"
    user_name: str = Field(default="", max_length=40)


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=900)
    voice: Voice = "Sulafat"


class ChatResponse(BaseModel):
    reply: str
    model: str
    tokens: int = 0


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
    expose_headers=["X-Tokens", "X-Model"],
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

    system = f"{SYSTEM_PROMPT} {STYLES[req.style]}".strip()
    name = " ".join(req.user_name.split())
    if name:
        system += f" La persona con la que hablas se llama {name}."

    try:
        result = await client.aio.models.generate_content(
            model=GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(system_instruction=system),
        )
    except Exception as exc:
        logging.exception("Fallo al consultar Gemini")
        if getattr(exc, "code", None) == 429:
            raise HTTPException(429, "Se alcanzó el límite de tu clave de Gemini. Revisa Ajustes > Consumo.") from exc
        raise HTTPException(
            502, f"Error al consultar Gemini ({type(exc).__name__}): {str(exc)[:300]}") from exc

    if not result.text:
        raise HTTPException(502, "Gemini no devolvió texto (posible bloqueo de seguridad).")
    usage = result.usage_metadata
    return ChatResponse(reply=result.text, model=GEMINI_MODEL,
                        tokens=(usage.total_token_count if usage else 0) or 0)


async def synthesize(text: str, voice: str) -> tuple[bytes, int]:
    """Convierte texto en audio WAV con Gemini TTS (Interactions API)."""
    if not GEMINI_API_KEY or USE_VERTEX:
        raise HTTPException(503, "La voz natural necesita una clave de Gemini (AI Studio).")
    body = {
        "model": GEMINI_TTS_MODEL,
        "store": False,
        "input": [{"type": "user_input", "content": [{
            "type": "text", "text": text,
            "annotations": [{"type": "speech_metadata", "style": TTS_STYLE}],
        }]}],
        "response_format": {"type": "audio", "mime_type": "audio/wav"},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }
    try:
        async with httpx.AsyncClient(timeout=GEMINI_TIMEOUT_MS / 1000) as http:
            res = await http.post(TTS_URL, json=body, headers={"x-goog-api-key": GEMINI_API_KEY})
        if res.status_code != 200:
            logging.error("TTS %s: %s", res.status_code, res.text[:500])
            if res.status_code == 429:
                raise HTTPException(429, "Se alcanzó el límite de la voz natural en tu clave de Gemini.")
            raise HTTPException(502, f"Gemini TTS respondió {res.status_code}: {res.text[:300]}")
        data = res.json()
        blocks = [
            c["data"]
            for step in data.get("steps", []) if step.get("type") == "model_output"
            for c in step.get("content", []) if c.get("type") == "audio" and c.get("data")
        ]
        if not blocks:
            raise HTTPException(502, "Gemini TTS no devolvió audio.")
        tokens = (data.get("usage") or {}).get("total_tokens") or 0
        return base64.b64decode(blocks[-1]), int(tokens)
    except HTTPException:
        raise
    except Exception as exc:
        logging.exception("Fallo al generar voz")
        raise HTTPException(502, f"Error al generar voz ({type(exc).__name__}).") from exc


@app.post("/api/tts")
async def tts(req: TTSRequest):
    audio, tokens = await synthesize(req.text, req.voice)
    return Response(audio, media_type="audio/wav",
                    headers={"X-Tokens": str(tokens), "X-Model": GEMINI_TTS_MODEL})


_tts_check: dict | None = None


@app.get("/api/tts/status")
async def tts_status():
    """Diagnóstico: prueba la voz natural (el éxito se guarda para no gastar cuota)."""
    global _tts_check
    if _tts_check is None:
        try:
            audio, _ = await synthesize("Núcleo en línea.", "Sulafat")
        except HTTPException as exc:
            return {"ok": False, "model": GEMINI_TTS_MODEL, "error": exc.detail}
        _tts_check = {"ok": True, "model": GEMINI_TTS_MODEL, "bytes": len(audio),
                      "wav": audio[:4] == b"RIFF"}
    return _tts_check


# ---------- Frontend (debe ir al final, después de todas las rutas) ----------
if FRONTEND_DIR.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")

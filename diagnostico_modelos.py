"""diagnostico_modelos.py: lista los modelos que tu clave puede usar con generateContent,
prueba el que elijas y, si responde, actualiza GEMINI_MODEL en .env.

Uso (desde la carpeta del proyecto, con el .venv activo):
    python diagnostico_modelos.py
"""
import os
import re
import sys
import time
from pathlib import Path

from dotenv import load_dotenv
from google import genai

ENV = Path(".env")

# 1) ¿Hay una variable de Windows que esté pisando al .env?
shadow = os.environ.get("GEMINI_MODEL")
if shadow:
    print(f"AVISO: existe una variable de entorno de Windows GEMINI_MODEL={shadow!r}.")
    print("       load_dotenv() no la sobrescribe por defecto; main.py podría estar usando ese valor.\n")

load_dotenv(ENV, override=True)
key = os.getenv("GEMINI_API_KEY", "").strip()
if not key:
    sys.exit("Falta GEMINI_API_KEY en .env")

client = genai.Client(api_key=key)  # Google AI Studio, sin Vertex

# 2) Modelos disponibles para generateContent
usable = sorted(
    m.name.removeprefix("models/")
    for m in client.models.list()
    if "generateContent" in (m.supported_actions or [])
)
if not usable:
    sys.exit("La clave no tiene modelos con generateContent. Revisa el proyecto en AI Studio.")

print("Modelos disponibles:")
for i, name in enumerate(usable):
    print(f"  [{i}] {name}")

# 3) Elegir, probar y guardar
raw = input("\nNúmero del modelo a usar (Enter para salir): ").strip()
if not raw.isdigit() or int(raw) >= len(usable):
    sys.exit("Sin cambios.")
choice = usable[int(raw)]

t0 = time.perf_counter()
try:
    r = client.models.generate_content(model=choice, contents="Responde solo: ok")
except Exception as exc:
    sys.exit(f"{choice} falló: {type(exc).__name__}: {str(exc)[:300]}")
print(f"{choice} respondió {r.text!r} en {time.perf_counter() - t0:.1f} s")

txt = ENV.read_text(encoding="utf-8") if ENV.exists() else ""
if re.search(r"^GEMINI_MODEL=.*$", txt, re.M):
    txt = re.sub(r"^GEMINI_MODEL=.*$", f"GEMINI_MODEL={choice}", txt, flags=re.M)
else:
    txt += f"\nGEMINI_MODEL={choice}\n"
ENV.write_text(txt, encoding="utf-8")
print(f".env actualizado con GEMINI_MODEL={choice}. Reinicia uvicorn.")

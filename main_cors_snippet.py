# Agrega esto a tu main.py, justo después de crear `app = FastAPI()`:
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_methods=["*"], allow_headers=["*"])

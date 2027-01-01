from pathlib import Path
from fastapi.staticfiles import StaticFiles
from main import app

dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"
app.router.routes[:] = [r for r in app.router.routes if getattr(r, "path", None) != "/"]
app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")

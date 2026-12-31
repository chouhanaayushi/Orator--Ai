import logging
from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from speech_analysis import analyze_speech

app = FastAPI(title="Orator AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20000)
    source: Literal["text", "voice"] = "text"
    duration: float | None = Field(default=None, gt=0, le=180)


class GrammarRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1500)


@app.get("/")
def home():
    return {"message": "Welcome to Orator AI", "status": "running"}


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "service": "orator-ai"}


@app.post("/api/v1/analyze")
def analyze(request: SpeechRequest):
    text = request.text.strip()

    if not text:
        raise HTTPException(422, "A transcript is required.")

    if request.source == "voice" and request.duration is None:
        raise HTTPException(422, "Voice analysis requires recorded duration.")

    return analyze_speech(text, request.duration, request.source)


@app.post("/api/v1/grammar")
def grammar(request: GrammarRequest):
    text = request.text.strip()

    if not text:
        raise HTTPException(422, "Enter a sentence first.")

    try:
        from grammar_analysis import analyze_grammar
        return analyze_grammar(text)

    except Exception:
        logging.getLogger(__name__).exception("Grammar engine failed")
        raise HTTPException(503, "Grammar engine unavailable.")
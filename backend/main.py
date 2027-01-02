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

"""Optional cloud speech-recognition proxy. No audio or transcript is saved."""
import asyncio
from collections import deque
import json
import os
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request as URLRequest, build_opener

from fastapi import Request
from starlette.concurrency import run_in_threadpool

_ASR_URL = "https://orator-asr-test.onrender.com/transcribe"
_WHISPER_ASR_URL = "https://orator-whisper-test.onrender.com/transcribe"
_ASR_MAX_BYTES = 3 * 1024 * 1024
_ASR_ORIGINS = {
    "https://orator-ai-rr3p.onrender.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
}
_asr_gate = asyncio.Lock()
_asr_calls: deque[float] = deque()


def _asr_token(whisper: bool = False):
    return os.getenv("WHISPER_ASR_TOKEN" if whisper else "ASR_TOKEN", "").strip()


@app.get("/api/v1/asr-status")
def asr_status():
    # Configuration status only; the remote service can still be asleep or unavailable.
    return {"enabled": len(_asr_token()) >= 24, "max_recording_seconds": 30,
            "whisper_enabled": len(_asr_token(True)) >= 24, "whisper_max_recording_seconds": 20}


class _NoASRRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _remote_asr(raw: bytes, token: str, whisper: bool = False):
    expected_model = "whisper-tiny.en-q5_1" if whisper else "vosk-small-en-us"
    max_seconds = 20 if whisper else 30
    request = URLRequest(_WHISPER_ASR_URL if whisper else _ASR_URL, data=raw, method="POST", headers={
        "Content-Type": "application/octet-stream",
        "X-ASR-Token": token,
        "Accept": "application/json",
    })
    try:
        with build_opener(_NoASRRedirect()).open(request, timeout=245 if whisper else 125) as response:
            payload = json.loads(response.read(16385))
    except HTTPError as error:
        if error.code in (400, 413, 422):
            raise HTTPException(422, f"Cloud recognition could not process this audio. Try a clear English recording under {max_seconds} seconds.")
        if error.code == 429:
            raise HTTPException(429, "Cloud speech engine is busy. Please retry in a minute.")
        raise HTTPException(503, "Cloud recognition is unavailable. Use manual transcript or Whisper.")
    except (URLError, TimeoutError, OSError, ValueError):
        raise HTTPException(503, "Cloud recognition is unavailable or timed out. Use manual transcript or Whisper.")
    if not isinstance(payload, dict):
        raise HTTPException(502, "Invalid speech recognition response.")
    text = payload.get("text")
    duration = payload.get("duration_seconds")
    if (not isinstance(text, str) or not text.strip() or len(text) > 4000
            or isinstance(duration, bool) or not isinstance(duration, (int, float))
            or not 1 <= duration <= max_seconds
            or payload.get("model") != expected_model):
        raise HTTPException(502, "Invalid speech recognition response.")
    return {"text": text.strip(), "duration_seconds": duration,
            "model": expected_model, "review_required": True}


@app.post("/api/v1/transcribe")
async def cloud_transcribe(request: Request):
    return await _cloud_transcribe(request, False)


@app.post("/api/v1/transcribe-whisper")
async def cloud_transcribe_whisper(request: Request):
    return await _cloud_transcribe(request, True)


async def _cloud_transcribe(request: Request, whisper: bool):
    token = _asr_token(whisper)
    if len(token) < 24:
        raise HTTPException(503, "Cloud recognition is not configured.")
    if request.headers.get("origin") not in _ASR_ORIGINS:
        raise HTTPException(403, "Unrecognized request origin.")
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "application/octet-stream":
        raise HTTPException(415, "Send a binary audio recording.")
    try:
        if int(request.headers.get("content-length", "0")) > _ASR_MAX_BYTES:
            raise HTTPException(413, "Audio upload maximum is 3 MB.")
    except ValueError:
        raise HTTPException(400, "Invalid content length.")
    if _asr_gate.locked():
        raise HTTPException(429, "Cloud speech engine is busy. Please retry in a minute.")
    async with _asr_gate:
        now = time.monotonic()
        while _asr_calls and _asr_calls[0] <= now - 3600:
            _asr_calls.popleft()
        if len(_asr_calls) >= 60 or sum(t > now - 60 for t in _asr_calls) >= 6:
            raise HTTPException(429, "Shared cloud speech limit reached. Try again later or use manual transcript.")
        _asr_calls.append(now)
        raw = bytearray()
        try:
            async with asyncio.timeout(25):
                async for chunk in request.stream():
                    if len(raw) + len(chunk) > _ASR_MAX_BYTES:
                        raise HTTPException(413, "Audio upload maximum is 3 MB.")
                    raw.extend(chunk)
        except TimeoutError:
            raise HTTPException(408, "Audio upload timed out.")
        if not raw:
            raise HTTPException(422, "An audio recording is required.")
        return await run_in_threadpool(_remote_asr, bytes(raw), token, whisper)

"""Experimental, authenticated, low-resource English speech-to-text service."""
import asyncio
import hmac
import json
import os
import subprocess
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.security import APIKeyHeader
from starlette.concurrency import run_in_threadpool
from vosk import KaldiRecognizer, Model, SetLogLevel

RATE = 16000
MAX_SECONDS = 30
MAX_BYTES = 3 * 1024 * 1024
MODEL_PATH = os.environ.get("ASR_MODEL_PATH", "/opt/models/vosk-model-small-en-us-0.15")
key = APIKeyHeader(name="X-ASR-Token", auto_error=False)


@asynccontextmanager
async def lifespan(app: FastAPI):
    token = os.environ.get("ASR_TOKEN", "")
    if len(token) < 24:
        raise RuntimeError("Set ASR_TOKEN to a random secret with at least 24 characters.")
    app.state.token = token
    SetLogLevel(-1)
    app.state.model = Model(MODEL_PATH)
    app.state.gate = asyncio.Semaphore(1)
    yield


app = FastAPI(title="Orator AI Experimental Speech Recognition", lifespan=lifespan)


def authorize(request: Request, token: str | None = Depends(key)):
    if not token or not hmac.compare_digest(token.encode("utf-8"), request.app.state.token.encode("utf-8")):
        raise HTTPException(401, "Invalid ASR token.")


@app.get("/health")
def health():
    return {"status": "ok", "service": "orator-asr-test", "max_recording_seconds": MAX_SECONDS}


def decode_and_transcribe(raw: bytes, model):
    try:
        converted = subprocess.run(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
                "-protocol_whitelist", "pipe", "-threads", "1",
                "-i", "pipe:0", "-map", "0:a:0", "-vn", "-sn", "-dn",
                "-t", str(MAX_SECONDS + 1), "-ar", str(RATE), "-ac", "1",
                "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1",
            ],
            input=raw, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=45, check=True,
        )
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Audio conversion timed out. Use a shorter recording.")
    except subprocess.CalledProcessError:
        raise HTTPException(422, "Unsupported or invalid audio recording.")
    pcm = converted.stdout
    seconds = len(pcm) / (RATE * 2)
    if seconds < 1 or seconds > MAX_SECONDS:
        raise HTTPException(422, "Please record between 1 and 30 seconds of audio.")
    rec = KaldiRecognizer(model, RATE)
    chunks = []
    for i in range(0, len(pcm), 4000):
        if rec.AcceptWaveform(pcm[i:i+4000]):
            text = json.loads(rec.Result()).get("text", "").strip()
            if text:
                chunks.append(text)
    final = json.loads(rec.FinalResult()).get("text", "").strip()
    if final:
        chunks.append(final)
    text = " ".join(chunks).strip()
    if not text:
        raise HTTPException(422, "No speech was recognized. Review the recording or use manual transcript.")
    return {"text": text, "duration_seconds": round(seconds, 3), "model": "vosk-small-en-us", "review_required": True}


@app.post("/transcribe", dependencies=[Depends(authorize)], openapi_extra={
    "requestBody": {"required": True, "content": {
        "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}
    }}
})
async def transcribe(request: Request):
    length = request.headers.get("content-length")
    if length is not None:
        try:
            if int(length) > MAX_BYTES:
                raise HTTPException(413, "Maximum audio upload size is 3 MB.")
        except ValueError:
            raise HTTPException(400, "Invalid content length.")
    gate = request.app.state.gate
    if gate.locked():
        raise HTTPException(429, "Speech engine is busy. Try again shortly.")
    async with gate:
        raw = bytearray()
        try:
            async with asyncio.timeout(25):
                async for chunk in request.stream():
                    if len(raw) + len(chunk) > MAX_BYTES:
                        raise HTTPException(413, "Maximum audio upload size is 3 MB.")
                    raw.extend(chunk)
        except TimeoutError:
            raise HTTPException(408, "Audio upload timed out.")
        if not raw:
            raise HTTPException(422, "An audio recording is required.")
        # Bytes are used in memory only; neither audio nor transcript is written to disk.
        return await run_in_threadpool(decode_and_transcribe, bytes(raw), request.app.state.model)

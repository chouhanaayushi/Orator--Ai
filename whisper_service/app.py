"""Isolated, token-protected English transcription experiment."""
import asyncio
import hmac
import os
import re
import subprocess
import tempfile
import time
import wave
from array import array
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.security import APIKeyHeader
from starlette.concurrency import run_in_threadpool

RATE = 16000
MAX_SECONDS = 20
MAX_BYTES = 3 * 1024 * 1024
MODEL = "whisper-tiny.en-q5_1"
CLI = Path(os.getenv("WHISPER_CLI", "/usr/local/bin/whisper-cli"))
MODEL_PATH = Path(os.getenv("WHISPER_MODEL", "/opt/models/ggml-tiny.en-q5_1.bin"))
RAM_DIR = Path(os.getenv("ASR_RAM_DIR", "/dev/shm"))
key = APIKeyHeader(name="X-ASR-Token", auto_error=False)

@asynccontextmanager
async def lifespan(app):
    token = os.getenv("ASR_TOKEN", "")
    if len(token) < 24:
        raise RuntimeError("Configure a random ASR_TOKEN of at least 24 characters.")
    if not CLI.is_file() or not MODEL_PATH.is_file() or not RAM_DIR.is_dir():
        raise RuntimeError("Whisper binary, model or temporary RAM directory unavailable.")
    app.state.token = token
    app.state.gate = asyncio.Lock()
    yield

app = FastAPI(title="Orator AI - Whisper test only", lifespan=lifespan)

def authorize(request: Request, token: str | None = Depends(key)):
    if not token or not hmac.compare_digest(token.encode(), request.app.state.token.encode()):
        raise HTTPException(401, "Invalid ASR token.")

@app.get("/health")
def health():
    return {"status": "ok", "service": "orator-whisper-test", "model": MODEL,
            "max_recording_seconds": MAX_SECONDS, "experimental": True}

def decode(raw: bytes):
    try:
        result = subprocess.run([
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
            "-protocol_whitelist", "pipe", "-threads", "1", "-i", "pipe:0",
            "-map", "0:a:0", "-vn", "-sn", "-dn", "-t", str(MAX_SECONDS + 1),
            "-ar", str(RATE), "-ac", "1", "-c:a", "pcm_s16le", "-f", "s16le", "pipe:1"
        ], input=raw, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=30, check=True)
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Audio decoding timed out.")
    except subprocess.CalledProcessError:
        raise HTTPException(422, "Unsupported or invalid audio.")
    pcm = result.stdout
    duration = len(pcm) / (RATE * 2)
    if not 1 <= duration <= MAX_SECONDS:
        raise HTTPException(422, "Record 1 to 20 seconds of speech.")
    samples = array("h", pcm)
    rms = (sum(sample * sample for sample in samples) / len(samples)) ** .5
    if rms < 20:
        raise HTTPException(422, "Recording has no usable sound.")
    return pcm, duration

def decode_and_transcribe(raw: bytes):
    pcm, seconds = decode(raw)
    start = time.monotonic()
    # Keep temporary audio and transcript in private, automatically removed RAM storage.
    with tempfile.TemporaryDirectory(dir=RAM_DIR, prefix="orator-") as directory:
        wav = Path(directory) / "input.wav"
        output = Path(directory) / "result"
        with wave.open(str(wav), "wb") as stream:
            stream.setnchannels(1)
            stream.setsampwidth(2)
            stream.setframerate(RATE)
            stream.writeframes(pcm)
        try:
            subprocess.run([
                str(CLI), "-m", str(MODEL_PATH), "-f", str(wav),
                "-t", "1", "-l", "en", "-ng", "-nt", "-np", "-nf",
                "-bo", "1", "-bs", "1", "-otxt", "-of", str(output)
            ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                timeout=160, check=True)
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "Whisper exceeded its processing time. Try a shorter clip.")
        except (subprocess.CalledProcessError, OSError):
            raise HTTPException(503, "Whisper could not complete. Check worker resources.")
        path = output.with_suffix(".txt")
        if not path.is_file() or path.stat().st_size > 16000:
            raise HTTPException(502, "Whisper produced an invalid result.")
        text = path.read_text(encoding="utf-8").strip()
    text = " ".join(text.split())
    if not text or len(text) > 4000 or not re.search(r"[A-Za-z]", text):
        raise HTTPException(422, "No words recognized. Review your audio.")
    return {"text": text, "duration_seconds": round(seconds, 3), "model": MODEL,
            "processing_seconds": round(time.monotonic() - start, 2),
            "review_required": True}

@app.post("/transcribe", dependencies=[Depends(authorize)], openapi_extra={
    "requestBody": {"required": True, "content": {
        "application/octet-stream": {"schema": {"type": "string", "format": "binary"}}
    }}
})
async def transcribe(request: Request):
    if request.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "application/octet-stream":
        raise HTTPException(415, "Send a binary audio file.")
    try:
        length = int(request.headers.get("content-length", "0"))
        if length < 0:
            raise ValueError()
        if length > MAX_BYTES:
            raise HTTPException(413, "Audio upload maximum is 3 MB.")
    except ValueError:
        raise HTTPException(400, "Invalid content length.")
    gate = request.app.state.gate
    if gate.locked():
        raise HTTPException(429, "Speech worker is busy.")
    async with gate:
        raw = bytearray()
        try:
            async with asyncio.timeout(25):
                async for chunk in request.stream():
                    if len(raw) + len(chunk) > MAX_BYTES:
                        raise HTTPException(413, "Audio upload maximum is 3 MB.")
                    raw.extend(chunk)
        except TimeoutError:
            raise HTTPException(408, "Audio upload timed out.")
        if not raw:
            raise HTTPException(422, "Audio is required.")
        return await run_in_threadpool(decode_and_transcribe, bytes(raw))

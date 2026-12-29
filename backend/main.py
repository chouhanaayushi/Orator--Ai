from fastapi import FastAPI
from pydantic import BaseModel, Field
from speech_analysis import analyze_speech
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Orator AI")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20000)
    duration: float = Field(gt=0)


@app.get("/")
def home():
    return {
        "message": "Welcome to Orator AI",
        "status": "running"
    }


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "service": "orator-ai"
    }


@app.post("/api/v1/analyze")
def analyze(request: SpeechRequest):
    return analyze_speech(
        request.text,
        request.duration
    )
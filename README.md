# Orator AI

### AI-Powered Public Speaking and Communication Coach

Orator AI helps students and aspiring speakers improve
their communication skills through speech practice,
transcription, grammar feedback and progress tracking.

## Features

- Voice and text practice
- Impromptu speaking and mock interviews
- Virtual audience Q&A
- On-device Whisper speech recognition
- Speaking pace and filler-word analysis
- Grammar correction and suggestions
- Speech structure and delivery review
- Personalized practice exercises
- Daily goals and practice analytics
- Browser-based session history
- PDF reports and CSV exports

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| Speech Recognition | Whisper, Transformers.js |
| Grammar Analysis | LanguageTool, spaCy |
| Storage | Browser LocalStorage |
| Audio Analysis | Web Audio API |

## Architecture

Browser Microphone
-> Whisper Speech Recognition
-> Transcript Review
-> FastAPI Analysis
-> Feedback and Practice Reports
-> Progress Dashboard

## Local Setup

Prerequisites: Python 3.11, Node.js, npm and a compatible Java runtime for LanguageTool.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m spacy download en_core_web_sm
.\.venv\Scripts\python.exe -m uvicorn main:app --port 8001
```

### Frontend

Open another terminal from the project root.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173

API documentation: http://127.0.0.1:8001/docs

## Privacy and Limitations

Audio transcription runs on the user's device.
Speech text is sent to the configured analysis backend.
Initial model downloads require internet access.

Speech recognition and grammar suggestions can be imperfect.
Speaking pace is an estimate, not a proficiency score.
Session history is stored in the current browser.
Original audio is not automatically archived.

## Future Roadmap

- Pronunciation assessment
- Multilingual practice
- Cloud synchronization
- Public deployment

## Project Objective

Make structured public speaking practice accessible
through measurable feedback and personalized exercises.

FROM node:22-bookworm-slim AS frontend
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim-bookworm
ENV PYTHONUNBUFFERED=1
ENV ORATOR_LIGHT_GRAMMAR=1
ENV LTP_PATH=/opt/languagetool
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jre-headless && rm -rf /var/lib/apt/lists/*
WORKDIR /app/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN python -m spacy download en_core_web_sm
RUN useradd --create-home --uid 10001 orator && mkdir -p /opt/languagetool && chown orator:orator /opt/languagetool
USER orator
RUN python -c "import language_tool_python; t=language_tool_python.LanguageTool('en-US'); t.close()"
ENV JAVA_TOOL_OPTIONS="-Xmx256m -XX:ActiveProcessorCount=2"
COPY backend/main.py backend/grammar_analysis.py backend/speech_analysis.py backend/serve.py ./
COPY --from=frontend /build/dist /app/frontend/dist
EXPOSE 10000
CMD ["uvicorn","serve:app","--host","0.0.0.0","--port","10000"]

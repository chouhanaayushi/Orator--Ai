import { API_BASE } from "./aiCoach";

export async function cloudRecognitionAvailable(): Promise<{vosk: boolean; whisper: boolean}> {
  try {
    const response = await fetch(API_BASE + "/asr-status", {signal: AbortSignal.timeout(10000)});
    if (!response.ok) return {vosk: false, whisper: false};
    const data = await response.json() as {enabled?: unknown; whisper_enabled?: unknown};
    return {vosk: data.enabled === true, whisper: data.whisper_enabled === true};
  } catch { return {vosk: false, whisper: false}; }
}

export async function transcribeCloud(audio: Blob, model: "server" | "server-whisper"): Promise<{text: string; seconds: number}> {
  if (!audio.size || audio.size > 3 * 1024 * 1024) throw new Error("Cloud recognition accepts recordings up to 3 MB.");
  const whisper = model === "server-whisper";
  let response: Response;
  try {
    response = await fetch(API_BASE + (whisper ? "/transcribe-whisper" : "/transcribe"), {
      method: "POST",
      headers: {"Content-Type": "application/octet-stream"},
      body: audio,
      signal: AbortSignal.timeout(whisper ? 270000 : 155000),
    });
  } catch {
    throw new Error("Cloud recognition timed out or could not connect. Try again or enter the transcript manually.");
  }
  const data = await response.json().catch(() => null) as {detail?: unknown; text?: unknown; duration_seconds?: unknown; model?: unknown} | null;
  if (!response.ok) throw new Error(typeof data?.detail === "string" ? data.detail : "Cloud recognition is unavailable.");
  if (!data || typeof data.text !== "string" || !data.text.trim() || typeof data.duration_seconds !== "number" ||
      !Number.isFinite(data.duration_seconds) || data.duration_seconds < 1 || data.duration_seconds > (whisper ? 20 : 30) ||
      data.model !== (whisper ? "whisper-tiny.en-q5_1" : "vosk-small-en-us")) throw new Error("Invalid cloud recognition response.");
  return {text: data.text.trim(), seconds: data.duration_seconds};
}

export function confirmCloudUpload() {
  return window.confirm("Cloud English recognition sends this recording to Orator AI's hosted speech server for transcription. Audio is processed in memory, not saved by the application. Avoid sensitive information and record only your own speech. Continue? Cancel uses no cloud upload.");
}

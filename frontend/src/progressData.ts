export type PracticeSession = {
  id: string;
  date: string; // Keep the display field used by previous versions.
  topic: string;
  mode: "text" | "voice";
  words: number;
  wpm: number | null;
  fillers: number;
  createdAt?: string;
  durationSeconds?: number | null;
  transcriptReviewed?: boolean;
};

export function isReviewedVoice(session: PracticeSession): boolean {
  return session.mode === "voice" && session.transcriptReviewed === true &&
    typeof session.durationSeconds === "number" && Number.isFinite(session.durationSeconds) &&
    session.durationSeconds > 0 && session.words > 0;
}

export function isPaceSample(session: PracticeSession): boolean {
  return isReviewedVoice(session) && (session.durationSeconds ?? 0) >= 15 &&
    session.words >= 20 && typeof session.wpm === "number" &&
    Number.isFinite(session.wpm) && session.wpm > 0 && session.wpm <= 300;
}

export function fillerRate(session: PracticeSession): number {
  return Math.round(1000 * session.fillers / session.words) / 10;
}

export function summarizeProgress(history: PracticeSession[], now = new Date()) {
  const voice = history.filter(isReviewedVoice);
  const samples = voice.filter(isPaceSample);
  const recent = samples.slice(0, 8).reverse();
  const today = voice.filter(item => {
    if (!item.createdAt) return false;
    const date = new Date(item.createdAt);
    return Number.isFinite(date.getTime()) && date.toDateString() === now.toDateString();
  }).length;
  return {
    sessions: history.length,
    voiceSessions: voice.length,
    textSessions: history.filter(item => item.mode === "text").length,
    legacyVoiceSessions: history.filter(item => item.mode === "voice" && !isReviewedVoice(item)).length,
    recordedSeconds: voice.reduce((sum, item) => sum + item.durationSeconds!, 0),
    today,
    recent,
    latest: samples[0] ?? null,
    previous: samples[1] ?? null,
  };
}

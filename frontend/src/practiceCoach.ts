import type { GrammarResult } from "./aiCoach";

export type PracticeMetrics = {
  source: "text" | "voice";
  duration_seconds: number | null;
  total_words: number;
  total_fillers: number;
  filler_words: Record<string, number>;
  words_per_minute: number | null;
};

export type CoachingTip = {
  title: string;
  observation: string;
  action: string;
};
export type PracticePlan = {
  tips: CoachingTip[];
  exercise: string;
  example?: string;
};

// Heuristic practice guidance, not a proficiency or confidence score.
export function buildPracticePlan(
  metrics: PracticeMetrics,
  grammar: GrammarResult | null,
): PracticePlan {
  const voice = metrics.source === "voice";
  const adequateSample = voice && metrics.total_words >= 20 &&
    (metrics.duration_seconds ?? 0) >= 15 &&
    metrics.words_per_minute !== null && Number.isFinite(metrics.words_per_minute);
  const tips: CoachingTip[] = [];

  if (!voice) {
    tips.push({
      title: "Delivery practice",
      observation: "Speaking pace cannot be measured from typed text.",
      action: "Read your draft aloud in Voice Practice to explore your delivery.",
    });
  } else if (!adequateSample) {
    tips.push({
      title: "Speaking pace",
      observation: "This recording is too short for dependable pace feedback.",
      action: "Record a longer answer with at least 15 seconds and 20 words.",
    });
  } else {
    const pace = metrics.words_per_minute!;
    const action = pace < 100
      ? "Try reading the same answer again with smoother transitions, while keeping useful pauses."
      : pace > 160
        ? "Try pausing briefly after complete ideas instead of rushing to the next sentence."
        : "Repeat the answer with clear transitions and deliberate pauses.";
    tips.push({
      title: "Speaking pace",
      observation: "Estimated " + pace.toFixed(1) + " words per minute, including pauses. A comfortable pace varies by topic and audience.",
      action,
    });
  }

  const detected = Object.entries(metrics.filler_words)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([word, count]) => word + " × " + count)
    .join(", ");
  if (metrics.total_fillers > 0) {
    tips.push({
      title: voice ? "Filler-word practice" : "Draft review",
      observation: metrics.total_fillers + " filler-word matches in the " +
        (voice ? "transcript" : "draft") + (detected ? ": " + detected + "." : "."),
      action: voice
        ? "Listen to the recording and replace unnecessary filler sounds with a brief pause."
        : "Check whether these words are intentional; remove unnecessary fillers from the draft.",
    });
  } else {
    tips.push({
      title: voice ? "Filler-word practice" : "Draft review",
      observation: "No tracked filler words were detected in this " + (voice ? "transcript." : "draft."),
      action: voice
        ? "Listen once for pauses and filler sounds that speech recognition may have missed."
        : "Read the draft aloud and check whether it flows naturally.",
    });
  }

  const issue = grammar?.issues.find(item =>
    item.text.trim().length > 0 &&
    item.suggestions.some(s => s.trim().length > 0 && s !== item.text));
  const example = issue
    ? issue.text + " → " + issue.suggestions.find(s => s.trim().length > 0 && s !== issue.text)
    : undefined;

  if (!grammar) {
    tips.push({
      title: "Grammar practice",
      observation: "Grammar has not been checked for this answer.",
      action: "Select Check grammar to include suggestions in your coaching plan.",
    });
  } else if (grammar.issues.length > 0) {
    tips.push({
      title: "Grammar practice",
      observation: grammar.issues.length + " suggestions from the available grammar checks. Suggestions can overlap.",
      action: "Review the first relevant suggestion, then say or write a new sentence using the same rule.",
    });
  } else {
    tips.push({
      title: "Grammar practice",
      observation: "The available checks did not detect an issue; this does not guarantee perfect grammar.",
      action: "Review meaning and try joining two ideas with a clear transition.",
    });
  }

  const exercise = voice
    ? !adequateSample
      ? "Record a 30–45 second answer about your day. Include an opening, two details and a closing sentence. " +
        (example ? "Try the grammar pattern above in your answer." : "Review the transcript before analyzing again.")
      : example
        ? "Make three new sentences using the suggested grammar pattern. Then record a 30–45 second answer and review the transcript."
        : metrics.total_fillers > 0
          ? "Repeat your answer once, replacing unnecessary fillers with brief pauses. Compare the recordings."
          : "Explain the same idea in a 30–45 second answer with an opening, two supporting details and a closing."
    : example
      ? "Write three new sentences using the suggested grammar pattern. Read them aloud."
      : "Write four or five sentences on your practice topic: an opening, supporting details and a closing. Read them aloud and check grammar.";

  return { tips, exercise, example };
}

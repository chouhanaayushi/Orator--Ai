// Detect suspicious ASR output. These are conservative review triggers, not
// judgments about a speaker or proof that a transcript is accurate.
export function transcriptWords(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? [];
}

export function transcriptWarnings(text: string, seconds: number | null): string[] {
  const words = transcriptWords(text);
  const warnings: string[] = [];
  if (/[\[(]\s*(?:music|applause|noise|laughter|inaudible|silence)\s*[\])]/i.test(text)) {
    warnings.push("The recognizer added a non-speech label. Listen to the audio and remove labels that are not spoken words.");
  }
  if (!words.length) return ["No words were recognized. Listen to the recording and retry or correct the transcript."];
  // Catch contiguous phrase loops, including punctuation variations. Do not
  // automatically remove text: repetition can be intentional.
  let loop = false;
  for (let size = 1; size <= 12 && !loop; size++) {
    for (let i = 0; i + size * 4 <= words.length; i++) {
      let repeats = 1;
      while (i + size * (repeats + 1) <= words.length &&
          words.slice(i, i + size).every((word, j) => word === words[i + size * repeats + j])) {
        repeats++;
      }
      if (repeats >= 4 && size * repeats >= 16) { loop = true; break; }
    }
  }
  if (loop) warnings.push("A phrase appears to repeat many times. This may be a speech-recognition loop.");
  if (seconds !== null && Number.isFinite(seconds) && seconds >= 15 && words.length * 60 / seconds > 300) {
    warnings.push("The recognized word count is unusually high for this recording length. Review it before relying on the report.");
  }
  return warnings;
}

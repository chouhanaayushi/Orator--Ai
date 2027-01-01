import { summarizePitch } from "./pitchAnalysis";
import type { PitchSummary } from "./pitchAnalysis";

export type QuietInterval = { start: number; end: number };
export type DeliveryAnalysis = {
  duration: number;
  bars: number[];
  intervals: QuietInterval[];
  quietSeconds: number;
  levelRangeDb: number | null;
  contrastDb: number;
  usable: boolean;
  pitch?: PitchSummary | null;
};

function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * p)];
}
const db = (value: number) => 20 * Math.log10(Math.max(value, 1e-8));

// Analyse the captured PCM before the separate gain adjustment used by ASR.
// RMS frames are energy observations, not speech/silence or speaker identity labels.
export function analyzeDelivery(pcm: Float32Array, sampleRate: number): DeliveryAnalysis {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0 || !pcm.length) {
    return { duration: 0, bars: [], intervals: [], quietSeconds: 0, levelRangeDb: null, contrastDb: 0, usable: false };
  }
  const duration = pcm.length / sampleRate;
  const frameSize = Math.max(1, Math.round(sampleRate * 0.05));
  const levels: number[] = [];
  for (let start = 0; start < pcm.length; start += frameSize) {
    const end = Math.min(pcm.length, start + frameSize);
    let sum = 0;
    for (let i = start; i < end; i++) {
      const v = Number.isFinite(pcm[i]) ? pcm[i] : 0;
      sum += v * v;
    }
    levels.push(Math.sqrt(sum / (end - start)));
  }
  const ref = percentile(levels, 0.85);
  const floor = percentile(levels, 0.1);
  const contrastDb = db(ref) - db(floor);
  const threshold = ref * 0.126; // approximately 18 dB below upper RMS reference
  const usable = duration >= 5 && ref >= 0.001 && contrastDb >= 18;
  const intervals: QuietInterval[] = [];
  const first = levels.findIndex(v => v > threshold);
  let last = levels.length - 1;
  while (last >= 0 && levels[last] <= threshold) last--;
  const secondsPerFrame = frameSize / sampleRate;
  if (usable && first >= 0) {
    let j = first + 1;
    while (j < last) {
      if (levels[j] > threshold) { j++; continue; }
      const start = j;
      while (j < last && levels[j] <= threshold) j++;
      if ((j - start) * secondsPerFrame >= 0.45) {
        intervals.push({ start: start * secondsPerFrame, end: Math.min(duration, j * secondsPerFrame) });
      }
    }
  }
  const active = levels.filter(v => v > threshold && v >= 0.0001);
  const levelRangeDb = duration >= 5 && ref >= 0.001 && active.length >= 10
    ? Math.max(0, db(percentile(active, 0.9)) - db(percentile(active, 0.1))) : null;
  const count = Math.min(72, levels.length);
  const bars = Array.from({ length: count }, (_, i) => {
    const slice = levels.slice(Math.floor(i * levels.length / count), Math.floor((i + 1) * levels.length / count));
    const rms = Math.sqrt(slice.reduce((sum, x) => sum + x * x, 0) / Math.max(1, slice.length));
    return ref > 0 ? Math.min(1, rms / ref) : 0;
  });
  return { duration, bars, intervals, quietSeconds: intervals.reduce((s, x) => s + x.end - x.start, 0), levelRangeDb, contrastDb, usable, pitch: summarizePitch(pcm, sampleRate) };
}

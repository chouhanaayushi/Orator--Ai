import { estimatePitch } from "./pitchAnalysis";

export type AudioQuality = {
  rms: number;
  peak: number;
  clippingFraction: number;
};

export function measureAudio(samples: Float32Array): AudioQuality {
  let sum = 0, peak = 0, clipping = 0, count = 0;
  for (const value of samples) {
    if (!Number.isFinite(value)) continue;
    const magnitude = Math.abs(value);
    sum += value * value;
    peak = Math.max(peak, magnitude);
    if (magnitude >= 0.985) clipping++;
    count++;
  }
  return { rms: count ? Math.sqrt(sum / count) : 0, peak, clippingFraction: count ? clipping / count : 0 };
}

export function qualityNotes(quality: AudioQuality): string[] {
  const notes: string[] = [];
  if (quality.rms < 0.006) notes.push("The recorded signal is quiet. Use a closer or different microphone.");
  if (quality.clippingFraction >= 0.005) notes.push("Parts of the recording may be clipping. Reduce microphone boost or move slightly farther from it.");
  return notes;
}

// Bounded gain for recognition only, with the original recording preserved.
export function prepareRecognitionAudio(samples: Float32Array, quality: AudioQuality): Float32Array {
  const gain = Math.max(1, Math.min(4, 0.04 / Math.max(quality.rms, 1e-8), 0.9 / Math.max(quality.peak, 1e-8)));
  if (gain === 1) return samples;
  return samples.map(value => Math.max(-1, Math.min(1, value * gain)));
}

export function microphoneConstraints(deviceId: string, noiseReduction: boolean): MediaTrackConstraints {
  return {
    ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    channelCount: { ideal: 1 },
    echoCancellation: { ideal: noiseReduction },
    noiseSuppression: { ideal: noiseReduction },
    autoGainControl: { ideal: noiseReduction },
  };
}

// Monitor the captured stream only; do not route it to the speakers.
export function monitorInput(stream: MediaStream, onLevel: (level: number) => void, onPitch?: (pitch: number | null) => void): () => void {
  const context = new AudioContext();
  let interval: number | undefined;
  try {
    const input = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    let ticks = 0;
    input.connect(analyser);
    const frame = new Float32Array(analyser.fftSize);
    void context.resume().catch(() => {});
    interval = window.setInterval(() => {
      analyser.getFloatTimeDomainData(frame);
      onLevel(Math.min(1, measureAudio(frame).peak));
      if (++ticks % 3 === 0) onPitch?.(estimatePitch(frame, context.sampleRate));
    }, 120);
    return () => {
      if (interval !== undefined) window.clearInterval(interval);
      input.disconnect();
      analyser.disconnect();
      void context.close().catch(() => {});
    };
  } catch (error) {
    if (interval !== undefined) window.clearInterval(interval);
    void context.close().catch(() => {});
    throw error;
  }
}

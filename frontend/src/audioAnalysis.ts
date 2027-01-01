import { measureAudio, prepareRecognitionAudio } from "./voiceInput";
import type { AudioQuality } from "./voiceInput";
import { analyzeDelivery } from "./deliveryAnalysis";
import type { DeliveryAnalysis } from "./deliveryAnalysis";

export type SpeechModel = "base" | "tiny";
export const MODEL_LABELS: Record<SpeechModel, string> = {
  base: "Whisper Base — better recognition",
  tiny: "Whisper Tiny — faster on older devices",
};


let worker: Worker | null = null;
function recognize(pcm: Float32Array, model: SpeechModel): Promise<string> {
  return new Promise((resolve, reject) => {
    const w = worker ?? new Worker(new URL("./speechWorker.ts", import.meta.url), {type:"module"});
    worker = w;
    const fail = (message: string) => {
      window.clearTimeout(timeout);
      w.terminate();
      worker = null;
      reject(Error(message));
    };
    const timeout = window.setTimeout(() => fail("Whisper timed out. Use the manual transcript option."), 120000);
    w.onmessage = ({data}) => {
      if (data.error) fail(data.error);
      else { window.clearTimeout(timeout); resolve(data.text); }
    };
    w.onerror = () => fail("Recognition failed. Try Whisper Tiny.");
    w.onmessageerror = () => fail("Invalid recognition response.");
    const samples = pcm.slice();
    try {
      w.postMessage({pcm:samples, model}, [samples.buffer]);
    } catch (e) { fail(String(e)); }
  });
}
export type RecordedSpeech = { text: string; seconds: number; quality: AudioQuality; model: SpeechModel; delivery: DeliveryAnalysis };

export async function inspectRecording(blob: Blob) {
  const context = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(await blob.arrayBuffer());
  } finally {
    await context.close();
  }
  if (decoded.duration < 1) throw new Error("Recording is too short. Try again.");

  // Select the strongest channel rather than allowing stereo downmix cancellation.
  let channel = decoded.getChannelData(0);
  let best = measureAudio(channel).rms;
  for (let i = 1; i < decoded.numberOfChannels; i++) {
    const candidate = decoded.getChannelData(i);
    const level = measureAudio(candidate).rms;
    if (level > best) { channel = candidate; best = level; }
  }
  const targetRate = 16000;
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * targetRate), targetRate);
  const mono = offline.createBuffer(1, decoded.length, decoded.sampleRate);
  mono.getChannelData(0).set(channel);
  const source = offline.createBufferSource();
  source.buffer = mono;
  source.connect(offline.destination);
  source.start();
  const pcm = (await offline.startRendering()).getChannelData(0);
  const quality = measureAudio(pcm);
  const delivery = analyzeDelivery(pcm, targetRate);
  if (quality.rms < 0.0001 || quality.peak < 0.0005) {
    throw new Error("No usable audio detected. Check microphone selection and levels.");
  }

  return { pcm, seconds: decoded.duration, quality, delivery };
}
export async function transcribePrepared(audio: Awaited<ReturnType<typeof inspectRecording>>, model: SpeechModel) {
  return recognize(prepareRecognitionAudio(audio.pcm, audio.quality), model);
}
export async function transcribeRecording(blob: Blob, selected: SpeechModel = "base"): Promise<RecordedSpeech> {
  const audio = await inspectRecording(blob);
  const text = await transcribePrepared(audio, selected);
  return { text, seconds: audio.seconds, quality: audio.quality, model: selected, delivery: audio.delivery };
}

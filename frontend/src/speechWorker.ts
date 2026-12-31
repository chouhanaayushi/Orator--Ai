import { env, pipeline } from "@huggingface/transformers";
type SpeechModel = "base" | "tiny";
env.allowLocalModels = false;
const createTranscriber = (model: SpeechModel) => pipeline(
  "automatic-speech-recognition",
  model === "base" ? "Xenova/whisper-base.en" : "Xenova/whisper-tiny.en",
  { device: "wasm", dtype: "q8" }
);
let loaded: { model: SpeechModel; promise: ReturnType<typeof createTranscriber> } | null = null;

async function getTranscriber(model: SpeechModel) {
  if (loaded && loaded.model !== model) {
    const previous = loaded;
    loaded = null;
    try { await (await previous.promise).dispose(); } catch { /* release best effort */ }
  }
  if (!loaded) loaded = { model, promise: createTranscriber(model) };
  return await loaded.promise;
}


const wasm = env.backends.onnx?.wasm;
if (wasm) { wasm.numThreads = 1; wasm.proxy = false; }
const scope = self as unknown as {
  onmessage: (e: MessageEvent<{pcm: Float32Array; model: SpeechModel}>) => void;
  postMessage: (data: {text?: string; error?: string}) => void;
};
scope.onmessage = async ({data}) => {
  try {
    const model = await getTranscriber(data.model);
    let result: unknown = await model(data.pcm, {chunk_length_s:15, stride_length_s:2});
    while (Array.isArray(result)) result = result[0];
    if (!result || typeof result !== "object" || !("text" in result) || typeof result.text !== "string" || !result.text.trim()) throw Error("No speech detected.");
    scope.postMessage({text: result.text.trim()});
  } catch (e) {
    scope.postMessage({error: e instanceof Error ? e.message : String(e)});
  }
};

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: {results: ArrayLike<{isFinal: boolean; 0: {transcript: string}}>}) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
function constructorForBrowser() {
  const w = window as unknown as {SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition};
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
export function browserAvailable() { return !!constructorForBrowser(); }
export function beginBrowserRecognition() {
  const C = constructorForBrowser();
  if (!C) return null;
  let engine: Recognition;
  try { engine = new C(); } catch { return null; }
  engine.lang = "en-IN";
  engine.continuous = true;
  engine.interimResults = false;
  let transcript = "", done = false;
  let settle: (value: string) => void = () => {};
  const result = new Promise<string>(resolve => { settle = resolve; });
  const finish = () => { if (!done) { done = true; settle(transcript.trim()); } };
  engine.onresult = e => {
    transcript = Array.from(e.results).filter(r => r.isFinal).map(r => r[0].transcript).join(" ");
  };
  engine.onend = finish;
  engine.onerror = finish;
  const cancel = () => { try { engine.abort(); } catch { /* not running */ } finish(); };
  try { engine.start(); } catch { finish(); }
  return {
    cancel,
    finish() {
      if (!done) {
        try { engine.stop(); } catch { finish(); }
        window.setTimeout(() => { if (!done) cancel(); }, 3000);
      }
      return result;
    },
  };
}

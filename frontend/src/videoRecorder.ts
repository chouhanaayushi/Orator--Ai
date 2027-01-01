/** Record video locally from the same camera/microphone stream as voice practice. */
export type LocalVideoCapture = { finish: () => Promise<Blob | null>; cancel: () => void };

const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

export function startLocalVideo(stream: MediaStream): LocalVideoCapture {
  const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 900000, audioBitsPerSecond: 64000 });
  const parts: Blob[] = [];
  let size = 0;
  let discard = false;
  let settled = false;
  let stopping = false;
  let timeout: number | undefined;
  let resolve!: (value: Blob | null) => void;
  const result = new Promise<Blob | null>(done => { resolve = done; });
  const settle = (value: Blob | null) => {
    if (settled) return;
    settled = true;
    if (timeout !== undefined) window.clearTimeout(timeout);
    parts.length = 0;
    resolve(value);
  };
  const finish = () => {
    if (settled || stopping) return result;
    stopping = true;
    timeout = window.setTimeout(() => { discard = true; settle(null); }, 4000);
    try { if (recorder.state !== "inactive") recorder.stop(); }
    catch { discard = true; settle(null); }
    return result;
  };
  recorder.ondataavailable = event => {
    if (discard || settled || !event.data.size) return;
    size += event.data.size;
    if (size > MAX_VIDEO_BYTES) { discard = true; parts.length = 0; void finish(); return; }
    parts.push(event.data);
  };
  recorder.onerror = () => { discard = true; void finish(); };
  recorder.onstop = () => {
    const type = recorder.mimeType || parts[0]?.type || "video/webm";
    settle(!discard && size > 0 ? new Blob(parts, {type}) : null);
  };
  recorder.start(500);
  return {finish, cancel: () => { discard = true; parts.length = 0; void finish(); }};
}

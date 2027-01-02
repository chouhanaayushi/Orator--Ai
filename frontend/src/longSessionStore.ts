export const LONG_RATE = 16000;

export type LongSection = {
  index: number;
  samples: number;
  text: string;
  state: "pending" | "draft" | "reviewed" | "error";
  error?: string;
};
export const DB_NAME = "orator-long-session-v1";

export function openLongSession(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("sections", {keyPath: "index"});
      request.result.createObjectStore("audio");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Recording storage unavailable."));
    request.onblocked = () => reject(new Error("Close other Orator AI tabs and retry."));
  });
}

function read<T>(db: IDBDatabase, store: string, make: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store);
    const req = make(tx.objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Recording could not be loaded."));
  });
}
function write(db: IDBDatabase, stores: string[], run: (tx: IDBTransaction) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Recording storage write failed or space ran out."));
    try { run(tx); } catch (err) { tx.abort(); reject(err); }
  });
}

export function listLongSections(db: IDBDatabase): Promise<LongSection[]> {
  return read(db, "sections", store => store.getAll());
}
export async function readLongAudio(db: IDBDatabase, index: number): Promise<Blob> {
  const result = await read(db, "audio", store => store.get(index));
  if (!(result instanceof Blob)) throw new Error("Saved audio is unavailable.");
  return result;
}
export function saveLongSection(db: IDBDatabase, section: LongSection, wav: Blob) {
  // The audio and corresponding metadata are committed atomically.
  return write(db, ["sections", "audio"], tx => {
    tx.objectStore("sections").add(section);
    tx.objectStore("audio").add(wav, section.index);
  });
}
export function saveLongReview(db: IDBDatabase, section: LongSection) {
  return write(db, ["sections"], tx => { tx.objectStore("sections").put(section); });
}
export function clearLongSession(db: IDBDatabase) {
  return write(db, ["sections", "audio"], tx => {
    tx.objectStore("sections").clear();
    tx.objectStore("audio").clear();
  });
}

export function wavHeader(sampleCount: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44);
  const view = new DataView(buffer);
  const id = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  id(0,"RIFF"); view.setUint32(4,36 + sampleCount * 2,true);
  id(8,"WAVE"); id(12,"fmt "); view.setUint32(16,16,true);
  view.setUint16(20,1,true); view.setUint16(22,1,true);
  view.setUint32(24,LONG_RATE,true); view.setUint32(28,LONG_RATE * 2,true);
  view.setUint16(32,2,true); view.setUint16(34,16,true);
  id(36,"data"); view.setUint32(40,sampleCount * 2,true);
  return buffer;
}
export function sectionWav(pcm: Int16Array): Blob {
  const bytes = new ArrayBuffer(pcm.length * 2);
  const view = new DataView(bytes);
  for (let i = 0; i < pcm.length; i++) view.setInt16(i * 2, pcm[i], true);
  return new Blob([wavHeader(pcm.length),bytes],{type:"audio/wav"});
}
export async function wavSamples(wav: Blob): Promise<Float32Array> {
  const view = new DataView(await wav.arrayBuffer());
  if (view.byteLength < 44 || (view.byteLength - 44) % 2 !== 0)
    throw new Error("Invalid saved WAV.");
  const pcm = new Float32Array((view.byteLength - 44) / 2);
  for (let i = 0; i < pcm.length; i++) pcm[i] = view.getInt16(44 + i * 2, true) / 32768;
  return pcm;
}
export function longMetrics(sections: LongSection[]) {
  const total = sections.reduce((sum,s) => sum+s.samples,0);
  const reviewed = sections.filter(s => s.state === "reviewed");
  const drafts = sections.filter(s => s.state === "draft" || s.state === "reviewed");
  const words = (set: LongSection[]) => set.flatMap(s => s.text.toLowerCase().match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) ?? []);
  const complete = sections.length > 0 && reviewed.length === sections.length;
  const recognized = words(drafts);
  const confirmed = words(reviewed);
  return {
    seconds: total / LONG_RATE, reviewed: reviewed.length, transcribed: drafts.length,
    words: recognized.length, confirmedWords: confirmed.length, complete,
    wpm: complete && total > 0 ? confirmed.length * 60 * LONG_RATE / total : null,
    fillers: complete ? confirmed.filter(w => ["um","uh","erm","hmm"].includes(w)).length : null
  };
}

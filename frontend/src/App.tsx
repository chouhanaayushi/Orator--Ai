import "./oratorLayout.css";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { API_BASE, checkGrammar } from "./aiCoach";
import type { GrammarResult } from "./aiCoach";
import { MODEL_LABELS as WHISPER_LABELS, inspectRecording, transcribePrepared } from "./audioAnalysis";
import { browserAvailable, beginBrowserRecognition } from "./browserRecognition";
import { cloudRecognitionAvailable, transcribeCloud, confirmCloudUpload } from "./cloudRecognition";
import type { SpeechModel } from "./audioAnalysis";
import { microphoneConstraints, monitorInput, qualityNotes } from "./voiceInput";
import type { AudioQuality } from "./voiceInput";
import { buildPracticePlan } from "./practiceCoach";
import { FocusedCoach } from "./FocusedCoach";
import type { Take } from "./focusMetrics";
import { compareReference } from "./academyReview";
import { TrainingHub } from "./TrainingHub";
import { ArenaReview, DayReview } from "./TrainingReview";
import { ARENAS, topicFor } from "./trainingData";
import type { Arena, ArenaKind, Day } from "./trainingData";
import { transcriptWarnings } from "./transcriptReview";
import ProgressDashboard from "./ProgressDashboard";
import type { PracticeSession } from "./progressData";
import PracticeStudio from "./PracticeStudio";
import LongSession from "./LongSession";
import VirtualStage from "./VirtualStage";
import InstallApp from "./InstallApp";
import ReadAloudReview from "./ReadAloudReview";
import { DeliveryPanel, StructurePanel } from "./SpeechReview";
import type { DeliveryAnalysis } from "./deliveryAnalysis";
import { startLocalVideo } from "./videoRecorder";
import type { LocalVideoCapture } from "./videoRecorder";
import { VideoReview } from "./VideoReview";
import type { VideoMark } from "./VideoReview";
import { Academy } from "./Academy";
import { AcademySession } from "./AcademySession";
import type { Lesson } from "./academyData";
import { VisualReview } from "./VisualReview";
import type { VisualReport } from "./poseMetrics";

type Mode = "text" | "voice";
type RecognitionMode = SpeechModel | "browser" | "manual" | "server" | "server-whisper";
function isCloudModel(model: RecognitionMode): model is "server" | "server-whisper" {
  return model === "server" || model === "server-whisper";
}
function recordingLimit(model: RecognitionMode): number {
  return model === "server-whisper" ? 19 : model === "server" ? 29 : 120;
}
function targetLimit(model: RecognitionMode): number {
  return model === "server-whisper" ? 18 : model === "server" ? 25 : 120;
}
const MODEL_LABELS: Record<RecognitionMode, string> = {
  ...WHISPER_LABELS, "server-whisper": "Cloud English - Whisper Tiny (experimental)", server: "Cloud English - Vosk (experimental)", browser: "Mobile - browser speech recognition", manual: "Manual transcript - no speech model",
};
function defaultRecognition(): RecognitionMode {
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return mobile ? (browserAvailable() ? "browser" : "manual") : "base";
}
type View = "dashboard" | "practice" | "report" | "history" | "academy" | "training" | "long" | "stage";
type Result = {
  source: Mode;
  duration_seconds: number | null;
  total_words: number;
  unique_words: number;
  filler_words: Record<string, number>;
  total_fillers: number;
  words_per_minute: number | null;
  vocabulary_diversity: number | null;
};
type History = PracticeSession & {camera?: boolean};
const KEY = "orator_ai_verified_history_v1";
const API = API_BASE + "/analyze";
const TOPICS = [
  "Introduce yourself as if you are in an interview.",
  "Will AI create new opportunities?",
  "Explain a lesson you learned from a mistake.",
  "Describe your favorite hobby.",
  "Should college education be more practical?",
  "Explain why communication matters.",
];
const card: CSSProperties = { background: "#17253c", border: "1px solid #354761", borderRadius: 14, padding: 20, marginTop: 16 };
const button: CSSProperties = { background: "#6366f1", color: "white", border: 0, borderRadius: 8, padding: "12px 18px", fontWeight: 600, cursor: "pointer" };
const sub: CSSProperties = { color: "#b4c4dd", fontSize: 14, lineHeight: 1.5 };
const grid: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 10 };
function format(value: number | null, suffix = "") { return value === null ? "Not measured" : value + suffix; }

export default function App() {

  const [view,setView] = useState<View>("dashboard");
  const [longBusy,setLongBusy] = useState(false);
  const navigate = (next:View) => {
    setView(next);
    window.scrollTo(0,0);
  };
  const [mode, setMode] = useState<Mode>("text");
  // Video is an optional local layer over the existing voice pipeline.
  const [videoMode, setVideoMode] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<"user" | "environment">("user");
  const [cameraName, setCameraName] = useState("");
  const [videoRecord, setVideoRecord] = useState<{url:string;mime:string} | null>(null);
  const [videoNotice, setVideoNotice] = useState("");
  const [videoMarks, setVideoMarks] = useState<VideoMark[]>([]);
  const [videoChecks, setVideoChecks] = useState<string[]>([]);
  const [visualReport, setVisualReport] = useState<VisualReport | null>(null);
  const [academyLesson, setAcademyLesson] = useState<Lesson | null>(null);
  const [academyChecks, setAcademyChecks] = useState<string[]>([]);
  const [previousTake, setPreviousTake] = useState<Take | null>(null);
  const [arenaSession, setArenaSession] = useState<Arena | null>(null);
  const [trainingDay, setTrainingDay] = useState<Day | null>(null);
  const [completedDays, setCompletedDays] = useState<number[]>(() => {
    try { const x:unknown=JSON.parse(localStorage.getItem("orator_course_days_v2")||"[]");
      return Array.isArray(x)?[...new Set<number>(x.filter((n):n is number=>typeof n==="number"&&Number.isInteger(n)&&n>=1&&n<=90))]:[];
    } catch { return []; }
  });
  useEffect(()=>{try{localStorage.setItem("orator_course_days_v2",JSON.stringify(completedDays));}catch{}},[completedDays]);
  const cameraPreview = useRef<HTMLVideoElement | null>(null);
  const videoPlayer = useRef<HTMLVideoElement | null>(null);
  const videoCapture = useRef<LocalVideoCapture | null>(null);
  const videoUrlRef = useRef("");
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("");
  const [targetSeconds, setTargetSeconds] = useState<number | null>(null);
  const [delivery, setDelivery] = useState<DeliveryAnalysis | null>(null);
  const audioPlayer = useRef<HTMLAudioElement | null>(null);
  const practiceSection = useRef<HTMLElement | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [timer, setTimer] = useState(0);
  const [status, setStatus] = useState<"idle" | "starting" | "recording" | "transcribing" | "analyzing" | "correcting">("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [correction, setCorrection] = useState<GrammarResult | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [speechModel, setSpeechModel] = useState<RecognitionMode>(defaultRecognition);
  const [cloudEnabled, setCloudEnabled] = useState({vosk: false, whisper: false});
  useEffect(() => {
    let active = true;
    void cloudRecognitionAvailable().then(value => { if (active) setCloudEnabled(value); });
    return () => { active = false; };
  }, []);
  const [lastModel, setLastModel] = useState<RecognitionMode | null>(null);
  const [audioQuality, setAudioQuality] = useState<AudioQuality | null>(null);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [micId, setMicId] = useState("");
  const [micName, setMicName] = useState("");
  const [noiseReduction, setNoiseReduction] = useState(true);
  const [inputLevel, setInputLevel] = useState(0);
  const [livePitch, setLivePitch] = useState<number | null>(null);
  const [inputMeterAvailable, setInputMeterAvailable] = useState(false);
  const micMonitor = useRef<(() => void) | null>(null);
  const recordingBlob = useRef<Blob | null>(null);
  const [transcriptReviewed, setTranscriptReviewed] = useState(false);
  const sessionId = useRef<string | null>(null);
  const [history, setHistory] = useState<History[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const recorder = useRef<MediaRecorder | null>(null);
  const browserSession = useRef<ReturnType<typeof beginBrowserRecognition>>(null);
  const stream = useRef<MediaStream | null>(null);
  const timerId = useRef<number | null>(null);
  const urlRef = useRef("");
  const alive = useRef(true);
  const busy = status !== "idle" || longBusy;

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(history)); } catch { /* localStorage can be unavailable */ }
  }, [history]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      videoCapture.current?.cancel();
      videoCapture.current = null;
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = "";
      browserSession.current?.cancel();
      if (timerId.current !== null) window.clearInterval(timerId.current);
      if (recorder.current?.state === "recording") {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      micMonitor.current?.();
      micMonitor.current = null;
      stream.current?.getTracks().forEach(t => t.stop());
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  useEffect(() => {
    const devices = navigator.mediaDevices;
    if (!devices?.enumerateDevices) return;
    const refreshDevices = () => {
      void devices.enumerateDevices().then(list => {
        if (alive.current) setMicrophones(list.filter(item => item.kind === "audioinput" && item.deviceId && item.deviceId !== "default" && item.deviceId !== "communications"));
      }).catch(() => {});
    };
    refreshDevices();
    devices.addEventListener("devicechange", refreshDevices);
    return () => devices.removeEventListener("devicechange", refreshDevices);
  }, []);

  useEffect(() => {
    const preview = cameraPreview.current;
    if (!preview) return;
    preview.srcObject = videoMode && status === "recording" ? stream.current : null;
    if (preview.srcObject) void preview.play().catch(() => {});
    return () => { preview.srcObject = null; };
  }, [videoMode, status]);

  const seekVideo = (seconds: number) => {
    const player = videoPlayer.current;
    if (!player) return;
    setView("practice");
    requestAnimationFrame(() => {
      try { player.currentTime = seconds; player.scrollIntoView({behavior:"smooth",block:"center"}); }
      catch { setVideoNotice("Use the video player to seek to the selected time."); }
    });
  };
  const videoReviewProps = {
    url: videoRecord?.url || "", mime: videoRecord?.mime || "", player: videoPlayer,
    marks: videoMarks, checks: videoChecks, busy,
    onMark: (mark: VideoMark) => setVideoMarks(prev => prev.length < 30 ? [...prev,mark].sort((a,b)=>a.seconds-b.seconds) : prev),
    onRemove: (index: number) => setVideoMarks(prev=>prev.filter((_,i)=>i!==index)),
    onToggle: (item:string, checked:boolean) => setVideoChecks(prev=>checked ? [...new Set([...prev,item])] : prev.filter(x=>x!==item)),
    onSeek: seekVideo,
  };

  const stopMonitor = () => {
    micMonitor.current?.();
    micMonitor.current = null;
    setInputLevel(0);
    setLivePitch(null);
    setInputMeterAvailable(false);
  };

  const reset = (preserveLesson = false) => {
    setVisualReport(null); setAcademyChecks([]);
    if (!preserveLesson) { setAcademyLesson(null); setPreviousTake(null); setArenaSession(null); setTrainingDay(null); }
    videoCapture.current?.cancel(); videoCapture.current = null;
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    videoUrlRef.current = "";
    setVideoRecord(null); setVideoNotice(""); setCameraName(""); setVideoMarks([]); setVideoChecks([]);
    recordingBlob.current = null;
    setAudioQuality(null);
    setDelivery(null);
    setLastModel(null);
    setMicName("");
    sessionId.current = null;
    setTranscriptReviewed(false);
    setText(""); setDuration(null); setTimer(0); setResult(null);
    setCorrection(null); setMessage(""); setAudioUrl("");
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
  };
  const chooseMode = (next: Mode, video = false) => {
    if (busy || (next === mode && videoMode === video)) return;
    if ((recordingBlob.current || text.trim() || result) && !window.confirm("Switch practice mode? The current recording and draft will be cleared.")) return;
    reset(); setMode(next); setVideoMode(video);
  };
  const enterStage = () => {
    if (busy) return;
    if (mode !== "voice" || videoMode) {
      if ((recordingBlob.current || text.trim() || result) && !window.confirm("Open voice stage practice? The current unsaved practice will be cleared.")) return;
      reset(); setMode("voice"); setVideoMode(false);
    }
    navigate("stage");
  };
  const selectPractice = (nextTopic: string, target: number | null, nextMode: Mode = mode) => {
    if (busy) return false;
    if ((recordingBlob.current || text.trim() || result) && !window.confirm("Start a new practice? Your current recording or draft will be cleared. Saved reports will remain.")) return false;
    reset();
    setTopic(nextTopic);
    setTargetSeconds(target);
    setMode(nextMode);
    if (nextMode === "text") setVideoMode(false);
    setView("practice");
    requestAnimationFrame(() => practiceSection.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return true;
  };
  const beginArena = (kind:ArenaKind,video:boolean) => {
    const next:Arena={kind,round:1,question:ARENAS[kind].opening,answers:[],video};
    if(!selectPractice(topicFor(next),25,"voice"))return false;
    setVideoMode(video);setArenaSession(next);return true;
  };
  const beginDay = (day:Day,video:boolean) => {
    if(!selectPractice("Day "+day.id+" · "+day.skill+" — "+day.prompt,day.seconds,"voice"))return false;
    setTrainingDay(day);setVideoMode(video);return true;
  };
  const beginNote = (word:string,example:string) => {
    if(!selectPractice("Vocabulary practice — Use "+word+" in your own sentence. Example: "+example,25,"voice"))return false;
    setVideoMode(false);return true;
  };
  const seekRecording = (second: number) => {
    const player = audioPlayer.current;
    if (!player) return;
    try {
      player.currentTime = second;
      setView("practice");
      requestAnimationFrame(() => player.scrollIntoView({ behavior: "smooth", block: "center" }));
      void player.play().catch(() => { setMessage("Press Play to listen to the selected point."); });
    } catch { setMessage("Use the recording player to listen to the selected time."); }
  };
  const stopRecording = () => {
    const active = recorder.current;
    if (active?.state === "recording") {
      if (timerId.current !== null) window.clearInterval(timerId.current);
      timerId.current = null;
      setStatus("transcribing");
      void videoCapture.current?.finish();
      active.stop();
    }
  };
  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setMessage("Microphone recording is unavailable. Use Chrome on localhost or HTTPS.");
      return;
    }
    let selected = speechModel;
    if (isCloudModel(selected) && (!(selected === "server-whisper" ? cloudEnabled.whisper : cloudEnabled.vosk) || !confirmCloudUpload())) {
      selected = "manual"; setSpeechModel("manual");
    }
    if (selected === "browser" && !window.confirm("Browser speech recognition may send your voice to a recognition service online. Continue? Cancel uses manual transcription instead.")) {
      selected = "manual"; setSpeechModel("manual");
    }
    reset(true); setStatus("starting");
    try {
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: microphoneConstraints(micId, noiseReduction),
        video: videoMode ? {facingMode:{ideal:cameraFacing},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}} : false,
      });
      if (!alive.current) { mic.getTracks().forEach(t => t.stop()); return; }
      stream.current = mic;
      setMicName(mic.getAudioTracks()[0]?.label || "Selected microphone");
      void navigator.mediaDevices.enumerateDevices().then(list => {
        if (alive.current) setMicrophones(list.filter(item => item.kind === "audioinput" && item.deviceId && item.deviceId !== "default" && item.deviceId !== "communications"));
      }).catch(() => {});
      if (videoMode) {
        if (!mic.getVideoTracks().length) throw new Error("No camera track was available. Check camera permission or choose Voice Practice.");
        const track = mic.getVideoTracks()[0];
        setCameraName(track.label || "Selected camera");
        videoCapture.current = startLocalVideo(mic);
      }
      // Only audio tracks enter recognizeAudio / the cloud proxy. Never send video.
      const active = new MediaRecorder(videoMode ? new MediaStream(mic.getAudioTracks()) : mic);
      recorder.current = active;
      const chunks: Blob[] = [];
      active.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      active.onstop = async () => {
        const elapsed = (performance.now() - started) / 1000;
        const pendingText = browserSession.current?.finish();
        browserSession.current = null;
        if (timerId.current !== null) window.clearInterval(timerId.current);
        timerId.current = null;
        if (alive.current) stopMonitor();
        const capture = videoCapture.current;
        videoCapture.current = null;
        const capturedVideo = capture ? await capture.finish() : null;
        mic.getTracks().forEach(t => t.stop());
        if (alive.current && capture) {
          if (capturedVideo?.size) {
            const localUrl = URL.createObjectURL(capturedVideo);
            videoUrlRef.current = localUrl;
            setVideoRecord({url:localUrl,mime:capturedVideo.type});
          } else setVideoNotice("Video could not be saved on this device. The independent audio recording can still be reviewed. Try Voice Practice if camera recording is unsupported.");
        }
        stream.current = null;
        if (!alive.current) return;
        setStatus("transcribing");
        try {
          const audio = new Blob(chunks, { type: active.mimeType || chunks[0]?.type });
          if (!audio.size) throw new Error("No audio was recorded.");
          const url = URL.createObjectURL(audio);
          urlRef.current = url; setAudioUrl(url);
          recordingBlob.current = audio;
          await recognizeAudio(audio, selected, elapsed, await (pendingText ?? Promise.resolve("")));
        } catch (error) {
          console.error(error);
          setMessage(error instanceof Error ? error.message : "Transcription failed. Try again.");
        } finally { if (alive.current) setStatus("idle"); }
      };
      active.onerror = () => {
        setMessage("Microphone recording failed.");
        if (active.state === "recording") stopRecording();
        else {
          browserSession.current?.cancel(); browserSession.current = null;
          if (timerId.current !== null) window.clearInterval(timerId.current);
          stopMonitor();
          videoCapture.current?.cancel(); videoCapture.current = null;
          mic.getTracks().forEach(t => t.stop());
          setStatus("idle");
        }
      };
      active.start();
      const started = performance.now();
      if (selected === "browser") browserSession.current = beginBrowserRecognition();
      try {
        micMonitor.current = monitorInput(mic, setInputLevel, setLivePitch);
        setInputMeterAvailable(true);
      } catch { setInputMeterAvailable(false); }
      setStatus("recording");
      timerId.current = window.setInterval(() => {
        const elapsed = (performance.now() - started) / 1000;
        setTimer(elapsed);
        if (elapsed >= recordingLimit(selected)) stopRecording();
      }, 200);
    } catch (error) {
      stopMonitor();
      videoCapture.current?.cancel(); videoCapture.current = null;
      stream.current?.getTracks().forEach(t => t.stop());
      stream.current = null;
      setStatus("idle");
      setMessage(error instanceof Error ? error.message : "Microphone permission or recording failed.");
    }
  };

  async function recognizeAudio(audio: Blob, model: RecognitionMode, elapsed?: number, browserText = "") {
    if (isCloudModel(model)) {
      let local: Awaited<ReturnType<typeof inspectRecording>> | null = null;
      try { local = await inspectRecording(audio); } catch { /* server can decode the recording independently */ }
      if (!alive.current) return;
      if (local) {
        setDuration(local.seconds); setAudioQuality(local.quality); setDelivery(local.delivery);
      } else if (elapsed !== undefined && elapsed >= 1) {
        setDuration(elapsed); setAudioQuality(null); setDelivery(null);
      }
      setTranscriptReviewed(false);
      try {
        const maxSeconds = model === "server-whisper" ? 20 : 30;
        if (local && local.seconds > maxSeconds) throw new Error("This recording is too long for the selected cloud model. Use a shorter recording or another model.");
        const cloud = await transcribeCloud(audio, model);
        if (!alive.current) return;
        setText(cloud.text); setDuration(cloud.seconds); setLastModel(model);
        if (!local || Math.abs(local.seconds - cloud.seconds) > 0.5) {
          setDelivery(null); setAudioQuality(null);
        }
        setMessage("Cloud transcription ready. Play the recording and check the exact words before analysis.");
      } catch (error) {
        if (alive.current) {
          setLastModel(previous => previous ?? "manual");
          setMessage(error instanceof Error ? error.message : "Cloud recognition failed. Use manual transcript.");
        }
      }
      return;
    }
    let metrics: Awaited<ReturnType<typeof inspectRecording>>;
    try { metrics = await inspectRecording(audio); }
    catch (error) {
      if (!alive.current) return;
      if (elapsed === undefined || elapsed < 1) throw error;
      setDuration(elapsed); setText(browserText); setLastModel(browserText ? "browser" : "manual");
      setTranscriptReviewed(false);
      setMessage("Audio metrics unavailable. Duration is estimated from the recording timer. Review playback and enter the exact transcript.");
      return;
    }
    if (!alive.current) return;
    setDuration(metrics.seconds); setAudioQuality(metrics.quality); setDelivery(metrics.delivery);
    setTranscriptReviewed(false);
    if (model === "manual" || model === "browser") {
      setText(browserText); setLastModel(browserText ? "browser" : "manual");
      if (!browserText) setMessage("Listen to your recording and type the spoken words (keyboard voice typing is optional).");
      return;
    }
    try {
      const transcript = await transcribePrepared(metrics, model);
      if (alive.current) { setText(transcript); setLastModel(model); }
    } catch {
      if (alive.current) {
        setLastModel(previous => previous ?? "manual");
        setMessage("Whisper could not finish. Listen to your recording and enter or review the transcript manually.");
      }
    }
  }

  const retryRecognition = async () => {
    const audio = recordingBlob.current;
    if (!audio || busy || speechModel === "manual" || speechModel === "browser") return;
    if (text.trim() && !window.confirm("Replace the current transcript by transcribing this same recording again?")) return;
    if (isCloudModel(speechModel) && (!(speechModel === "server-whisper" ? cloudEnabled.whisper : cloudEnabled.vosk) || !confirmCloudUpload())) return;
    setStatus("transcribing"); setMessage(""); setResult(null); setCorrection(null); setTranscriptReviewed(false);
    try { await recognizeAudio(audio, speechModel); }
    catch (error) {
      if (alive.current) setMessage(error instanceof Error ? error.message : "Transcription failed. Try another model.");
    } finally { if (alive.current) setStatus("idle"); }
  };

  const warnings = mode === "voice" && duration !== null ? transcriptWarnings(text, duration) : [];
  const voiceReady = mode === "text" || (duration !== null && transcriptReviewed && warnings.length === 0);

  const analyze = async () => {
    if (busy || !text.trim() || !voiceReady) return;
    setStatus("analyzing"); setMessage(""); setResult(null);
    try {
      const response = await fetch(API, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, source: mode, duration: mode === "voice" ? duration : null }),
      });
      if (!response.ok) throw new Error("Analysis API returned " + response.status);
      const data: Result = await response.json();
      // Reject outdated backends that do not distinguish text from voice.
      if (data.source !== mode || (mode === "text" && data.words_per_minute !== null)) {
        throw new Error("Backend is outdated. Replace main.py and speech_analysis.py and restart it.");
      }
      setResult(data);
      navigate("report");
      const id = sessionId.current ?? crypto.randomUUID();
      sessionId.current = id;
      const now = new Date();
      setHistory(prev => {
        const prior = prev.find(item => item.id === id);
        const entry: History = {
          id, date: prior?.date ?? now.toLocaleString(),
          createdAt: prior?.createdAt ?? now.toISOString(),
          topic: topic || "Free practice", mode, words: data.total_words,
          wpm: data.words_per_minute, fillers: data.total_fillers,
          durationSeconds: mode === "voice" ? duration : null,
          transcriptReviewed: mode === "voice" && transcriptReviewed,
          camera: videoMode && Boolean(videoRecord),
        };
        return [entry, ...prev.filter(item => item.id !== id)].slice(0, 100);
      });
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Check that the backend is running.");
    } finally { setStatus("idle"); }
  };

  const correct = async () => {
    if (busy || !text.trim() || !voiceReady) return;
    setMessage(""); setCorrection(null); setStatus("correcting");
    try { setCorrection(await checkGrammar(text)); navigate("report"); }
    catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Could not check grammar. Verify the backend is running.");
    } finally { setStatus("idle"); }
  };

  const verifiedGrammar = correction?.original === text.trim() ? correction : null;
  const coaching = result ? buildPracticePlan(result, verifiedGrammar) : null;
  const currentTake: Take | null = result ? {
    metrics: result, model: lastModel, delivery,
    reference: result.source === "voice" && transcriptReviewed && academyLesson?.reference ? compareReference(academyLesson.reference,text) : null,
  } : null;
  const retryTake = () => {
    if (busy || !currentTake || currentTake.metrics.source !== "voice") return;
    if (!selectPractice(topic, targetSeconds, "voice")) return;
    setPreviousTake(currentTake);
    setAcademyLesson(academyLesson);
    setArenaSession(arenaSession);
    setTrainingDay(trainingDay);
    setVideoMode(videoMode);
  };
  const advanceArena = (question:string) => {
    if(!arenaSession||arenaSession.round>=3||!result||result.source!=="voice"||!transcriptReviewed||busy)return;
    const next:Arena={...arenaSession,round:arenaSession.round+1,question,answers:[...arenaSession.answers,{question:arenaSession.question,words:result.total_words,duration:result.duration_seconds,fillers:result.total_fillers}]};
    if(!selectPractice(topicFor(next),25,"voice"))return;
    setArenaSession(next);setVideoMode(next.video);
  };
  const effectiveTarget = targetSeconds === null ? null : Math.min(targetSeconds, mode === "voice" ? targetLimit(speechModel) : 120);

  const paceNote = result?.source === "voice"
    ? (result.total_words < 20 || (result.duration_seconds ?? 0) < 15
      ? "Short sample: record at least 15 seconds and 20 words before interpreting pace."
      : "Estimated using transcribed words and the entire recording, including pauses.")
    : "Speaking pace requires a voice recording; typed text has no speaking speed.";

  return (

    <main className="orator-shell">
      <aside className="orator-sidebar">
        <div className="orator-brand">
          <span className="orator-logo">O</span>
          <div><strong>Orator AI</strong><small>Speaking coach</small></div>
        </div>
        <nav aria-label="Main navigation">
          {([["dashboard","Overview"],["academy","Speaking academy"],["training","Personal training"],["stage","Virtual stage"],["practice","Speaking studio"],["long","Long session studio"],["report","Session report"],["history","Practice history"]] as const).map(([key,label]) =>
            <button key={key} disabled={busy && key !== view}
              aria-current={view === key ? "page" : undefined}
              onClick={() => key === "stage" ? enterStage() : navigate(key)}>{label}</button>)}
        </nav>
        <InstallApp/>
        <p className="orator-local">Whisper runs on-device. Cloud and browser recognition may process audio online.</p>
      </aside>
      <div className="orator-main">
        <header className="orator-top">
          <span>Public speaking practice</span>
          <span>{busy ? "Session in progress" : "Ready to practice"}</span>
        </header>
        <div hidden={view !== "dashboard"}>
          <div className="orator-hero">
            <h1>Speak on a global stage.</h1>
            <p>Step into a virtual auditorium, rehearse your speech, review your delivery and track your progress.</p>
            <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
              <button style={{...button,background:"#65e6d0",color:"#092430"}} onClick={enterStage}>Enter virtual stage</button>
              <button style={button} onClick={() => navigate("practice")}>Open speaking studio</button>
              <button style={{...button,background:"#0f766e"}} onClick={() => navigate("long")}>Open long session studio</button>
              <button style={{...button,background:"#0f766e"}} onClick={() => navigate("academy")}>Open speaking academy</button>
              <button style={{...button,background:"#0f766e"}} onClick={() => navigate("training")}>Open personal training</button>
            </div>
          </div>
          <ProgressDashboard history={history}/>
        </div>
        <div hidden={view !== "academy"}>
          <Academy visible={view === "academy"} onPractice={(lesson,video)=>{
            const topicText=lesson.title+" — "+lesson.prompt+(lesson.reference?" Read: "+lesson.reference:"");
            if(!selectPractice(topicText,lesson.target,"voice"))return false;
            setVideoMode(video); setAcademyLesson(lesson); return true;
          }}/>
        </div>
        <div hidden={view !== "training"}>
          <TrainingHub visible={view==="training"} completed={completedDays} history={history} busy={busy} onDay={beginDay} onArena={beginArena} onNote={beginNote}/>
        </div>
        <div hidden={view !== "long"}><LongSession onBusy={setLongBusy} disabled={status !== "idle"} visible={view === "long"}/></div>
        <div hidden={view !== "practice" && view !== "stage"}>
        {view === "stage" && <VirtualStage title={topic || undefined} status={status} timer={timer} level={inputMeterAvailable ? inputLevel : null} model={MODEL_LABELS[speechModel]} limit={recordingLimit(speechModel)} onStart={()=>void startRecording()} onStop={stopRecording} onLong={()=>navigate("long")} canStart={!busy && mode==="voice"}/>}
        {view === "practice" && <><header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div><h1 style={{ margin: 0, lineHeight: 1.2, color: "#f8fafc" }}>Speaking studio</h1><p style={{ ...sub, margin: "6px 0 0" }}>Public speaking practice</p></div>
          <button style={button} disabled={busy} onClick={() => { const options = TOPICS.filter(t => t !== topic); selectPractice(options[Math.floor(Math.random() * options.length)], null); }}>Random practice topic</button>
        </header>
        <PracticeStudio busy={busy} onApply={(prompt, target) => selectPractice(prompt, target, "voice")}/></>}
        <section ref={practiceSection} style={card}>
          {topic && <div style={{ borderLeft: "3px solid #5eead4", padding: "4px 12px", marginBottom: 16, overflowWrap: "anywhere" }}>
            <strong>{topic}</strong>
            {effectiveTarget !== null && <p style={sub}>Suggested recording length: {effectiveTarget} seconds. {isCloudModel(speechModel) && targetSeconds !== null && targetSeconds > targetLimit(speechModel) ? "Cloud mode: practise in short sections. Use on-device or manual mode for a longer uninterrupted take." : "Stop whenever your answer is complete."}</p>}
            <button style={{ ...button, background: "#334155", marginTop: 8, padding: "8px 12px" }} disabled={busy} onClick={() => selectPractice("", null)}>Free practice</button>
          </div>}
          {view === "stage" && <h2 style={{marginTop:0,color:"#f8fafc"}}>Speech recognition &amp; transcript</h2>}
          {view !== "stage" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
            <button style={{ ...button, background: mode === "text" ? "#6366f1" : "#334155" }} disabled={busy} onClick={() => chooseMode("text")}>Text Practice</button>
            <button style={{ ...button, background: mode === "voice" && !videoMode ? "#6366f1" : "#334155" }} disabled={busy} onClick={() => chooseMode("voice")}>Voice Practice</button>
            <button style={{ ...button, background: videoMode ? "#6366f1" : "#334155" }} disabled={busy} onClick={() => chooseMode("voice", true)}>Video Practice</button>
          </div>}
          {mode === "voice" && <>
            {videoMode && <div style={{background:"#101c2e",border:"1px solid #354761",borderRadius:12,padding:14,marginBottom:16}}>
              <label htmlFor="camera-facing" style={{display:"block",marginBottom:6}}>Camera</label>
              <select id="camera-facing" value={cameraFacing} disabled={busy} onChange={e=>setCameraFacing(e.target.value as "user"|"environment")} style={{width:"100%",padding:9,borderRadius:8,color:"#f8fafc",background:"#0f172a",border:"1px solid #64748b"}}>
                <option value="user">Front camera preferred</option><option value="environment">Back camera preferred</option>
              </select>
              <p style={sub}>Camera and microphone open only when you start recording. Your video stays in this tab; if you choose cloud speech recognition, only audio is uploaded with permission. Record only yourself. Save the video before starting a new session if you want to keep it.</p>
              {status === "recording" && <video ref={cameraPreview} muted autoPlay playsInline aria-label="Live camera preview" style={{display:"block",width:"100%",maxHeight:360,background:"#080f1d",borderRadius:10,transform:cameraFacing==="user"?"scaleX(-1)":undefined}} />}
              {cameraName && <p style={sub}>Camera: {cameraName}</p>}
              {videoNotice && <p role="alert" style={{color:"#fde68a"}}>{videoNotice}</p>}
            </div>}
            <p style={sub}>Record only your own speech. Cloud modes send audio online with permission (English: Whisper up to 20 seconds, Vosk up to 30 seconds). On-device and browser modes support recordings up to 2 minutes. Manual mode uses no speech model.</p>
            <div style={{ ...grid, marginBottom: 12 }}>
              <div>
                <label htmlFor="speech-model" style={{ display: "block", marginBottom: 6 }}>Recognition model</label>
                <select id="speech-model" value={speechModel} disabled={busy} onChange={event => setSpeechModel(event.target.value as RecognitionMode)} style={{ width: "100%", padding: 9, borderRadius: 8, color: "#f8fafc", background: "#0f172a", border: "1px solid #64748b" }}>
                  <option value="server-whisper" disabled={!cloudEnabled.whisper}>{MODEL_LABELS["server-whisper"]}{!cloudEnabled.whisper ? " - unavailable" : ""}</option>
                  <option value="server" disabled={!cloudEnabled.vosk}>{MODEL_LABELS.server}{!cloudEnabled.vosk ? " - unavailable" : ""}</option>
                  <option value="browser" disabled={!browserAvailable()}>{MODEL_LABELS.browser}</option>
                  <option value="manual">{MODEL_LABELS.manual}</option>
                  <option value="base">{MODEL_LABELS.base}</option>
                  <option value="tiny">{MODEL_LABELS.tiny}</option>
                </select>
              </div>
              <div>
                <label htmlFor="microphone-source" style={{ display: "block", marginBottom: 6 }}>Microphone</label>
                <select id="microphone-source" value={micId} disabled={busy} onChange={event => setMicId(event.target.value)} style={{ width: "100%", padding: 9, borderRadius: 8, color: "#f8fafc", background: "#0f172a", border: "1px solid #64748b" }}>
                  <option value="">Browser default</option>
                  {microphones.map((mic, index) => <option key={mic.deviceId} value={mic.deviceId}>{mic.label || "Microphone " + (index + 1)}</option>)}
                </select>
                {microphones.length === 0 && <p style={sub}>Microphone choices may appear after recording permission is granted.</p>}
              </div>
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}><input type="checkbox" checked={noiseReduction} disabled={busy} onChange={event => setNoiseReduction(event.target.checked)}/> Request browser noise reduction and automatic microphone gain</label>
            <p style={sub}>{isCloudModel(speechModel) ? `Cloud mode stops at about ${recordingLimit(speechModel)} seconds. Free servers may take a minute or more to wake up; check the transcript for recognition errors. If Whisper fails, select Vosk or manual mode and retry.` : "Base may improve recognition but uses more memory and processing time."} Noise reduction cannot reliably remove other speakers.</p>
            <button style={{ ...button, background: status === "recording" ? "#be123c" : "#047857" }} disabled={busy && status !== "recording"} onClick={status === "recording" ? stopRecording : startRecording}>
              {status === "recording" ? "Stop recording" : "Start recording"}
            </button>
            <span style={{ marginLeft: 12 }}>{status === "recording" ? timer.toFixed(1) + " s" : duration !== null ? duration.toFixed(2) + " s recorded" : ""}</span>
            {effectiveTarget !== null && status === "recording" && <div style={{ marginTop: 10 }}>
              <label htmlFor="answer-target" style={sub}>{timer >= effectiveTarget ? "Suggested time reached — finish your thought." : "Suggested answer time: " + Math.max(0, effectiveTarget - Math.floor(timer)) + " s remaining"}</label>
              <progress id="answer-target" value={Math.min(timer, effectiveTarget)} max={effectiveTarget} style={{ display: "block", width: "100%", accentColor: "#5eead4" }}/>
            </div>}
            {micName && <p style={sub}>Recorded with: {micName}</p>}
            {status === "recording" && inputMeterAvailable && <div style={{ marginTop: 8 }}>
              <label htmlFor="input-meter" style={sub}>Live microphone signal</label>
<p style={sub}>Estimated live pitch: {livePitch === null ? "Uncertain" : livePitch.toFixed(0) + " Hz"}</p>
              <meter id="input-meter" min={0} max={1} value={inputLevel} style={{ width: "100%", height: 18, display: "block" }}/>
            </div>}
            {audioUrl && <>
              <audio ref={audioPlayer} controls src={audioUrl} style={{ width: "100%", marginTop: 12 }} />
              
<button style={{ ...button, background: "#334155", marginTop: 8 }} disabled={busy || speechModel === "browser" || speechModel === "manual"} onClick={retryRecognition}>Transcribe this recording again</button>
<a className="orator-download" href={audioUrl} download={"orator-recording."+(recordingBlob.current?.type.includes("mp4")?"m4a":recordingBlob.current?.type.includes("ogg")?"ogg":"webm")}>Save recording</a>
            </>}
            {videoMode && <VideoReview {...videoReviewProps} />}
            {videoMode && videoRecord && <VisualReview key={videoRecord.url} url={videoRecord.url} duration={duration} report={visualReport} onReport={setVisualReport} onSeek={seekVideo} disabled={busy} visible={view==="practice"} />}
            {lastModel && <p style={sub}>Transcript source: {MODEL_LABELS[lastModel]}.</p>}
            {audioQuality && qualityNotes(audioQuality).map(note => <p key={note} style={{ color: "#fde68a", fontSize: 14 }}>{note}</p>)}
          </>}
          <p style={sub}>Your transcript is sent to the analysis server. Avoid sharing sensitive personal information.</p><label htmlFor="transcript" style={{ display: "block", marginTop: 18, marginBottom: 8 }}>{mode === "text" ? "Text to check" : "Speech transcript"}</label>
          <textarea id="transcript" rows={5} value={text} readOnly={mode === "voice" && duration === null} disabled={busy} onChange={e => { setText(e.target.value); if (mode === "text") sessionId.current = null; setTranscriptReviewed(false); setResult(null); setCorrection(null); setMessage(""); }} placeholder={mode === "text" ? "Type or paste your speech..." : "After recording, enter or review the actual spoken words."}
            style={{ boxSizing: "border-box", width: "100%", padding: 12, borderRadius: 8, border: "1px solid #475569", background: "#0f172a", color: "white", fontSize: 16 }} />
          {mode === "voice" && duration !== null && <div style={{ marginTop: 12 }}>
            <p style={{ ...sub, marginTop: 0 }}>Play your recording and edit recognition mistakes to match what you actually said. Do not fix your spoken grammar here; the grammar checker will do that separately.</p>
            {status !== "transcribing" && warnings.length > 0 && <div role="alert" style={{ padding: 12, border: "1px solid #fca5a5", borderRadius: 8, background: "#33212c", color: "#fecaca" }}>
              <strong>Transcript needs review</strong>
              <ul style={{ marginBottom: 8 }}>{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
              Correct the transcript using the recording or record again. Analysis is paused to avoid misleading metrics.
            </div>}
            <label style={{ display: "flex", alignItems: "flex-start", gap: 9, marginTop: 12, lineHeight: 1.5 }}>
              <input type="checkbox" checked={transcriptReviewed} disabled={busy || !text.trim() || warnings.length > 0} onChange={event => {
                setTranscriptReviewed(event.target.checked);
                if (!event.target.checked) { setResult(null); setCorrection(null); }
              }} style={{ marginTop: 5, accentColor: "#6ee7b7" }}/>
              I listened to the recording and reviewed this transcript against my actual speech.
            </label>
          </div>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button style={button} disabled={busy || !text.trim() || !voiceReady} onClick={analyze}>{status === "analyzing" ? "Analyzing..." : "Analyze " + (mode === "text" ? "text" : "speech")}</button>
            <button style={{ ...button, background: "#0f766e" }} disabled={busy || !text.trim() || !voiceReady} onClick={correct}>{status === "correcting" ? "Checking grammar..." : "Check grammar"}</button>
          </div>
          {status === "transcribing" && <p role="status">{isCloudModel(speechModel) ? "Transcribing with the cloud speech server. First use may take several minutes." : speechModel === "browser" || speechModel === "manual" ? "Preparing recording and transcript..." : "Loading " + MODEL_LABELS[speechModel] + " / transcribing your audio. First use may take several minutes."}</p>}
          {status === "correcting" && <p role="status">Checking grammar with the analysis server. First use may take a little longer.</p>}
          {message && <p role="alert" style={{ color: "#fca5a5" }}>{message}</p>}
        </section>


        </div>
        <div hidden={view !== "report"}>
          <h1>Orator AI - Session report</h1>
<div className="orator-report-actions">
            <button style={button} disabled={busy || (!result && !correction)} onClick={()=>window.print()}>Save report as PDF</button>
            <button style={button} disabled={busy} onClick={() => navigate("practice")}>Back to practice</button>
            <button style={{...button,background:"#0f766e"}} disabled={busy || !text.trim() || !voiceReady} onClick={correct}>Check grammar</button>
          </div>
          {status === "correcting" && <p role="status">Checking grammar...</p>}
          {message && <p role="alert" style={{color:"#fca5a5"}}>{message}</p>}
          {!result && !correction && <section style={card}>Record or type a speech to create a report.</section>}
        {result && <section style={card}>
          <h2 style={{ marginTop: 0, color: "#f8fafc" }}>{result.source === "voice" ? (videoMode ? "Video practice · voice report" : "Voice report") : "Text report"}</h2>
          <div style={grid}>
            {[["Total words", result.total_words], ["Distinct words", result.unique_words], ["Filler words in transcript", result.total_fillers], ["Vocabulary diversity", format(result.vocabulary_diversity, "%")], ["Recorded duration", format(result.duration_seconds, " s")], ["Estimated speaking pace", format(result.words_per_minute, " WPM")]].map(([name, value]) =>
              <div key={name} style={{ background: "#0f172a", padding: 14, borderRadius: 10 }}><div style={sub}>{name}</div><strong style={{ fontSize: 20 }}>{value}</strong></div>)}
          </div>
          <p style={sub}>{paceNote}</p>
          <p style={sub}>Filler counts depend on the transcript. Speech recognition can miss words and filler sounds. Distinct-word percentage is descriptive, not a quality score.</p>
          {Object.keys(result.filler_words).length > 0 && <p>{Object.entries(result.filler_words).map(([word, count]) => word + " Ã— " + count).join(" Â· ")}</p>}
          <h3>Transcript review</h3>
          <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{text.split(/(\s+)/).map((word, i) => Object.prototype.hasOwnProperty.call(result.filler_words, word.toLowerCase().replace(/[^a-z]/g, "")) ? <mark key={i}>{word}</mark> : word)}</p>
        </section>}
        
        {result?.source==="voice" && transcriptReviewed && arenaSession && <ArenaReview arena={arenaSession} metrics={result} text={text} visible={view==="report"} busy={busy} onAdvance={advanceArena}/>}
        {result?.source==="voice" && trainingDay && <DayReview day={trainingDay} metrics={result} reviewed={transcriptReviewed} complete={completedDays.includes(trainingDay.id)} onComplete={()=>setCompletedDays(prev=>[...new Set([...prev,trainingDay.id])])}/>}
        {currentTake && <FocusedCoach take={currentTake} grammar={verifiedGrammar} previous={previousTake} busy={busy} onRetry={retryTake}/>}
        {result?.source === "voice" && <ReadAloudReview topic={topic} text={text}/>}
        {academyLesson && (result || correction) && <AcademySession lesson={academyLesson} text={text} visible={view === "report"} reviewed={transcriptReviewed} checks={academyChecks} onToggle={(item,checked)=>setAcademyChecks(prev=>checked?[...new Set([...prev,item])]:prev.filter(x=>x!==item))}/>}
        {result && <StructurePanel text={text}/>}
        {result?.source === "voice" && delivery && <DeliveryPanel report={delivery} onSeek={seekRecording}/>}
        {videoMode && (result || correction) && <VideoReview {...videoReviewProps} reportOnly />}
        {videoMode && (result || correction) && <VisualReview report={visualReport} onSeek={seekVideo} reportOnly />}
        {correction && <section style={card}>
          <h2 style={{ marginTop: 0, color: "#f8fafc" }}>Grammar review</h2>
          <p style={sub}>Local mode uses LanguageTool. Cloud mode uses limited contextual tense and subject-verb agreement checks. Review suggestions against your original meaning; the checker can miss mistakes or suggest unsuitable changes.</p>
          <strong>Original</strong>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{correction.original}</p>
          <strong style={{ color: "#6ee7b7" }}>Suggested version</strong>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{correction.corrected}</p>
          <h3>Detected suggestions</h3>
          {correction.issues.length === 0 ? (
            <p style={{ color: "#6ee7b7" }}>No issues detected by the available checks.</p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {correction.issues.map((issue, index) => (
                <div key={index} style={{ border: "1px solid #354761", background: "#0f172a", borderRadius: 10, padding: 14 }}>
                  <div style={sub}>{issue.source}{issue.stage === "language_tool_draft" ? " Â· After initial corrections" : ""}</div>
                  <p style={{ margin: "8px 0", overflowWrap: "anywhere" }}>
                    <strong style={{ color: "#fca5a5" }}>{issue.text || "(Insertion)"}</strong>
                    {issue.suggestions.length > 0 && <> â†’ <strong style={{ color: "#6ee7b7" }}>{issue.suggestions.map(s => s || "(Remove)").join(" / ")}</strong></>}
                  </p>
                  <p style={{ margin: 0, lineHeight: 1.5 }}>{issue.message}</p>
                </div>
              ))}
              <p style={sub}>Suggestions may overlap. This is not a grammar accuracy score.</p>
            </div>
          )}
        </section>}
        {coaching && <section style={card} aria-labelledby="coach-heading">
          <h2 id="coach-heading" style={{ marginTop: 0, color: "#f8fafc" }}>Personalized practice coach</h2>
          <p style={sub}>Practice guidance based on your current report and available grammar suggestions. Review the transcript first in Voice Practice.</p>
          <div style={{ display: "grid", gap: 10 }}>
            {coaching.tips.map(tip => (
              <div key={tip.title} style={{ background: "#0f172a", border: "1px solid #354761", borderRadius: 10, padding: 14 }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 17, color: "#f8fafc" }}>{tip.title}</h3>
                <p style={{ margin: "0 0 8px", lineHeight: 1.5 }}>{tip.observation}</p>
                <p style={{ margin: 0, color: "#a7f3d0", lineHeight: 1.5 }}>{tip.action}</p>
              </div>
            ))}
          </div>
          <div style={{ borderLeft: "3px solid #6ee7b7", background: "#102e31", padding: 16, borderRadius: 8, marginTop: 16 }}>
            <h3 style={{ margin: "0 0 8px", color: "#6ee7b7" }}>Your next practice exercise</h3>
            {coaching.example && <p style={{ margin: "0 0 8px", overflowWrap: "anywhere" }}>Suggested pattern: <strong>{coaching.example}</strong>. Use it only if it fits your intended meaning.</p>}
            <p style={{ margin: 0, lineHeight: 1.6 }}>{coaching.exercise}</p>
          </div>
          <p style={sub}>This is rule-based guidance, not a confidence, pronunciation or proficiency score.</p>
        </section>}


        </div>
        <div hidden={view !== "history"}>
          {history.length === 0 && <section style={card}>No saved reports yet.</section>}
        {history.length > 0 && <section style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            
<h2 style={{ color: "#f8fafc" }}>Practice history</h2>
<button style={button} onClick={()=>{
const cell=(v:unknown)=>{
let s=String(v??"");
if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
return '"'+s.replace(/"/g,'""')+'"'
};
const rows=[["Date","Topic","Mode","Words","Estimated WPM","Fillers","Duration","Reviewed"],...history.map(h=>[h.date,h.topic,h.camera?"video":h.mode,h.words,h.wpm,h.fillers,h.durationSeconds,h.transcriptReviewed??false])];
const url=URL.createObjectURL(new Blob(["\uFEFF"+rows.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
const link=document.createElement("a");
link.href=url;link.download="orator-history.csv";
document.body.appendChild(link);link.click();link.remove();
setTimeout(()=>URL.revokeObjectURL(url),1000);
}}>Export CSV</button>
            <button style={{ ...button, background: "#475569" }} onClick={() => { if (window.confirm("Clear practice history?")) setHistory([]); }}>Clear all</button>
          </div>
          <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead><tr>{["Date", "Topic", "Mode", "Words", "WPM", "Fillers", ""].map(label => <th key={label} style={{ padding: 8 }}>{label}</th>)}</tr></thead>
            <tbody>{history.map(item => <tr key={item.id} style={{ borderTop: "1px solid #354761" }}>
              <td style={{ padding: 8 }}>{item.date}</td><td>{item.topic}</td><td>{item.camera?"video":item.mode}{item.mode === "voice" && !item.transcriptReviewed && <span style={sub}> Â· older</span>}</td><td>{item.words}</td><td>{format(item.wpm)}</td><td>{item.fillers}</td>
              <td><button aria-label="Delete session" title="Delete this report" onClick={() => setHistory(prev => prev.filter(entry => entry.id !== item.id))}>Ã—</button></td>
            </tr>)}</tbody>
          </table></div>
        </section>}
        </div>
      </div>
    </main>
  );
}


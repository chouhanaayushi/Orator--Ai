import { useState, useRef, useEffect } from "react";

type AnalysisResult = {
  total_words: number;
  unique_words: number;
  filler_words: Record<string, number>;
  total_fillers: number;
  words_per_minute: number;
  vocabulary_diversity: number;
};

type HistoryItem = {
  id: string;
  date: string;
  topic: string;
  clarityScore: number;
  wpm: number;
  totalFillers: number;
  vocabDiversity: number;
  totalWords: number;
};

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const STORAGE_KEY = "orator_ai_history";

const PRACTICE_TOPICS = [
  "Introduce yourself in 60 seconds like a job interview.",
  "Will AI replace more jobs or create more opportunities?",
  "Talk about a failure that taught you your biggest lesson.",
  "Explain your favorite hobby to someone who has never tried it.",
  "Is social media helping or hurting real-world communication?",
  "Convince your audience to read one book you love.",
  "Describe a place you want to visit and why it inspires you.",
  "Should college education be more practical than theoretical?",
];

export default function App() {
  const [text, setText] = useState("");
  const [duration, setDuration] = useState("60");
  const [topic, setTopic] = useState<string>("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // History State (loaded from LocalStorage)
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  // Mic Recording States
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const startTimeRef = useRef<number | null>(null);

  const pickRandomTopic = () => {
    const random = PRACTICE_TOPICS[Math.floor(Math.random() * PRACTICE_TOPICS.length)];
    setTopic(random);
  };

  // Pace Feedback Helper
  const getPaceFeedback = (wpm: number) => {
    if (wpm < 110) return { label: "Too Slow", color: "#fbbf24", tip: "Thoda energy aur speed badhao (target: 120–160 WPM)." };
    if (wpm <= 160) return { label: "Perfect Pace", color: "#34d399", tip: "Shaandaar speed! Audience tumhe aasani se follow kar sakti hai." };
    return { label: "Too Fast", color: "#fb7185", tip: "Thoda slow bolo aur key points ke baad 1-second pause lo." };
  };

  // Overall Clarity Score (0-100)
  const calculateClarityScore = (res: AnalysisResult) => {
    let score = 100;
    if (res.words_per_minute < 110 || res.words_per_minute > 170) {
      score -= 15;
    } else if (res.words_per_minute > 160) {
      score -= 5;
    }
    score -= Math.min(35, res.total_fillers * 5);
    if (res.vocabulary_diversity < 50) {
      score -= 15;
    } else if (res.vocabulary_diversity < 70) {
      score -= 5;
    }
    return Math.max(0, Math.round(score));
  };

  const toggleRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Tumhara browser Speech Recognition support nahi karta. Chrome ya Edge use karo.");
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      if (startTimeRef.current) {
        const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        setDuration(String(elapsedSeconds));
      }
      return;
    }

    setError("");
    setText("");
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + " ";
      }
      setText(transcript.trim());
    };

    recognition.onerror = (event: any) => {
      if (event.error === "no-speech") {
        setError("Awaaz sunai nahi di. Mic ke paas aakar thoda clearly bolo.");
      } else {
        setError(`Mic error: ${event.error}. Microphone permission allow karo.`);
      }
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    startTimeRef.current = Date.now();
    recognition.start();
    setIsRecording(true);
  };

  const handleAnalyze = async () => {
    if (!text.trim()) {
      setError("Pehle kuch speech text likho ya mic se record karo.");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/v1/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text,
          duration: Number(duration),
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data: AnalysisResult = await response.json();
      setResult(data);

      // Save to LocalStorage history
      const score = calculateClarityScore(data);
      const newEntry: HistoryItem = {
        id: String(Date.now()),
        date: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }),
        topic: topic || "Free Practice",
        clarityScore: score,
        wpm: data.words_per_minute,
        totalFillers: data.total_fillers,
        vocabDiversity: data.vocabulary_diversity,
        totalWords: data.total_words,
      };
      setHistory((prev) => [newEntry, ...prev]);
    } catch (err) {
      setError("Backend se connect nahi ho paya. Check karo FastAPI server chal raha hai ya nahi.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAllHistory = () => {
    setHistory([]);
  };

  // Highlight Filler Words in Transcript
  const renderHighlightedTranscript = (transcript: string, fillers: Record<string, number>) => {
    const fillerList = Object.keys(fillers).map((w) => w.toLowerCase());
    if (fillerList.length === 0) return transcript;

    const words = transcript.split(/(\s+)/);
    return words.map((part, idx) => {
      const clean = part.toLowerCase().replace(/[^a-z']/g, "");
      if (fillerList.includes(clean)) {
        return (
          <mark
            key={idx}
            style={{
              background: "#9f1239",
              color: "#ffe4e6",
              padding: "0.05rem 0.3rem",
              borderRadius: "4px",
              fontWeight: 600,
            }}
          >
            {part}
          </mark>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const pace = result ? getPaceFeedback(result.words_per_minute) : null;
  const clarityScore = result ? calculateClarityScore(result) : null;

  // Progress Stats
  const avgScore =
    history.length > 0
      ? Math.round(history.reduce((sum, item) => sum + item.clarityScore, 0) / history.length)
      : 0;
  const bestScore =
    history.length > 0 ? Math.max(...history.map((item) => item.clarityScore)) : 0;

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", color: "#f8fafc", padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: "860px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
          <div>
            <h1 style={{ fontSize: "2.25rem", margin: 0, fontWeight: 700 }}>Orator AI</h1>
            <p style={{ color: "#94a3b8", margin: "0.25rem 0 0 0" }}>
              Your AI Public Speaking Coach &amp; Simulator
            </p>
          </div>
          <button
            onClick={pickRandomTopic}
            style={{
              background: "#334155",
              color: "#f8fafc",
              border: "1px solid #475569",
              padding: "0.6rem 1rem",
              borderRadius: "8px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            🎲 Random Practice Topic
          </button>
        </div>

        {/* Practice Topic Banner */}
        {topic && (
          <div style={{ background: "#1e1b4b", border: "1px solid #4338ca", padding: "1rem 1.25rem", borderRadius: "10px", marginBottom: "1rem" }}>
            <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#a5b4fc", fontWeight: 700 }}>
              Practice Prompt
            </div>
            <div style={{ fontSize: "1.05rem", marginTop: "0.25rem", color: "#f8fafc" }}>{topic}</div>
          </div>
        )}

        {/* Input Card */}
        <div style={{ background: "#1e293b", padding: "1.5rem", borderRadius: "12px", border: "1px solid #334155" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
            <label style={{ fontWeight: 600 }}>Speech Transcript</label>
            <button
              onClick={toggleRecording}
              style={{
                background: isRecording ? "#e11d48" : "#059669",
                color: "#fff",
                border: "none",
                padding: "0.5rem 1rem",
                borderRadius: "8px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {isRecording ? "⏹ Stop Recording" : "🎙 Start Speaking"}
            </button>
          </div>

          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Mic button dabao aur bolo, ya yahan apni speech paste karo..."
            style={{
              width: "100%",
              padding: "0.75rem",
              borderRadius: "8px",
              border: isRecording ? "1px solid #e11d48" : "1px solid #475569",
              background: "#0f172a",
              color: "#f8fafc",
              marginBottom: "1rem",
              boxSizing: "border-box",
              fontSize: "0.95rem",
            }}
          />

          <div style={{ display: "flex", alignItems: "flex-end", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600 }}>
                Duration (seconds)
              </label>
              <input
                type="number"
                min="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                style={{
                  width: "130px",
                  padding: "0.65rem",
                  borderRadius: "8px",
                  border: "1px solid #475569",
                  background: "#0f172a",
                  color: "#f8fafc",
                }}
              />
            </div>

            <button
              onClick={handleAnalyze}
              disabled={loading || isRecording}
              style={{
                background: loading || isRecording ? "#4f46e5" : "#6366f1",
                color: "#fff",
                border: "none",
                padding: "0.7rem 1.75rem",
                borderRadius: "8px",
                fontWeight: 600,
                cursor: loading || isRecording ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Analyzing..." : "Analyze Speech"}
            </button>
          </div>

          {error && <p style={{ color: "#f87171", marginTop: "1rem", marginBottom: 0 }}>{error}</p>}
        </div>

        {/* Results Dashboard */}
        {result && pace && clarityScore !== null && (
          <div style={{ marginTop: "1.5rem" }}>
            <h2 style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>Coaching Report</h2>

            {/* Top Hero Row: Clarity Score + Pace Feedback */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
              <div style={{ background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Overall Clarity Score</div>
                <div style={{ fontSize: "2.5rem", fontWeight: 800, color: clarityScore >= 80 ? "#34d399" : clarityScore >= 60 ? "#fbbf24" : "#fb7185", marginTop: "0.25rem" }}>
                  {clarityScore} / 100
                </div>
              </div>

              <div style={{ background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Speaking Pace</span>
                  <span style={{ background: pace.color, color: "#0f172a", padding: "0.2rem 0.6rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700 }}>
                    {pace.label}
                  </span>
                </div>
                <div style={{ fontSize: "0.95rem", color: "#e2e8f0", marginTop: "0.6rem", lineHeight: 1.4 }}>
                  {pace.tip}
                </div>
              </div>
            </div>

            {/* Stat Cards Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem" }}>
              <div style={{ background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Words / Minute</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#818cf8", marginTop: "0.25rem" }}>
                  {result.words_per_minute}
                </div>
              </div>

              <div style={{ background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Total Words</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#f8fafc", marginTop: "0.25rem" }}>
                  {result.total_words}
                </div>
              </div>

              <div style={{ background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Filler Words</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: result.total_fillers > 0 ? "#fb7185" : "#34d399", marginTop: "0.25rem" }}>
                  {result.total_fillers}
                </div>
              </div>

              <div style={{ background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>Vocab Diversity</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#34d399", marginTop: "0.25rem" }}>
                  {result.vocabulary_diversity}%
                </div>
              </div>
            </div>

            {/* Highlighted Transcript Review */}
            <div style={{ marginTop: "1rem", background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
              <div style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "0.5rem" }}>
                Transcript Review (Filler words highlighted)
              </div>
              <p style={{ margin: 0, lineHeight: 1.7, color: "#e2e8f0", fontSize: "0.95rem" }}>
                {renderHighlightedTranscript(text, result.filler_words || {})}
              </p>
            </div>

            {/* Filler Words Badges */}
            {Object.keys(result.filler_words || {}).length > 0 && (
              <div style={{ marginTop: "1rem", background: "#1e293b", padding: "1.25rem", borderRadius: "12px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.85rem", marginBottom: "0.75rem" }}>
                  Detected Filler Words
                </div>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {Object.entries(result.filler_words).map(([word, count]) => (
                    <span
                      key={word}
                      style={{
                        background: "#312e81",
                        color: "#e0e7ff",
                        padding: "0.35rem 0.75rem",
                        borderRadius: "999px",
                        fontSize: "0.9rem",
                        fontWeight: 500,
                      }}
                    >
                      "{word}" x {count}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Speech History & Progress Section */}
        {history.length > 0 && (
          <div style={{ marginTop: "2.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>
              <h2 style={{ fontSize: "1.25rem", margin: 0 }}>Speech History &amp; Progress</h2>
              <button
                onClick={clearAllHistory}
                style={{
                  background: "transparent",
                  color: "#f87171",
                  border: "1px solid #7f1d1d",
                  padding: "0.35rem 0.75rem",
                  borderRadius: "6px",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                Clear All
              </button>
            </div>

            {/* Quick Progress Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem", marginBottom: "1rem" }}>
              <div style={{ background: "#1e293b", padding: "1rem", borderRadius: "10px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.8rem" }}>Total Sessions</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "0.2rem" }}>{history.length}</div>
              </div>
              <div style={{ background: "#1e293b", padding: "1rem", borderRadius: "10px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.8rem" }}>Average Score</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#818cf8", marginTop: "0.2rem" }}>{avgScore} / 100</div>
              </div>
              <div style={{ background: "#1e293b", padding: "1rem", borderRadius: "10px", border: "1px solid #334155" }}>
                <div style={{ color: "#94a3b8", fontSize: "0.8rem" }}>Best Score</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#34d399", marginTop: "0.2rem" }}>{bestScore} / 100</div>
              </div>
            </div>

            {/* History Table */}
            <div style={{ background: "#1e293b", borderRadius: "12px", border: "1px solid #334155", overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.9rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8" }}>
                    <th style={{ padding: "0.75rem 1rem" }}>Date</th>
                    <th style={{ padding: "0.75rem 1rem" }}>Topic</th>
                    <th style={{ padding: "0.75rem 1rem" }}>Score</th>
                    <th style={{ padding: "0.75rem 1rem" }}>WPM</th>
                    <th style={{ padding: "0.75rem 1rem" }}>Fillers</th>
                    <th style={{ padding: "0.75rem 1rem" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id} style={{ borderBottom: "1px solid #0f172a" }}>
                      <td style={{ padding: "0.75rem 1rem", color: "#cbd5e1", whiteSpace: "nowrap" }}>{item.date}</td>
                      <td style={{ padding: "0.75rem 1rem", color: "#e2e8f0", maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.topic}
                      </td>
                      <td style={{ padding: "0.75rem 1rem", fontWeight: 700, color: item.clarityScore >= 80 ? "#34d399" : item.clarityScore >= 60 ? "#fbbf24" : "#fb7185" }}>
                        {item.clarityScore}
                      </td>
                      <td style={{ padding: "0.75rem 1rem", color: "#818cf8" }}>{item.wpm}</td>
                      <td style={{ padding: "0.75rem 1rem", color: item.totalFillers > 0 ? "#fb7185" : "#34d399" }}>
                        {item.totalFillers}
                      </td>
                      <td style={{ padding: "0.75rem 1rem" }}>
                        <button
                          onClick={() => deleteHistoryItem(item.id)}
                          style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: "0.85rem" }}
                          title="Delete"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
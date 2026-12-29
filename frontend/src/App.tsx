import { useState, useRef } from "react";

type AnalysisResult = {
  total_words: number;
  unique_words: number;
  filler_words: Record<string, number>;
  total_fillers: number;
  words_per_minute: number;
  vocabulary_diversity: number;
};

// TypeScript declaration for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function App() {
  const [text, setText] = useState("");
  const [duration, setDuration] = useState("60");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Mic Recording States
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const startTimeRef = useRef<number | null>(null);

  const toggleRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Tumhara browser Speech Recognition support nahi karta. Chrome ya Edge use karo.");
      return;
    }

    if (isRecording) {
      // Stop Recording
      recognitionRef.current?.stop();
      setIsRecording(false);
      if (startTimeRef.current) {
        const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        setDuration(String(elapsedSeconds));
      }
      return;
    }

    // Start Recording
    setError("");
    setText("");
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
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
      setError(`Mic error: ${event.error}. Microphone permission allow karo.`);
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
    } catch (err) {
      setError("Backend se connect nahi ho paya. Check karo FastAPI server chal raha hai ya nahi.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", color: "#f8fafc", padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: "760px", margin: "0 auto" }}>
        <h1 style={{ fontSize: "2.25rem", marginBottom: "0.25rem", fontWeight: 700 }}>Orator AI</h1>
        <p style={{ color: "#94a3b8", marginBottom: "1.5rem" }}>
          Public Speaking Simulator &amp; Speech Analysis
        </p>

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
            rows={6}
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

          {error && (
            <p style={{ color: "#f87171", marginTop: "1rem", marginBottom: 0 }}>{error}</p>
          )}
        </div>

        {result && (
          <div style={{ marginTop: "1.5rem" }}>
            <h2 style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>Analysis Result</h2>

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
      </div>
    </div>
  );
}
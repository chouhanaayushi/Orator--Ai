
import { useState } from "react";

export default function AiCoachPanel({ text }: { text: string }) {
  const [feedback, setFeedback] = useState("");
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFeedback = async () => {
    if (!text.trim()) {
      setError("Please record or enter your speech first.");
      return;
    }

    setLoading(true);
    setError("");
    setFeedback("");

    try {
      const { getAIFeedback } = await import("./aiCoach");
      const result = await getAIFeedback(text);
      setOriginal(text);
      setFeedback(result);
    } catch (err) {
      console.error(err);
      setError("AI model could not load. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      style={{
        marginTop: "20px",
        padding: "20px",
        background: "#172339",
        borderRadius: "14px",
        color: "#ffffff",
      }}
    >
      <h2>AI Speech Coach</h2>

      <button
        onClick={handleFeedback}
        disabled={loading || !text.trim()}
        style={{
          padding: "12px 20px",
          background: "#6366f1",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          opacity: loading || !text.trim() ? 0.6 : 1,
        }}
      >
        {loading ? "Analyzing with AI..." : "Get AI Feedback"}
      </button>

      {loading && (
        <p>AI model is loading. First-time setup may take a few minutes.</p>
      )}

      {error && (
        <p style={{ color: "#f87171" }}>{error}</p>
      )}

      {feedback && (
        <div style={{ marginTop: "20px" }}>
          <h3>Original Speech</h3>
          <p>{original}</p>

          <h3 style={{ color: "#34d399" }}>
            AI Suggested Correction
          </h3>
          <p>{feedback}</p>

          <small>
            AI suggestions may contain mistakes. Review before using.
          </small>
        </div>
      )}
    </section>
  );
}

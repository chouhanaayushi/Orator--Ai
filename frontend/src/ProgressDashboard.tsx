import { useState } from "react";
import type { CSSProperties } from "react";
import { fillerRate, summarizeProgress, isReviewedVoice } from "./progressData";
import type { PracticeSession } from "./progressData";

const card: CSSProperties = { background: "#17253c", border: "1px solid #354761", borderRadius: 14, padding: 20, marginTop: 16 };
const muted: CSSProperties = { color: "#b4c4dd", fontSize: 14, lineHeight: 1.5 };
const smallCard: CSSProperties = { background: "#0f172a", padding: 14, borderRadius: 10 };
const GOAL_KEY = "orator_daily_voice_goal_v1";

function loadGoal() {
  try {
    const value = Number(localStorage.getItem(GOAL_KEY));
    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : 1;
  } catch { return 1; }
}

export default function ProgressDashboard({ history }: { history: PracticeSession[] }) {
  const [goal, setGoal] = useState(loadGoal);
  const progress = summarizeProgress(history);
  const paceMax = Math.max(1, ...progress.recent.map(item => item.wpm ?? 0));
  const fillerMax = Math.max(1, ...progress.recent.map(fillerRate));

const days=Array.from({length:7},(_,i)=>{
const date=new Date();date.setDate(date.getDate()-6+i);
return {
label:date.toLocaleDateString(undefined,{weekday:"short",day:"numeric"}),
count:history.filter(h=>isReviewedVoice(h)&&h.createdAt&&new Date(h.createdAt).toDateString()===date.toDateString()).length
};
});
const dayMax=Math.max(1,...days.map(x=>x.count));
const latest = progress.latest;
  const previous = progress.previous;
  const signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(1);
  return (
    <section style={card} aria-labelledby="progress-heading">
      <h2 id="progress-heading" style={{ marginTop: 0, color: "#f8fafc" }}>Practice progress</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(135px,1fr))", gap: 10 }}>
        {[
          ["Saved reports", progress.sessions],
          ["Reviewed voice sessions", progress.voiceSessions],
          ["Text sessions", progress.textSessions],
          ["Reviewed recording time", (progress.recordedSeconds / 60).toFixed(1) + " min"],
        ].map(([label, value]) => <div key={label} style={smallCard}><div style={muted}>{label}</div><strong style={{ fontSize: 23 }}>{value}</strong></div>)}
      </div>
      <div style={{ ...smallCard, marginTop: 12 }}>
        <label htmlFor="daily-voice-goal" style={{ display: "block", marginBottom: 8 }}>Today's reviewed voice sessions: <strong>{progress.today} / {goal}</strong></label>
        <select id="daily-voice-goal" value={goal} onChange={event => {
          const value = Number(event.target.value);
          setGoal(value);
          try { localStorage.setItem(GOAL_KEY, String(value)); } catch { /* optional storage */ }
        }} style={{ background: "#1e293b", color: "#f8fafc", border: "1px solid #64748b", padding: 8, borderRadius: 6 }}>
          {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} voice {n === 1 ? "session" : "sessions"} per day</option>)}
        </select>
        <progress aria-label="Daily reviewed voice sessions" value={Math.min(progress.today, goal)} max={goal} style={{ width: "100%", display: "block", marginTop: 12, accentColor: "#6ee7b7" }}/>
        {progress.today >= goal && <p style={{ marginBottom: 0, color: "#6ee7b7" }}>Daily practice goal reached.</p>}
      </div>


<h3>Weekly activity</h3>
<p style={muted}>Reviewed voice sessions in the last 7 days.</p>
<div className="orator-week">{days.map(day=><div key={day.label}>
<strong>{day.count}</strong>
<div className="orator-week-track"><div style={{height:(day.count/dayMax*100)+"%"}}/></div>
<small>{day.label}</small>
</div>)}</div>
<h3 style={{ marginBottom: 8 }}>Recent reviewed voice reports</h3>
      <p style={muted}>Up to 8 recent recordings with at least 15 seconds and 20 words. Compare similar practice tasks for more meaningful results.</p>
      {progress.recent.length === 0 ? <p>No qualifying reviewed voice reports yet. Record a longer answer, verify the transcript and analyze it.</p> : <>
        <div style={{ display: "grid", gap: 12 }}>
          {progress.recent.map((item, index) => <div key={item.id} style={smallCard}>
            <div style={{ ...muted, overflowWrap: "anywhere" }}>Report {index + 1} · {item.topic} · {item.date}</div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 10 }}><span>Estimated pace</span><strong>{item.wpm?.toFixed(1)} WPM</strong></div>
            <div role="presentation" style={{ background: "#27364c", borderRadius: 5, height: 8, marginTop: 6 }}><div style={{ width: ((item.wpm ?? 0) / paceMax * 100) + "%", background: "#818cf8", height: "100%", borderRadius: 5 }}/></div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 12 }}><span>Tracked fillers per 100 words</span><strong>{fillerRate(item)}</strong></div>
            <div role="presentation" style={{ background: "#27364c", borderRadius: 5, height: 8, marginTop: 6 }}><div style={{ width: (fillerRate(item) / fillerMax * 100) + "%", background: "#5eead4", height: "100%", borderRadius: 5 }}/></div>
          </div>)}
        </div>
        {latest && previous && <div style={{ ...smallCard, marginTop: 12 }}>
          <h3 style={{ marginTop: 0 }}>Latest vs previous qualifying report</h3>
          <p>Estimated pace: {signed(latest.wpm! - previous.wpm!)} WPM</p>
          <p>Tracked fillers per 100 words: {signed(fillerRate(latest) - fillerRate(previous))}</p>
          <p style={muted}>These are changes in measured values, not an automatic improvement score.</p>
        </div>}
      </>}
      {progress.legacyVoiceSessions > 0 && <p style={muted}>{progress.legacyVoiceSessions} older voice report(s) lack transcript-review or duration metadata and are excluded from voice trends. You can still delete inaccurate reports in Practice history.</p>}
      <p style={muted}>History and goals are saved in this browser (up to 100 reports). Recorded time includes pauses; transcript-based metrics can still contain errors.</p>
    </section>
  );
}

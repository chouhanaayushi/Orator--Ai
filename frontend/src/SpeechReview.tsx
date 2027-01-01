import { useState } from "react";
import { reviewStructure } from "./speechStructure";
import type { DeliveryAnalysis } from "./deliveryAnalysis";
import "./speechStudio.css";

const checklist = [
  "My opening makes the main idea clear.",
  "I support the main point with a reason or example.",
  "My ideas follow a logical order.",
  "My ending leaves the audience with a message.",
];
function formatSeconds(value: number) { return value.toFixed(1) + " s"; }

export function StructurePanel({ text }: { text: string }) {
  const report = reviewStructure(text);
  const [completed, setCompleted] = useState<boolean[]>(checklist.map(() => false));
  return <section className="os-panel" aria-labelledby="structure-heading">
    <div className="os-heading"><div><h2 id="structure-heading">Speech structure review</h2><p>Review your opening, connecting phrases, supporting details and ending.</p></div></div>
    {report.short && <p className="os-warning">Short sample: try at least 40 words across three or more sentences for a fuller structure review.</p>}
    <div className="os-studio-grid">
      <div className="os-inset"><div className="os-label">Opening candidate</div><p className="os-quote">{report.opening || "No sentence available."}</p></div>
      <div className="os-inset"><div className="os-label">Closing candidate</div><p className="os-quote">{report.closing || "No separate final sentence available."}</p></div>
    </div>
    <div className="os-review-grid">
      {report.cues.map(cue => <div className="os-inset" key={cue.title}>
        <h3>{cue.title}</h3>
        <div className="os-tags">{cue.matches.length ? cue.matches.map(match => <span key={match}>{match}</span>) : <span className="os-muted-tag">No tracked cues found</span>}</div>
        <p>{cue.guidance}</p>
      </div>)}
    </div>
    <h3 className="os-subheading">Review your message</h3>
    <div className="os-checks">{checklist.map((item, i) => <label key={item}><input type="checkbox" checked={completed[i]} onChange={e => setCompleted(prev => prev.map((v, j) => j === i ? e.target.checked : v))}/>{item}</label>)}</div>
    <p className="os-note">First and last sentences are candidates, not verified speech sections. Cue matching cannot judge argument quality or meaning. Your checklist is a self-review for this report, not an automated score.</p>
  </section>;
}

export function DeliveryPanel({ report, onSeek }: { report: DeliveryAnalysis; onSeek: (seconds: number) => void }) {
  const { duration, bars, intervals, usable, quietSeconds, levelRangeDb } = report;
  return <section className="os-panel" aria-labelledby="delivery-heading">
    <div className="os-heading"><div><h2 id="delivery-heading">Voice delivery review</h2><p>Estimated quiet intervals and recorded sound-level variation.</p></div></div>
    <div className="os-review-grid">
      <div className="os-inset"><div className="os-label">Possible internal pauses</div><strong className="os-value">{usable ? intervals.length : "Uncertain"}</strong></div>
      <div className="os-inset"><div className="os-label">Time in detected quiet intervals</div><strong className="os-value">{usable ? formatSeconds(quietSeconds) : "Uncertain"}</strong></div>
      <div className="os-inset"><div className="os-label">Longest quiet interval</div><strong className="os-value">{usable ? formatSeconds(Math.max(0, ...intervals.map(x => x.end - x.start))) : "Uncertain"}</strong></div>
      <div className="os-inset"><div className="os-label">Relative level variation</div><strong className="os-value">{levelRangeDb === null ? "Uncertain" : levelRangeDb.toFixed(1) + " dB"}</strong></div>
    </div>
    <div className="os-review-grid">
        <div className="os-inset"><div className="os-label">Median pitch</div>
        <strong className="os-value">{report.pitch ? report.pitch.medianHz.toFixed(0) + " Hz" : "Uncertain"}</strong></div>
        <div className="os-inset"><div className="os-label">Pitch variation</div>
        <strong className="os-value">{report.pitch ? report.pitch.variation.toFixed(1) + " semitones" : "Uncertain"}</strong></div>
      </div>
      <p className="os-note">Pitch estimates use periodic audio frames. Noise, music and other speakers can affect results. This is not a confidence or speaking-quality score.</p>
      {!usable && <p className="os-warning">Not enough duration or energy contrast to estimate pauses. Try at least five seconds of clear speech in a quiet room; the waveform is still shown.</p>}
    <div className="os-waveform" role="img" aria-label="Relative audio energy across the recording; teal bars indicate sound level, orange shading indicates estimated internal quiet intervals">
      {bars.map((level, i) => <div key={i} className="os-wave-bar" style={{ height: Math.max(3, level * 100) + "%" }}/>)}
      {usable && duration > 0 && intervals.map(interval => <div key={interval.start} className="os-wave-quiet" style={{ left: interval.start / duration * 100 + "%", width: (interval.end - interval.start) / duration * 100 + "%" }}/>)}
    </div>
    <div className="os-time-axis"><span>0.0 s</span><span>{formatSeconds(duration)}</span></div>
    {usable && intervals.length > 0 && <>
      <h3 className="os-subheading">Listen to detected intervals</h3>
      <div className="os-actions">{intervals.slice(0, 12).map(interval => <button type="button" key={interval.start} onClick={() => onSeek(Math.max(0, interval.start - 0.5))}>{interval.start.toFixed(1)}–{interval.end.toFixed(1)} s</button>)}</div>
      {intervals.length > 12 && <p className="os-note">First 12 intervals shown; all are included in the totals.</p>}
    </>}
    <div className="os-inset os-tip"><h3>Delivery drill</h3><p>Repeat one idea with a deliberate pause after the main point. Listen again to compare how emphasis and timing affect the message.</p></div>
    <p className="os-note">Quiet intervals are relative low-energy sections of at least 0.45 s, excluding the leading and trailing quiet regions. Background noise and microphone gain can hide or create apparent pauses. Level variation describes recorded signal dynamics, not pitch, emotion or confidence.</p>
  </section>;
}

import type { GrammarResult } from "./aiCoach";
import type { Take } from "./focusMetrics";
import { compareTakes, selectFocus } from "./focusMetrics";
import "./academy.css";

export function FocusedCoach({take, grammar, previous, busy, onRetry}:{take:Take;grammar:GrammarResult|null;previous:Take|null;busy:boolean;onRetry:()=>void}) {
  const focus=selectFocus(take,grammar);
  const rows=previous?compareTakes(previous,take):[];
  return <section className="oa-report" aria-labelledby="focus-coach-title">
    <h2 id="focus-coach-title">Your next improvement</h2>
    <div className="oa-inset">
      <h3>{focus.title}</h3>
      <p>{focus.evidence}</p>
      <p className="oa-positive">{focus.task}</p>
      {take.metrics.source==="voice" && <button type="button" className="oa-primary" disabled={busy} onClick={onRetry}>Repeat this practice &amp; compare</button>}
      {take.metrics.source==="voice" && <p className="oa-muted">Save your recording first if you want to keep it. The comparison retains metrics for the previous take in this tab, not the recording.</p>}
    </div>
    {previous && <div className="oa-inset"><h3>Previous take vs this take</h3>
      {rows.length ? <table className="oa-comparison"><thead><tr><th scope="col">Measure</th><th scope="col">Before</th><th scope="col">Now</th></tr></thead><tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th><td>{row.before}</td><td>{row.after}</td></tr>)}</tbody></table> : <p>Not enough comparable measurements. Repeat with the same recognition mode and a sufficiently long sample, or use a reference passage.</p>}
      <p className="oa-muted">Numbers describe the reviewed transcript and audio. They do not measure confidence, accent, appearance, or overall speaking quality. Listen back for context.</p>
    </div>}
    <p className="oa-muted">Rule-based coaching uses available evidence. It does not evaluate meaning, audience reaction or every language error.</p>
  </section>;
}

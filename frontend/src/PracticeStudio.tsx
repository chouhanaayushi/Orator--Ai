import { useEffect, useState } from "react";
import { PRACTICE_MODES } from "./speechStructure";
import type { PracticeKind } from "./speechStructure";
import "./speechStudio.css";

type Props = {
  busy: boolean;
  onApply: (topic: string, targetSeconds: number) => boolean;
};
const kinds: PracticeKind[] = ["impromptu", "interview", "audience", "debate", "readaloud"];

export default function PracticeStudio({ busy, onApply }: Props) {
  const [kind, setKind] = useState<PracticeKind>("impromptu");

  const [side, setSide] = useState<"support" | "oppose">("support");
  const [index, setIndex] = useState(0);
  const [followup, setFollowup] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  const config = PRACTICE_MODES[kind];
  const [remaining, setRemaining] = useState(config.prep);
  const [ready, setReady] = useState(false);
  const prompt = config.prompts[index];

  const debate = kind === "debate" ? prompt.debate : undefined;
  const stance = side === "support" ? "FOR" : "AGAINST";
  const question = debate
    ? prompt.question + " | Position: " + stance + (followup ? " | Challenge: " + debate[side] : "")
    : followup && prompt.followup ? prompt.followup : prompt.question;


  useEffect(() => {
    if (deadline === null) return;
    const update = () => {
      const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0) { setDeadline(null); setReady(true); }
    };
    update();
    const id = window.setInterval(update, 150);
    return () => window.clearInterval(id);
  }, [deadline]);

  function resetPrep(seconds: number) {
    setDeadline(null); setRemaining(seconds); setReady(false);
  }
  function changeKind(next: PracticeKind) {
    if (next === kind) return;
    setKind(next); setIndex(0); setFollowup(false); resetPrep(PRACTICE_MODES[next].prep);
  }
  function apply() {
    if (onApply(config.title + " — " + question, config.target)) resetPrep(config.prep);
  }

  return <section className="os-panel" aria-labelledby="studio-heading">
    <div className="os-heading">
      <div><h2 id="studio-heading">Speaking studio</h2><p>Choose a practice format, prepare, then record your answer.</p></div>
    </div>
    <div className="os-tabs" role="group" aria-label="Practice format">
      {kinds.map(k => <button key={k} type="button" aria-pressed={kind === k} disabled={busy} onClick={() => changeKind(k)}>{PRACTICE_MODES[k].title}</button>)}
    </div>
    <div className="os-studio-grid">
      <div className="os-inset">
        <div className="os-label">Practice prompt</div>

        {debate && <div className="os-tabs">
          <button type="button" disabled={busy} aria-pressed={side === "support"} onClick={() => {setSide("support"); setFollowup(false); resetPrep(config.prep);}}>FOR</button>
          <button type="button" disabled={busy} aria-pressed={side === "oppose"} onClick={() => {setSide("oppose"); setFollowup(false); resetPrep(config.prep);}}>AGAINST</button>
        </div>}
        <h3>{question}</h3>
        <p>{followup ? (debate ? "Acknowledge the opposing argument, rebut it using evidence, and restate your position." : "Answer the follow-up directly, using one specific detail.") : prompt.approach}</p>
        <div className="os-actions">
          <button type="button" disabled={busy} onClick={() => { setIndex((index + 1) % config.prompts.length); setFollowup(false); resetPrep(config.prep); }}>Next prompt</button>
          {(prompt.followup || debate) && <button type="button" disabled={busy} onClick={() => { setFollowup(!followup); resetPrep(config.prep); }}>{debate ? (followup ? "Opening argument" : "Counterargument") : (followup ? "Original question" : "Follow-up question")}</button>}
        </div>
      </div>
      <div className="os-inset os-timer">
        <div className="os-label">Preparation timer</div>
        <strong className="os-time">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</strong>
        <progress value={remaining} max={config.prep} aria-label="Preparation time remaining"/>
        <div className="os-actions">
          <button type="button" disabled={busy || deadline !== null} onClick={() => { setReady(false); setRemaining(config.prep); setDeadline(Date.now() + config.prep * 1000); }}>Start prep</button>
          <button type="button" disabled={busy} onClick={() => resetPrep(config.prep)}>Reset</button>
        </div>
        {ready && <p role="status" className="os-positive">Preparation complete. Ready to speak?</p>}
        <p>Suggested answer: {config.target} seconds. With cloud recognition, practise in 25-second sections.</p>
      </div>
    </div>
    <div className="os-actions">
      <button type="button" className="os-primary" disabled={busy} onClick={apply}>Use prompt &amp; open Voice Practice</button>
    </div>
    <p className="os-note">Prompts and follow-ups are curated practice exercises, not a live interviewer. The recording starts only when you choose Start recording.</p>
  </section>;
}

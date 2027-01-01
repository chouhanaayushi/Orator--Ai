
import { PRACTICE_MODES } from "./speechStructure";
import "./speechStudio.css";

function words(text: string): string[] {
  return text.toLowerCase().replace(/\u2019/g, "'").match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) ?? [];
}

export default function ReadAloudReview({topic, text}: {topic: string; text: string}) {
  const config = PRACTICE_MODES.readaloud;
  const passage = config.prompts.find(p => topic === config.title + " \u2014 " + p.question);
  if (!passage) return null;

  const a = words(passage.question);
  const b = words(text);

  if (b.length > 1000) return <section className="os-panel">Transcript is too long for passage comparison.</section>;

  const dp = Array.from({length: a.length + 1}, () => Array<number>(b.length + 1).fill(0));

  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i-1][j] + 1,
        dp[i][j-1] + 1,
        dp[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1)
      );
    }
  }

  let i = a.length;
  let j = b.length;
  let matched = 0;
  const missing: string[] = [];
  const changed: string[] = [];
  const extra: string[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i-1] === b[j-1]) {
      matched++;
      i--; j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i-1][j-1] + 1) {
      changed.unshift(a[i-1] + " -> " + b[j-1]);
      i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i-1][j] + 1) {
      missing.unshift(a[i-1]);
      i--;
    } else {
      extra.unshift(b[j-1]);
      j--;
    }
  }

  return <section className="os-panel">
    <h2>Read-aloud report</h2>
    <p>Reference words matched: <strong>{(100 * matched / a.length).toFixed(1)}%</strong></p>
    <progress value={matched} max={a.length} style={{width:"100%"}}/>
    <p>Matched words: {matched} / {a.length}</p>
    <p>Missing ({missing.length}): {missing.join(", ") || "None"}</p>
    <p>Changed ({changed.length}): {changed.join(", ") || "None"}</p>
    <p>Extra ({extra.length}): {extra.join(", ") || "None"}</p>
    <h3>Reference passage</h3>
    <p>{passage.question}</p>
    <p className="os-note">Based on your reviewed transcript. Recognition errors can affect this comparison. This is not a phoneme-level pronunciation or accent score.</p>
  </section>;
}

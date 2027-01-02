import type { PracticeMetrics } from "./practiceCoach";
import type { GrammarResult } from "./aiCoach";
import type { DeliveryAnalysis } from "./deliveryAnalysis";
import type { WordReview } from "./academyReview";

export type Take = { metrics: PracticeMetrics; model: string | null; reference: WordReview | null; delivery: DeliveryAnalysis | null };
export type Focus = { title: string; evidence: string; task: string };
const adequate = (m: PracticeMetrics) => m.source === "voice" && m.total_words >= 20 && (m.duration_seconds ?? 0) >= 15 && m.words_per_minute !== null && Number.isFinite(m.words_per_minute);
export function selectFocus(take: Take, grammar: GrammarResult | null): Focus {
  const m = take.metrics;
  const issue = grammar?.issues.find(i => i.text.trim() && i.suggestions.some(s => s.trim() && s !== i.text));
  if (take.reference && (take.reference.missing.length || take.reference.changed.length)) {
    const words = [...take.reference.missing, ...take.reference.changed.map(s => s.split(" → ")[0])].slice(0, 5);
    return {title:"Reference word rehearsal", evidence:"Words to review: " + words.join(", ") + ". These are transcript differences, not confirmed pronunciation mistakes.", task:"Listen to the reference, listen to your own recording, then read the same passage again at a comfortable pace."};
  }
  if (issue) return {title:"Grammar repair", evidence:issue.text + " → " + (issue.suggestions.find(s => s.trim() && s !== issue.text) ?? ""), task:"Check the suggestion against your meaning. Practise the corrected pattern in two new sentences, then repeat your original answer."};
  if (m.source === "text") return {title:"Message clarity", evidence:"This is a text draft, so delivery is not measured.", task:"Read the draft aloud, give one concrete example and finish with a short takeaway."};
  if (m.total_fillers > 0) return {title:"Pause instead of fillers", evidence:m.total_fillers + " tracked filler matches: " + Object.entries(m.filler_words).map(([w,n]) => w + " × " + n).join(", "), task:"Repeat the same topic. Where you need time to think, try a brief silent pause instead of an unnecessary filler."};
  if (!adequate(m) && !take.reference) return {title:"Collect a longer sample", evidence:"The sample is too short for dependable overall pace feedback.", task:"Record a 20–25 second answer with at least 20 words. Give one point, an example and a closing."};
  if (adequate(m) && (m.words_per_minute! > 160 || m.words_per_minute! < 100)) return {title:"Explore a comfortable pace", evidence:"Estimated " + m.words_per_minute!.toFixed(1) + " words/minute; include pauses when comparing recordings.", task:"Repeat the same answer and experiment with pausing between ideas. Choose the delivery that makes your message easiest to follow."};
  if (take.reference) return {title:"Stress and clarity", evidence:"The reviewed words matched the passage. That does not verify every sound or stress pattern.", task:"Listen to the reference and repeat it, emphasizing one important word in each phrase."};
  if (take.delivery?.usable && take.delivery.intervals.length > 0) return {title:"Purposeful pauses", evidence:take.delivery.intervals.length + " possible internal quiet intervals were detected.", task:"Listen back to the highlighted intervals; experiment with a pause just after your main point."};
  return {title:"Strengthen your message", evidence:"The available checks did not identify a higher-priority drill. They do not assess all speaking skills.", task:"Repeat the topic with a clear opening, one relevant example, and a memorable takeaway."};
}
export type TakeRow = { label: string; before: string; after: string };
export function compareTakes(previous: Take, current: Take): TakeRow[] {
  const a=previous.metrics,b=current.metrics;
  if (a.source !== "voice" || b.source !== "voice" || previous.model !== current.model) return [];
  const rows: TakeRow[] = [];
  if (adequate(a) && adequate(b)) {
    rows.push({label:"Estimated pace (WPM)",before:a.words_per_minute!.toFixed(1),after:b.words_per_minute!.toFixed(1)});
    rows.push({label:"Tracked fillers per 100 words",before:(100*a.total_fillers/a.total_words).toFixed(1),after:(100*b.total_fillers/b.total_words).toFixed(1)});
  }
  if (previous.reference && current.reference && previous.reference.referenceCount===current.reference.referenceCount) rows.push({label:"Reference words matched",before:previous.reference.matched+"/"+previous.reference.referenceCount,after:current.reference.matched+"/"+current.reference.referenceCount});
  if (previous.delivery?.usable && current.delivery?.usable) rows.push({label:"Possible quiet intervals",before:String(previous.delivery.intervals.length),after:String(current.delivery.intervals.length)});
  return rows;
}

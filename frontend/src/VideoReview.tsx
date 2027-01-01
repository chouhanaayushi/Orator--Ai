import type { CSSProperties, RefObject } from "react";

export type VideoMark = { seconds: number; label: string };
export const VIDEO_REVIEW_ITEMS = [
  "I addressed the intended audience or camera during key points.",
  "I used gestures when they helped explain the message.",
  "I paused intentionally to help listeners follow important ideas.",
  "My opening and closing made the message clear.",
  "I checked whether my example or story connected to the main point."
] as const;
const CUES = ["Opening", "Audience connection", "Gesture", "Emphasis or pause", "Closing"];
const panel: CSSProperties = { background: "#101c2e", border: "1px solid #354761", borderRadius: 12, padding: 14, marginTop: 16 };
const btn: CSSProperties = { background: "#334155", color: "#f8fafc", border: 0, borderRadius: 8, padding: "10px 12px", fontWeight: 600, cursor: "pointer" };
const small: CSSProperties = { color: "#b4c4dd", fontSize: 14, lineHeight: 1.5 };

export function VideoReview({url, mime, player, marks, checks, onMark, onRemove, onToggle, onSeek, reportOnly = false, busy = false}: {
  url: string; mime: string; player: RefObject<HTMLVideoElement | null>; marks: VideoMark[]; checks: string[];
  onMark: (mark: VideoMark) => void; onRemove: (index: number) => void; onToggle: (item: string, checked: boolean) => void;
  onSeek: (seconds: number) => void; reportOnly?: boolean; busy?: boolean;
}) {
  if (!url) return null;
  return <section style={panel} aria-label="Video self review">
    <h3 style={{marginTop: 0}}>Video review</h3>
    <p style={small}>Video stays on this device until you intentionally save it. This review uses your own observations, not automated gesture, gaze, appearance or confidence scores.</p>
    {!reportOnly && <>
      <video ref={player} src={url} controls playsInline preload="metadata" style={{display:"block", width:"100%", maxHeight:380, background:"#080f1d", borderRadius:10}} />
      <a className="orator-download" href={url} download={"orator-video."+(mime.includes("mp4")?"mp4":"webm")}>Save video</a>
      <h4>Mark useful moments</h4>
      <p style={small}>Play or seek the video and select a cue to mark that time.</p>
      <div style={{display:"flex", flexWrap:"wrap", gap:8}}>{CUES.map(label => <button type="button" key={label} style={btn} disabled={busy || marks.length >= 30} onClick={()=>{
        const t = player.current?.currentTime;
        if (typeof t === "number" && Number.isFinite(t)) onMark({seconds: Math.round(t*10)/10, label});
      }}>{label}</button>)}</div>
    </>}
    {marks.length > 0 && <div><h4>Review timestamps</h4><ul style={{paddingLeft:20}}>{marks.map((mark,i)=><li key={i} style={{marginBottom:8}}><button disabled={busy} style={btn} onClick={()=>onSeek(mark.seconds)}>{mark.seconds.toFixed(1)} s · {mark.label}</button>{!reportOnly && <button disabled={busy} aria-label={"Remove " + mark.label + " timestamp"} onClick={()=>onRemove(i)} style={{...btn,background:"transparent",marginLeft:6}}>×</button>}</li>)}</ul></div>}
    <h4>Non-verbal self-review</h4>
    <div style={{display:"grid",gap:10}}>{VIDEO_REVIEW_ITEMS.map(item=><label key={item} style={{display:"flex",alignItems:"flex-start",gap:8,lineHeight:1.5}}><input type="checkbox" disabled={busy || reportOnly} checked={checks.includes(item)} onChange={e=>onToggle(item,e.target.checked)} />{item}</label>)}</div>
    <p style={small}>Pick one unchecked item and rehearse the same message again. Review marks and checklist are available in the current report and PDF; the video itself is not embedded in the PDF.</p>
  </section>;
}

import type {Lesson} from "./academyData";
import {compareReference} from "./academyReview";
import "./academy.css";
import {ReferenceReplay} from "./ReferenceReplay";
export function AcademySession({lesson,text,reviewed,visible,checks,onToggle}:{lesson:Lesson;text:string;reviewed:boolean;visible:boolean;checks:string[];onToggle:(item:string,checked:boolean)=>void}){
 const c=lesson.reference&&reviewed?compareReference(lesson.reference,text):null;
 return <section className="oa-report"><h2>Lesson practice review</h2><p><strong>{lesson.title}</strong></p><p>{lesson.concept}</p>
 {c&&<div className="oa-inset"><h3>Reference word comparison</h3><strong>{c.matched}/{c.referenceCount} reference words matched</strong><p>Missing: {c.missing.join(", ")||"None"}</p><p>Changed: {c.changed.join(", ")||"None"}</p><p>Extra: {c.extra.join(", ")||"None"}</p><small className="oa-muted">Based on the reviewed transcript, not a phoneme-level pronunciation or accent score.</small></div>}
 {c&&lesson.reference&&<ReferenceReplay reference={lesson.reference} review={c} visible={visible}/>}
 <h3>Reflect on the practice</h3>{lesson.checklist.map(s=><p key={s}><label><input type="checkbox" checked={checks.includes(s)} onChange={e=>onToggle(s,e.target.checked)}/> {s}</label></p>)}<p>Repeat the same prompt and focus on one item. Compare similar recordings using the voice report.</p></section>;
}

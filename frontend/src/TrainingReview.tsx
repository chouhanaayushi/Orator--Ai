import {useEffect,useRef,useState} from "react";
import type {PracticeMetrics} from "./practiceCoach";
import {ARENAS,nextQuestion} from "./trainingData";
import type {Arena,Day} from "./trainingData";
import "./academy.css";

export function ArenaReview({arena,metrics,text,visible,busy,onAdvance}:{arena:Arena;metrics:PracticeMetrics;text:string;visible:boolean;busy:boolean;onAdvance:(question:string)=>void}){
 const next=arena.round<3?nextQuestion(arena,text,metrics.total_words):null;
 const rows=[...arena.answers,{question:arena.question,words:metrics.total_words,duration:metrics.duration_seconds,fillers:metrics.total_fillers}];
 const job=useRef<SpeechSynthesisUtterance|null>(null),[notice,setNotice]=useState("");
 function stop(){if(job.current&&window.speechSynthesis){window.speechSynthesis.cancel();job.current=null;}}
 useEffect(()=>{if(!visible)stop();return()=>stop();},[visible,arena.round]);
 function listen(){
  if(!next||!window.speechSynthesis||typeof SpeechSynthesisUtterance==="undefined"){setNotice("Speech playback is unavailable.");return;}
  const engine=window.speechSynthesis,voice=engine.getVoices().find(v=>v.localService&&/^en(?:-|$)/i.test(v.lang));
  if(!voice){setNotice("No local English voice is available. Read the question instead.");return;}
  stop();const u=new SpeechSynthesisUtterance(next);u.voice=voice;u.lang=voice.lang;job.current=u;u.onend=()=>{if(job.current===u)job.current=null;};u.onerror=()=>{if(job.current===u){job.current=null;setNotice("Speech playback failed.");}};engine.speak(u);setNotice("");
 }
 return <section className="oa-report"><h2>{ARENAS[arena.kind].title}: round {arena.round}/3</h2><p>{arena.question}</p>
 {next?<div className="oa-inset"><h3>Follow-up question</h3><p>{next}</p><div className="oa-actions"><button type="button" onClick={listen}>Listen to host</button><button type="button" onClick={stop}>Stop audio</button><button type="button" className="oa-primary" disabled={busy} onClick={()=>{stop();onAdvance(next);}}>Prepare next round</button></div>{notice&&<p role="status">{notice}</p>}<small className="oa-muted">Review or save this recording first. The next round starts only when you choose to record.</small></div>:<p className="oa-positive">All three rounds reviewed. Reflect on which answer was clearest and choose one skill to practise again.</p>}
 <div className="oa-inset"><h3>Round summary</h3>{rows.map((r,i)=><p key={i}><strong>Round {i+1}:</strong> {r.words} words · {r.duration===null?"Duration not measured":r.duration.toFixed(1)+" s"} · {r.fillers} tracked filler matches</p>)}</div>
 <p className="oa-muted">The host uses rules and transcript cues, not a live generative model. Counts describe each recording, not its quality.</p></section>
}
export function DayReview({day,metrics,reviewed,complete,onComplete}:{day:Day;metrics:PracticeMetrics;reviewed:boolean;complete:boolean;onComplete:()=>void}){
 const eligible=metrics.source==="voice"&&reviewed&&metrics.total_words>=20&&(metrics.duration_seconds??0)>=15;
 return <section className="oa-report"><h2>Day {day.id}: {day.skill}</h2><p>{day.goal}</p>{complete?<p className="oa-positive">Practice day completed.</p>:<><p>{eligible?"Review your recording and choose one improvement before completing this task.":"Record and review at least 15 seconds and 20 words to complete this task."}</p><button type="button" className="oa-primary" disabled={!eligible} onClick={onComplete}>Mark practice day complete</button></>}<p className="oa-muted">Completing a task records practice, not a certified skill rating.</p></section>;
}

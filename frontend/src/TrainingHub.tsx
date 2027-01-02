import {useEffect,useRef,useState} from "react";
import type {FormEvent} from "react";
import {ARENAS,DAYS,SEED_NOTES,nextDay,courseRecommendation} from "./trainingData";
import type {ArenaKind,Day,NotebookCard} from "./trainingData";
import type {PracticeSession} from "./progressData";
import "./academy.css";

const KEY="orator_notes_v2";
function loadNotes():NotebookCard[]{
 try{const parsed:unknown=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(parsed)?parsed.filter((n):n is NotebookCard=>!!n&&typeof n==="object"&&typeof n.id==="string"&&typeof n.word==="string"&&typeof n.meaning==="string"&&typeof n.example==="string").slice(0,300):[];}catch{return [];}
}
export function TrainingHub({completed,history,visible,busy,onDay,onArena,onNote}:{completed:number[];history:PracticeSession[];visible:boolean;busy:boolean;onDay:(day:Day,video:boolean)=>boolean;onArena:(kind:ArenaKind,video:boolean)=>boolean;onNote:(word:string,example:string)=>boolean}){
 const [tab,setTab]=useState<"course"|"arena"|"notes">("course");
 const [kind,setKind]=useState<ArenaKind>("podcast"),[video,setVideo]=useState(false);
 const [selectedDay,setSelectedDay]=useState<number|null>(null);
 const [notes,setNotes]=useState<NotebookCard[]>(loadNotes);
 const [search,setSearch]=useState(""),[word,setWord]=useState(""),[meaning,setMeaning]=useState(""),[example,setExample]=useState(""),[editing,setEditing]=useState<string|null>(null);
 const [revealed,setRevealed]=useState<string[]>([]),[notice,setNotice]=useState("");
 const utterance=useRef<SpeechSynthesisUtterance|null>(null);
 const day=DAYS.find(d=>d.id===selectedDay)??nextDay(completed)??DAYS[89];
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(notes));}catch{setNotice("Notebook changes could not be saved in this browser.");}},[notes]);
 function stop(){if(utterance.current&&window.speechSynthesis){window.speechSynthesis.cancel();utterance.current=null;}}
 useEffect(()=>{if(!visible)stop();return()=>stop();},[visible,tab]);
 function listen(text:string){
  if(!window.speechSynthesis||typeof SpeechSynthesisUtterance==="undefined"){setNotice("Reference speech is not available.");return;}
  const engine=window.speechSynthesis,voice=engine.getVoices().find(v=>v.localService&&/^en(?:-|$)/i.test(v.lang));
  if(!voice){setNotice("No local English voice is available. Read the prompt instead.");return;}
  stop();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;utterance.current=u;u.onend=()=>{if(utterance.current===u)utterance.current=null;};u.onerror=()=>{if(utterance.current===u){utterance.current=null;setNotice("Speech playback could not finish.");}};engine.speak(u);setNotice("");
 }
 function save(e:FormEvent){e.preventDefault();if(!word.trim()||!meaning.trim()||!example.trim())return;
  if(!editing&&notes.length>=300){setNotice("Notebook is full. Remove an existing card first.");return;}
  const newCard={id:editing??crypto.randomUUID(),word:word.trim(),meaning:meaning.trim(),example:example.trim(),personal:true};
  setNotes(prev=>editing?prev.map(n=>n.id===editing?newCard:n):[newCard,...prev]);setWord("");setMeaning("");setExample("");setEditing(null);
 }
 const shown=[...notes,...SEED_NOTES].filter(n=>(n.word+" "+n.meaning+" "+n.example).toLowerCase().includes(search.trim().toLowerCase()));
 return <div className="oa-academy"><section className="oa-hero"><div><h1>Personal training</h1><p>Choose a programme, rehearse in rounds, or revise vocabulary.</p></div></section>
 <div className="oa-tabs" role="group" aria-label="Training sections">{([["course","90-day course"],["arena","Speaking arena"],["notes","Vocabulary notebook"]] as const).map(([id,label])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>{setTab(id);setNotice("");}}>{label}</button>)}</div>
 {tab==="course"&&<><section className="oa-section"><h2>90-day speaking programme</h2><strong>{completed.length}/90 practice days completed</strong><progress value={completed.length} max={90} style={{width:"100%"}}/><p>{courseRecommendation(history)}</p><p className="oa-muted">Progress is stored in this browser. Move at your own pace; a day means a practice task, not a deadline. Completing a task does not certify a speaking level.</p></section>
 <section className="oa-section"><h2>Day {day.id}: {day.skill}</h2><p>{day.stage} · {day.seconds} seconds suggested</p><p>{day.goal}</p><div className="oa-inset"><strong>Today's prompt</strong><p>{day.prompt}</p></div>
 <label><input type="checkbox" checked={video} onChange={e=>setVideo(e.target.checked)}/> Use camera</label>
 <div className="oa-actions"><button type="button" className="oa-primary" disabled={busy} onClick={()=>{stop();onDay(day,video);}}>{completed.includes(day.id)?"Practise again":"Start day practice"}</button>{selectedDay!==null&&<button type="button" onClick={()=>setSelectedDay(null)}>Next incomplete day</button>}</div><p className="oa-muted">Review a voice recording to mark the task complete. For cloud mode, practise in short sections.</p></section>
 <section className="oa-section"><h3>Course curriculum</h3>{[0,1,2].map(stage=><div key={stage} className="oa-inset"><h3>{DAYS[stage*30].stage}</h3><div className="oa-daygrid">{DAYS.slice(stage*30,stage*30+30).map(d=><button title={d.skill} aria-label={"Day "+d.id+": "+d.skill+(completed.includes(d.id)?", completed":"")} key={d.id} type="button" aria-pressed={d.id===day.id} onClick={()=>{setSelectedDay(d.id);}}>{d.id}{completed.includes(d.id)?" ✓":""}</button>)}</div></div>)}</section></>}
 {tab==="arena"&&<section className="oa-section"><h2>Interactive speaking arena</h2><p>Three practice rounds with a response-based follow-up and closing question.</p><div className="oa-lessons">{(Object.keys(ARENAS) as ArenaKind[]).map(k=><button key={k} type="button" className="oa-lesson" aria-pressed={k===kind} onClick={()=>{stop();setKind(k);}}><strong>{ARENAS[k].title}</strong><span>{ARENAS[k].description}</span></button>)}</div><div className="oa-inset"><h3>Opening question</h3><p>{ARENAS[kind].opening}</p><div className="oa-actions"><button type="button" onClick={()=>listen(ARENAS[kind].opening)}>Listen to host</button><button type="button" onClick={stop}>Stop audio</button></div><label><input type="checkbox" checked={video} onChange={e=>setVideo(e.target.checked)}/> Use camera</label><div className="oa-actions"><button type="button" className="oa-primary" disabled={busy} onClick={()=>{stop();onArena(kind,video);}}>Start round 1</button></div></div><p className="oa-muted">Follow-up questions use simple text cues from your reviewed transcript. This is a simulated interview, not a live person or generative AI conversation.</p></section>}
 {tab==="notes"&&<section className="oa-section"><h2>Vocabulary notebook</h2><p>Original English examples, Hindi meanings and your own study notes.</p><label>Search words or phrases<input className="oa-field" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search notebook"/></label>
 <form className="oa-inset" onSubmit={save}><h3>{editing?"Edit your note":"Add your own note"}</h3><label>Word or phrase<input className="oa-field" required maxLength={80} value={word} onChange={e=>setWord(e.target.value)}/></label><label>Meaning<input className="oa-field" required maxLength={180} value={meaning} onChange={e=>setMeaning(e.target.value)}/></label><label>Example sentence<textarea className="oa-field" required rows={2} maxLength={250} value={example} onChange={e=>setExample(e.target.value)}/></label><div className="oa-actions"><button type="submit" className="oa-primary">Save note</button>{editing&&<button type="button" onClick={()=>{setEditing(null);setWord("");setMeaning("");setExample("");}}>Cancel</button>}</div><p className="oa-muted">Personal notes stay in this browser. Avoid entering private information. Only the words you explicitly practise enter the existing speech analysis workflow.</p></form>
 {shown.length===0&&<p>No matching cards.</p>}{shown.map(n=><article className="oa-inset" key={n.id}><h3>{n.word}</h3>{revealed.includes(n.id)&&<><p>{n.meaning}</p><p>{n.example}</p></>}<div className="oa-actions"><button type="button" onClick={()=>setRevealed(prev=>prev.includes(n.id)?prev.filter(id=>id!==n.id):[...prev,n.id])}>{revealed.includes(n.id)?"Hide meaning":"Reveal meaning"}</button><button type="button" onClick={()=>listen(n.word)}>Listen</button><button type="button" disabled={busy} onClick={()=>{stop();onNote(n.word,n.example);}}>Practise word</button>{n.personal&&<><button type="button" onClick={()=>{setEditing(n.id);setWord(n.word);setMeaning(n.meaning);setExample(n.example);}}>Edit</button><button type="button" onClick={()=>{if(window.confirm("Delete this personal note?")){setNotes(prev=>prev.filter(x=>x.id!==n.id));if(editing===n.id){setEditing(null);setWord("");setMeaning("");setExample("");}}}}>Delete</button></>}</div></article>)}</section>}
 {notice&&<p role="status" className="oa-warn">{notice}</p>}
 </div>;
}

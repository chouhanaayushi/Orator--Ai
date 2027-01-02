import {useEffect,useRef,useState} from "react";
import type {WordReview} from "./academyReview";
export function ReferenceReplay({reference,review,visible}:{reference:string;review:WordReview;visible:boolean}) {
  const job=useRef<SpeechSynthesisUtterance|null>(null);
  const [slow,setSlow]=useState(false),[notice,setNotice]=useState("");
  const candidates=[...new Set([...review.missing,...review.changed.map(s=>s.split(" → ")[0])])].slice(0,12);
  function stop(){if(job.current&&window.speechSynthesis){window.speechSynthesis.cancel();job.current=null;}}
  useEffect(()=>{if(!visible)stop();return()=>stop();},[visible]);
  useEffect(()=>()=>stop(),[reference,review.missing.join("|"),review.changed.join("|")]);
  function play(words:string){
    if(!visible||!window.speechSynthesis||typeof SpeechSynthesisUtterance==="undefined"){setNotice("Reference audio is unavailable here.");return;}
    const engine=window.speechSynthesis;
    const voice=engine.getVoices().find(v=>v.localService&&/^en(?:-|$)/i.test(v.lang));
    if(!voice){setNotice("No local English narration voice is available on this device. Use the written reference.");return;}
    stop();const u=new SpeechSynthesisUtterance(words);u.voice=voice;u.lang=voice.lang;u.rate=slow?0.75:1;
    job.current=u;u.onend=()=>{if(job.current===u)job.current=null;};u.onerror=()=>{if(job.current===u){job.current=null;setNotice("Reference playback failed. Use the written passage.");}};
    setNotice("");engine.speak(u);
  }
  return <div className="oa-inset"><h3>Listen and rehearse</h3><p>{reference}</p>
    <div className="oa-actions"><button type="button" onClick={()=>play(reference)}>Listen to passage</button><button type="button" onClick={stop}>Stop</button><label><input type="checkbox" checked={slow} onChange={e=>setSlow(e.target.checked)}/> Slower</label></div>
    {candidates.length>0?<><p>Transcript differences to listen for:</p><div className="oa-actions">{candidates.map(word=><button key={word} type="button" onClick={()=>play(word)}>{word} · listen</button>)}</div></>:<p>All reference words were matched. Practise phrase stress and rhythm next.</p>}
    {notice&&<p role="status">{notice}</p>}<p className="oa-muted">Local reference voices are examples, not accent standards. Compare these words with your actual recording. Recognition mismatches alone cannot identify mispronounced sounds.</p>
  </div>;
}

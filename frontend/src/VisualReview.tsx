import {useEffect,useRef,useState} from "react";
import type {VisualReport} from "./poseMetrics";
import {analyzeVisual} from "./videoMotionAnalysis";
import "./academy.css";
export function VisualReview({url="",duration=null,report,onReport,onSeek,disabled=false,reportOnly=false,visible=true}:{url?:string;duration?:number|null;report:VisualReport|null;onReport?:(r:VisualReport|null)=>void;onSeek:(t:number)=>void;disabled?:boolean;reportOnly?:boolean;visible?:boolean}){
 const job=useRef<AbortController|null>(null);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState("");
 function cancel(){job.current?.abort();job.current=null;setBusy(false);setStatus("Review cancelled. Video remains available.");}
 useEffect(()=>{if(!visible&&job.current)cancel();},[visible]);
 useEffect(()=>()=>{job.current?.abort();job.current=null;},[]);
 async function start(){if(busy||!onReport||!url||disabled)return;const controller=new AbortController();job.current=controller;setBusy(true);setStatus("Preparing local video…");onReport(null);
  try{const r=await analyzeVisual(url,duration,controller.signal,s=>{if(job.current===controller)setStatus(s);});if(job.current===controller){onReport(r);setStatus("Review complete.");}}
  catch(err){if(job.current===controller)setStatus(err instanceof Error?err.message+" Use video self-review if the model is unavailable.":"Review unavailable. Use video self-review.");}
  finally{if(job.current===controller){job.current=null;setBusy(false);}}
 }
 if(reportOnly&&!report)return null;
 return <section className="oa-report"><h2>Movement review <small className="oa-muted">Experimental</small></h2><p className="oa-muted">Optional model downloads from Google and jsDelivr. Orator processes video frames on your device, without uploading the video. Record only yourself. The model samples frames rather than tracking every moment.</p>
 {!reportOnly&&<div className="oa-actions"><button className="oa-primary" disabled={disabled||busy} onClick={start}>{report?"Review again":"Run local movement review"}</button>{busy&&<button onClick={cancel}>Cancel</button>}{status&&<p role="status">{status}</p>}</div>}
 {report&&<><div className="oa-inset"><p>Upper-body landmarks detected: <strong>{report.tracked}/{report.samples}</strong> sampled frames</p><p>At least one wrist detected: <strong>{report.wristFrames}/{report.samples}</strong> frames</p><p>Movement cues: <strong>{report.comparablePairs?report.motionTimes.length+" of "+report.comparablePairs+" comparable frame pairs":"Not measured"}</strong></p></div>
 {!!report.motionTimes.length&&<div><h3>Review motion moments</h3>{report.motionTimes.slice(0,12).map((t,i)=><button key={i} onClick={()=>onSeek(t)}>{t.toFixed(1)} s</button>)}</div>}
 {!!report.notTrackedTimes.length&&<div><h3>Frames not reliably tracked</h3>{report.notTrackedTimes.map((t,i)=><button key={i} onClick={()=>onSeek(t)}>{t.toFixed(1)} s</button>)}</div>}
 <p>Use the video to decide whether the movement supported your words. A stationary moment may be appropriate, and visibility can depend on camera framing, light, motion or model errors. These measurements do not rate appearance, gesture quality, eye contact or confidence.</p></>}
 </section>;
}

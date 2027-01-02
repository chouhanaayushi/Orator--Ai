import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { measureAudio, prepareRecognitionAudio } from "./voiceInput";
import { transcribeCloud, confirmCloudUpload } from "./cloudRecognition";
import VirtualStage from "./VirtualStage";
import { LONG_RATE, openLongSession, listLongSections, saveLongSection, saveLongReview,
  clearLongSession, readLongAudio, sectionWav, wavSamples, longMetrics, wavHeader } from "./longSessionStore";
import type { LongSection } from "./longSessionStore";

const panel: CSSProperties = {background:"#17253c",border:"1px solid #354761",borderRadius:14,padding:18,marginTop:16};
const btn: CSSProperties = {background:"#0f766e",border:0,color:"white",borderRadius:8,fontWeight:600,padding:"12px 16px",cursor:"pointer"};
const field: CSSProperties = {background:"#0f172a",color:"#f8fafc",border:"1px solid #64748b",borderRadius:8,padding:10,width:"100%",boxSizing:"border-box"};
const sub: CSSProperties = {color:"#b4c4dd",fontSize:14,lineHeight:1.6};
const row: CSSProperties = {display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"};
type Phase = "loading" | "idle" | "starting" | "recording" | "saving" | "processing" | "exporting";
const format = (seconds: number) => {
  const t = Math.floor(seconds);
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,"0")).join(":");
};
function errorText(e: unknown) {return e instanceof Error ? e.message : String(e);}
function download(data: Blob, name: string) {
  const url=URL.createObjectURL(data);
  const a=document.createElement("a"); a.href=url; a.download=name; a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function transcribeLocal(worker: Worker, pcm: Float32Array): Promise<string> {
  return new Promise((resolve,reject)=>{
    const timeout=window.setTimeout(()=>finish(new Error("On-device Whisper timed out. Retry or review this section manually.")),240000);
    function finish(error: Error | null, text="") {
      window.clearTimeout(timeout); worker.onmessage=null; worker.onerror=null;
      if(error) reject(error); else resolve(text);
    }
    worker.onmessage=({data}) => {
      if(typeof data?.text==="string" && data.text.trim()) finish(null,data.text.trim());
      else finish(new Error(typeof data?.error==="string" ? data.error : "No speech recognized. Review recording."));
    };
    worker.onerror=()=>finish(new Error("This device could not run Whisper."));
    try {
      const input=prepareRecognitionAudio(pcm,measureAudio(pcm)).slice();
      worker.postMessage({pcm:input,model:"tiny"},[input.buffer]);
    } catch(e) {finish(new Error(errorText(e)));}
  });
}

export default function LongSession({onBusy,disabled,visible}: {onBusy:(b:boolean)=>void;disabled:boolean;visible:boolean}) {
  const [stageOpen,setStageOpen]=useState(false);
  const [phase,setPhase]=useState<Phase>("loading");
  const [sections,setSections]=useState<LongSection[]>([]);
  const [minutes,setMinutes]=useState(60);
  const [message,setMessage]=useState("");
  const [selected,setSelected]=useState(0);
  const [audioUrl,setAudioUrl]=useState("");
  const [draft,setDraft]=useState("");
  const [confirmReview,setConfirmReview]=useState(false);
  const [progress,setProgress]=useState("");
  const [captureTime,setCaptureTime]=useState(0);
  const db=useRef<IDBDatabase|null>(null);
  const alive=useRef(false);
  const captureCleanup=useRef<null|(()=>void)>(null);
  const stopCapture=useRef<null|(()=>void)>(null);
  const pauseBatch=useRef(false);
  const workerRef=useRef<Worker|null>(null);
  const busy=phase!=="idle" && phase!=="loading";
  const locked=busy||disabled||phase==="loading";
  const metrics=longMetrics(sections);
  const section=sections.find(s=>s.index===selected);
  useEffect(()=>{onBusy(busy);return()=>onBusy(false);},[busy,onBusy]);

  useEffect(()=>{
    let active=true;alive.current=true;
    void openLongSession().then(async database=>{
      if(!active){database.close();return;}
      db.current=database;
      const saved=await listLongSections(database);
      if(active){setSections(saved);setSelected(saved[0]?.index??0);setPhase("idle");}
    }).catch(e=>{if(active){setMessage("Storage unavailable: "+errorText(e));setPhase("idle");}});
    return ()=>{
      active=false;alive.current=false;captureCleanup.current?.();
      workerRef.current?.terminate();db.current?.close();db.current=null;
    };
  },[]);
  useEffect(()=>{
    if(phase!=="recording" && phase!=="saving" && phase!=="starting")return;
    const warning=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="Recording is still active.";};
    window.addEventListener("beforeunload",warning);
    return()=>window.removeEventListener("beforeunload",warning);
  },[phase]);
  useEffect(()=>{
    if(!section||!db.current){setAudioUrl("");setDraft("");return;}
    let active=true,url="";
    setAudioUrl("");setDraft(section.text);setConfirmReview(false);
    void readLongAudio(db.current,section.index).then(blob=>{
      if(!active)return;
      url=URL.createObjectURL(blob);setAudioUrl(url);
    }).catch(e=>{if(active)setMessage(errorText(e));});
    return()=>{active=false;if(url)URL.revokeObjectURL(url);};
  },[section]);
  async function refresh() {
    if(!db.current)return;
    const s=await listLongSections(db.current);
    if(alive.current){setSections(s);if(s.length && !s.some(t=>t.index===selected))setSelected(s[0].index);}
  }
  async function start() {
    if(locked||!db.current||sections.length)return;
    if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext||!window.AudioWorkletNode){
      setMessage("Long recording requires a supported Chrome/Edge browser on HTTPS.");return;
    }
    if(!window.confirm("Record only yourself or people who explicitly agree to being recorded. Audio is saved in this browser. Keep this tab open and the screen awake. Continue?"))return;
    setPhase("starting");setMessage("");setProgress("");setCaptureTime(0);
    let stream:MediaStream|undefined,context:AudioContext|undefined;
    try {
      context=new AudioContext({sampleRate:LONG_RATE});
      if(context.sampleRate!==LONG_RATE)throw new Error("This browser does not support 16 kHz capture. Try Chrome or Edge.");
      // Resume while the start button's gesture is still active.
      const resume=context.resume();
      void resume.catch(()=>{});
      const estimate=await navigator.storage?.estimate?.().catch(()=>undefined);
      const needed=minutes*60*LONG_RATE*2;
      if(estimate?.quota!==undefined&&estimate.usage!==undefined&&estimate.quota-estimate.usage<needed+8*1024*1024)
        throw new Error("Not enough estimated browser storage. Choose a shorter session or free up space.");
      // Request microphone explicitly, then open the audio graph.
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      await context.audioWorklet.addModule(import.meta.env.BASE_URL+"orator-long-capture.js");
      await resume;
      if(!alive.current)throw new Error("Recorder closed.");
      const database=db.current;
      if(!database)throw new Error("Storage was closed.");
      const source=context.createMediaStreamSource(stream);
      const node=new AudioWorkletNode(context,"orator-long-capture",{
        numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],
        channelCount:1,channelCountMode:"explicit",
        processorOptions:{maxSamples:minutes*60*LONG_RATE}
      });
      let next=0, saved=0, received=0, closed=false, storageError="",queued=Promise.resolve(),stopTimer=0;
      const cleanup=()=>{
        window.clearTimeout(stopTimer);
        source.disconnect();node.disconnect();node.port.onmessage=null;
        stream?.getTracks().forEach(track=>track.stop());
        if(context?.state!=="closed")void context?.close().catch(()=>{});
        captureCleanup.current=null;stopCapture.current=null;
      };
      captureCleanup.current=cleanup;
      const finish=async (problem="")=>{
        if(closed)return;closed=true;setPhase("saving");
        cleanup();await queued;
        if(!alive.current)return;
        await refresh().catch(e=>{storageError ||= errorText(e);});
        setCaptureTime(saved/LONG_RATE);setPhase("idle");
        const failure=storageError||problem||(received!==saved?"Some audio was not saved.":"");
        setMessage(failure ? "Recording stopped: "+failure+" Previously saved sections are preserved." :
          "Recording saved. Start on-device transcription, or listen to individual sections.");
      };
      const stop=()=>{
        if(closed||stopTimer)return;
        if(alive.current)setPhase("saving");
        node.port.postMessage("stop");
        stopTimer=window.setTimeout(()=>void finish("The final section could not be confirmed."),4000);
      };
      stopCapture.current=stop;
      node.port.onmessage=event=>{
        if(closed)return;
        const data=event.data;
        if(data?.type==="section"&&data.pcm instanceof Int16Array) {
          const pcm=data.pcm as Int16Array;received+=pcm.length;
          const entry:LongSection={index:next++,samples:pcm.length,text:"",state:"pending"};
          const wav=sectionWav(pcm);
          queued=queued.then(async()=>{
            if(storageError)return;
            await saveLongSection(database,entry,wav);saved+=pcm.length;
            if(alive.current){setSections(prev=>[...prev,entry]);setCaptureTime(saved/LONG_RATE);}
          }).catch(e=>{storageError=errorText(e);stop();});
        } else if(data?.type==="done")void finish();
      };
      node.onprocessorerror=()=>void finish("Audio capture stopped unexpectedly.");
      stream.getAudioTracks().forEach(track=>track.addEventListener("ended",stop,{once:true}));
      source.connect(node);node.connect(context.destination);
      setPhase("recording");
    }catch(e){
      stream?.getTracks().forEach(t=>t.stop());
      if(context&&context.state!=="closed")void context.close().catch(()=>{});
      if(alive.current){setMessage(errorText(e));setPhase("idle");}
    }
  }
  async function update(entry:LongSection) {
    if(!db.current)throw new Error("Storage unavailable.");
    await saveLongReview(db.current,entry);
    if(alive.current)setSections(s=>s.map(t=>t.index===entry.index?entry:t));
  }
  async function processAll() {
    if(locked||!db.current||!sections.length)return;
    const list=sections.filter(s=>s.state==="pending"||s.state==="error");
    if(!list.length){setMessage("All sections have drafts. Review them against playback.");return;}
    setPhase("processing");setMessage("");pauseBatch.current=false;
    let worker:Worker|undefined;
    try{
      worker=new Worker(new URL("./speechWorker.ts",import.meta.url),{type:"module"});workerRef.current=worker;
      for(let i=0;i<list.length;i++){
        if(pauseBatch.current||!alive.current)break;
        const part=list[i];setProgress("Transcribing section "+(part.index+1)+" of "+sections.length+"… (first model download can take time)");
        try{
          const pcm=await wavSamples(await readLongAudio(db.current,part.index));
          const quality=measureAudio(pcm);
          if(quality.rms<0.0001||quality.peak<0.0005)throw new Error("Very quiet section. Listen and mark reviewed if silent.");
          const text=await transcribeLocal(worker,pcm);
          if(!alive.current)break;
          await update({...part,text,state:"draft",error:undefined});
        }catch(e){
          if(alive.current){await update({...part,state:"error",error:errorText(e)});setMessage("Paused at section "+(part.index+1)+": "+errorText(e)+" Review it manually or retry.");}
          break;
        }
      }
      if(alive.current && pauseBatch.current)setMessage("Paused. Saved transcripts can be resumed later.");
    }catch(e){if(alive.current)setMessage(errorText(e));}
    finally{worker?.terminate();workerRef.current=null;if(alive.current){setProgress("");setPhase("idle");}}
  }
  async function cloudSelected(){
    if(locked||!section||!db.current||section.samples<LONG_RATE||!confirmCloudUpload())return;
    setPhase("processing");setMessage("");setProgress("Transcribing one section with cloud Whisper…");
    try{
      const result=await transcribeCloud(await readLongAudio(db.current,section.index),"server-whisper");
      if(alive.current)await update({...section,text:result.text,state:"draft",error:undefined});
    }catch(e){if(alive.current)setMessage(errorText(e));}
    finally{if(alive.current){setProgress("");setPhase("idle");}}
  }
  async function review(){
    if(!section||!confirmReview||locked)return;
    try{await update({...section,text:draft.trim(),state:"reviewed",error:undefined});setMessage("Reviewed section saved.");}catch(e){setMessage(errorText(e));}
  }
  async function erase(){
    if(locked||!db.current||!window.confirm("Delete this locally saved session and all its audio and transcripts? Export any files you need first."))return;
    setPhase("saving");
    try{await clearLongSession(db.current);setSections([]);setSelected(0);setCaptureTime(0);setMessage("Saved session deleted.");}catch(e){setMessage(errorText(e));}finally{setPhase("idle");}
  }
  function reportText(){
    let offset=0;
    const lines=sections.map(s=>{
      const start=offset;offset+=s.samples/LONG_RATE;
      return "["+format(start)+"–"+format(offset)+"] "+s.state.toUpperCase()+"\n"+(s.text|| (s.state==="reviewed"?"(No words confirmed)":"(Not transcribed/reviewed)"));
    });
    return ["ORATOR AI — LONG SESSION REPORT",
      "Audio duration: "+format(metrics.seconds),
      "Sections: "+sections.length+" | Reviewed: "+metrics.reviewed+" | Transcribed: "+metrics.transcribed,
      "Draft/confirmed words: "+metrics.words+" / "+metrics.confirmedWords,
      "Overall pace: "+(metrics.wpm===null?"Unavailable until every section is reviewed":metrics.wpm.toFixed(1)+" WPM, including quiet intervals"),
      "Tracked fillers (um, uh, erm, hmm): "+(metrics.fillers===null?"Unavailable until complete":metrics.fillers),
      "Drafts can contain recognition errors. No speaker identification, confidence score or pronunciation rating.",
      "",...lines].join("\n\n");
  }
  async function exportAudio(){
    if(locked||!db.current||!sections.length)return;
    // Streaming file picker avoids putting hours of audio into memory. On other
    // browsers each section is individually downloadable instead.
    type WritableAudio = {write:(data:Blob|ArrayBuffer)=>Promise<void>;close:()=>Promise<void>;abort:()=>Promise<void>};
    const host=window as unknown as {showSaveFilePicker?:(o:unknown)=>Promise<{createWritable:()=>Promise<WritableAudio>}>};
    if(!host.showSaveFilePicker){setMessage("Full audio export needs Chrome/Edge desktop. You can download each section below on mobile.");return;}
    setPhase("exporting");setProgress("Saving complete WAV…");
    let output:WritableAudio|undefined;
    try{
      const handle=await host.showSaveFilePicker({suggestedName:"orator-long-session.wav",types:[{description:"WAV audio",accept:{"audio/wav":[".wav"]}}]});
      output=await handle.createWritable();
      await output.write(wavHeader(sections.reduce((n,s)=>n+s.samples,0)));
      for(const part of sections)await output.write((await readLongAudio(db.current,part.index)).slice(44));
      await output.close();output=undefined;setMessage("Full WAV saved.");
    }catch(e){if(output)await output.abort().catch(()=>{});setMessage(errorText(e));}
    finally{setProgress("");setPhase("idle");}
  }
  function printReport(){
    const popup=window.open("","_blank");
    if(!popup){setMessage("Allow pop-ups to print the report, or download the report as text.");return;}
    popup.document.title="Orator AI Long Session Report";
    const pre=popup.document.createElement("pre");pre.style.whiteSpace="pre-wrap";pre.style.font="12pt system-ui";pre.textContent=reportText();
    popup.document.body.append(pre);popup.focus();popup.print();
  }
  return <>
    <h1>Long session studio</h1>
    <p style={sub}>Record debates, podcasts and extended speeches. Record first, then transcribe locally on your own device, without paying for a cloud model.</p>
    <button style={btn} disabled={locked} onClick={()=>setStageOpen(v=>!v)}>{stageOpen?"Hide virtual audience":"Show 3D stage for this long session"}</button>
    {visible && stageOpen && <VirtualStage title="Long speech or podcast rehearsal" status={phase==="recording"?"recording":phase==="idle"?"idle":"processing"} timer={phase==="recording"?captureTime:metrics.seconds} timerLabel="Saved audio duration" level={null} model="On-device English Whisper after recording" limit={minutes*60} onStart={()=>void start()} onStop={()=>stopCapture.current?.()} canStart={!locked && !!db.current && sections.length===0}/>}
    <section style={panel}>
      <h2>Continuous audio recording</h2>
      <label htmlFor="long-minutes">Maximum session length</label>
      <select id="long-minutes" value={minutes} onChange={e=>setMinutes(Number(e.target.value))} disabled={locked||sections.length>0} style={field}>
        {[15,30,60,120,180].map(n=><option key={n} value={n}>{n<60?n+" minutes":n/60+" hour(s)"}</option>)}
      </select>
      <p style={sub}>Estimated audio storage: {Math.ceil(minutes*60*LONG_RATE*2/1024/1024)} MB. Keep the tab open and screen awake. Every 18 seconds audio is saved locally. This browser keeps one long session; export before deleting. Captures one microphone mix, not separate speakers.</p>
      <div style={row}>
        <button style={btn} disabled={locked||!db.current||sections.length>0} onClick={()=>void start()}>Start long session</button>
        <button style={{...btn,background:"#be123c"}} disabled={phase!=="recording"} onClick={()=>stopCapture.current?.()}>Stop &amp; save</button>
        <strong>{format(phase==="recording"||phase==="saving"?captureTime:metrics.seconds)}</strong>
      </div>
      <p style={sub}>{phase==="recording"?"Recording — saved duration updates every 18 seconds.":phase==="saving"?"Saving audio…":sections.length+" saved sections."} </p>
    </section>
    {sections.length>0&&<>
      <section style={panel}>
        <h2>Transcribe after recording</h2>
        <p style={sub}>Free on-device English Whisper Tiny downloads a model on first use. Processing may take longer than the recording on a weak phone or laptop. Progress is saved section by section. Pause and resume; no paid API required.</p>
        <div style={row}>
          <button style={btn} disabled={locked||sections.every(s=>s.state==="draft"||s.state==="reviewed")} onClick={()=>void processAll()}>Transcribe / resume on-device</button>
          <button style={{...btn,background:"#334155"}} disabled={phase!=="processing"||!progress.startsWith("Transcribing section ")} onClick={()=>{pauseBatch.current=true;setMessage("Will pause after the current on-device section.");}}>Pause after section</button>
        </div>
        <p>{metrics.transcribed} / {sections.length} sections transcribed · {metrics.reviewed} reviewed</p>
        <progress style={{width:"100%",accentColor:"#5eead4"}} value={metrics.transcribed} max={sections.length}/>
      </section>
      <section style={panel}>
        <h2>Review and correct</h2>
        <label htmlFor="long-section">Section</label>
        <select id="long-section" style={field} value={selected} disabled={locked} onChange={e=>setSelected(Number(e.target.value))}>
          {sections.map(s=><option key={s.index} value={s.index}>Part {s.index+1} — {s.state} ({(s.samples/LONG_RATE).toFixed(1)} s)</option>)}
        </select>
        {section&&<>
          {audioUrl&&<><audio controls src={audioUrl} style={{width:"100%",marginTop:14}}/><p><a style={{color:"#5eead4"}} download={"orator-part-"+(section.index+1)+".wav"} href={audioUrl}>Save this audio section</a></p></>}
          {section.error&&<p style={{color:"#fca5a5"}}>{section.error}</p>}
          <button style={{...btn,background:"#334155"}} disabled={locked||section.samples<LONG_RATE} onClick={()=>void cloudSelected()}>Optional: transcribe this part with cloud Whisper</button>
          <p style={sub}>Optional cloud uses the existing shared free server and its limits. Otherwise audio remains on-device. Listen before correcting recognition mistakes.</p>
          <textarea aria-label="Section transcript" style={{...field,minHeight:120}} disabled={locked} value={draft} onChange={e=>{setDraft(e.target.value);setConfirmReview(false);}}/>
          <label style={{display:"flex",gap:8,margin:"10px 0"}}><input type="checkbox" checked={confirmReview} disabled={locked} onChange={e=>setConfirmReview(e.target.checked)}/> I listened and confirmed the words (empty transcript means no words spoken).</label>
          <button style={btn} disabled={locked||!confirmReview} onClick={()=>void review()}>Save reviewed section</button>
        </>}
      </section>
      <section style={panel}>
        <h2>Long session report</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:12}}>
          {[["Audio duration",format(metrics.seconds)],["Draft words",metrics.words],["Reviewed words",metrics.confirmedWords],["Speaking pace",metrics.wpm===null?"Review all first":metrics.wpm.toFixed(1)+" WPM"],["Tracked fillers",metrics.fillers??"Review all first"]].map(([name,value])=><div key={name} style={{background:"#0f172a",padding:12,borderRadius:8}}><div style={sub}>{name}</div><strong>{value}</strong></div>)}
        </div>
        <p style={sub}>Full-session pace and filler counts require every section reviewed. Draft words are estimates; missing words and pauses can affect results. Long session reports are separate from the short-practice coach.</p>
        <div style={row}>
          <button style={btn} disabled={locked} onClick={()=>download(new Blob([reportText()],{type:"text/plain;charset=utf-8"}),"orator-long-report.txt")}>Download report / transcript</button>
          <button style={btn} disabled={locked} onClick={printReport}>Print / PDF</button>
          <button style={btn} disabled={locked} onClick={()=>void exportAudio()}>Export complete WAV (desktop)</button>
          <button style={{...btn,background:"#be123c"}} disabled={locked} onClick={()=>void erase()}>Delete local session</button>
        </div>
      </section>
    </>}
    {progress&&<p role="status">{progress}</p>}
    {message&&<p role="status" style={{color:"#fde68a"}}>{message}</p>}
  </>;
}

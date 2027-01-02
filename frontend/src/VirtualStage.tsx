import { useEffect, useRef, useState } from "react";
import { createAuditorium } from "./stageRenderer";
import type { AuditoriumRenderer, HallSize } from "./stageRenderer";
import "./virtualStage.css";

type StageProps={
  title?:string; status:string; timer:number; level:number|null; model:string; limit:number;
  onStart:()=>void; onStop:()=>void; onLong?:()=>void; canStart:boolean; timerLabel?:string;
};
function clock(n:number){const seconds=Math.floor(Math.max(0,n)),m=Math.floor(seconds/60);return (m>=60?String(Math.floor(m/60)).padStart(2,"0")+":":"")+String(m%60).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");}
export default function VirtualStage({title,status,timer,level,model,limit,onStart,onStop,onLong,canStart,timerLabel}:StageProps){
  const canvas=useRef<HTMLCanvasElement|null>(null);
  const renderer=useRef<AuditoriumRenderer|null>(null);
  const [angle,setAngle]=useState(0);
  const [size,setSize]=useState<HallSize>("hall");
  const [fallback,setFallback]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const stageOptions=useRef({angle,size});stageOptions.current={angle,size};
  const drag=useRef<{start:number;angle:number}|null>(null);
  useEffect(()=>{
    const el=canvas.current;if(!el)return;
    const instance=createAuditorium(el);
    if(!instance){setFallback(true);return;}
    renderer.current=instance;
    const draw=()=>instance.draw(stageOptions.current.angle,stageOptions.current.size);
    draw();const observer=new ResizeObserver(draw);observer.observe(el);
    const lost=(event:Event)=>{event.preventDefault();setFallback(true);};
    el.addEventListener("webglcontextlost",lost);
    return()=>{observer.disconnect();el.removeEventListener("webglcontextlost",lost);instance.dispose();renderer.current=null;};
  },[]);
  useEffect(()=>{renderer.current?.draw(angle,size);},[angle,size,expanded]);
  useEffect(()=>{
    if(!expanded)return;
    const original=document.body.style.overflow;document.body.style.overflow="hidden";
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")setExpanded(false);};
    document.addEventListener("keydown",escape);
    return()=>{document.body.style.overflow=original;document.removeEventListener("keydown",escape);};
  },[expanded]);
  const recording=status==="recording";
  const working=status!=="idle"&&!recording;
  return <div className={expanded?"orator-stage is-expanded":"orator-stage"} aria-label="Virtual speaking auditorium">
    <header className="stage-header">
      <div>
        <span className="stage-kicker">ORATOR AI · IMMERSIVE PRACTICE</span>
        <h1>Take the stage.</h1>
        <p>Rehearse from a speaker’s point of view.</p>
      </div>
      <button type="button" className="stage-secondary" onClick={()=>setExpanded(x=>!x)}>{expanded?"Exit expanded view":"Expand stage"}</button>
    </header>
    <div className="stage-visual">
      <canvas ref={canvas} hidden={fallback} aria-label="3D auditorium with a virtual seated audience, stage and lectern"
        onPointerDown={e=>{drag.current={start:e.clientX,angle};e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{if(drag.current)setAngle(Math.max(-30,Math.min(30,drag.current.angle+(drag.current.start-e.clientX)*0.12)));}}
        onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null}/>
      {fallback&&<div className="stage-fallback" aria-label="Illustrated auditorium fallback">
        <div className="stage-fallback-wall"/>
        <div className="stage-fallback-audience">{Array.from({length:8},(_,r)=><div key={r} className="stage-fallback-row" style={{transform:"scale("+(.52+r*.065)+")"}}>{Array.from({length:12},(_,c)=><span key={c}/>)}</div>)}</div>
        <div className="stage-fallback-floor"/>
      </div>}
      <div className="stage-topline"><span>{fallback?"Simplified auditorium":"3D auditorium"} · {size==="hall"?"Conference hall":"Rehearsal forum"}</span><span className={recording?"stage-status is-live":"stage-status"}>{recording?"● Recording":working?"Processing":"Ready"}</span></div>
      <div className="stage-view-caption">SPEAKER VIEW</div>
    </div>
    <div className="stage-settings">
      <div className="stage-room"><label htmlFor="stage-room">Audience room</label><select id="stage-room" value={size} onChange={e=>setSize(e.target.value as HallSize)}><option value="hall">International conference hall</option><option value="forum">Smaller rehearsal forum</option></select></div>
      {!fallback&&<div className="stage-look"><label htmlFor="stage-angle">Look around</label><input id="stage-angle" type="range" min={-30} max={30} value={angle} onChange={e=>setAngle(Number(e.target.value))}/><button type="button" className="stage-secondary stage-reset" onClick={()=>setAngle(0)}>Center</button></div>}
    </div>
    <div className="stage-command">
      <div className="stage-current">
        <span className="stage-kicker">{recording?"YOUR SPEECH":"PRACTICE PROMPT"}</span>
        <strong>{title||"Share one idea that matters to you."}</strong>
        <span className="stage-model">{model} · up to {limit>=3600 ? limit/3600+" hour(s)" : limit>=60 && limit%60===0 ? limit/60+" minute(s)" : limit+" seconds"} in this mode</span>
      </div>
      <div className="stage-monitor">
        <span className="stage-clock">{clock(timer)}</span>
        {timerLabel&&<div className="stage-model">{timerLabel}</div>}
        {level!==null&&<div className="stage-meter"><span>MIC</span><div role="meter" aria-label="Live microphone signal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((level||0)*100)}><i style={{width:Math.round((level||0)*100)+"%"}}/></div></div>}
      </div>
      <button type="button" className={recording?"stage-action stage-stop":"stage-action"} disabled={working||(!recording&&!canStart)} onClick={recording?onStop:onStart}>{recording?"Stop speech":working?"Processing speech…":"Start speech"}</button>
      {expanded&&status==="idle"&&timer>0&&<button className="stage-secondary" onClick={()=>setExpanded(false)}>Review transcript below</button>}
    </div>
    <div className="stage-footer"><span>Audience is a visual simulation, not a confidence score. Recognition controls and report are below.</span>{onLong&&<button type="button" className="stage-secondary" disabled={status!=="idle"} onClick={onLong}>Long speech / podcast</button>}</div>
  </div>;
}

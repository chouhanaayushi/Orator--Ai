import {summarizeVisualSamples} from "./poseMetrics";
import type {Sample,VisualReport} from "./poseMetrics";
const WASM="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL="https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
function check(signal:AbortSignal){if(signal.aborted)throw new DOMException("Cancelled","AbortError");}
function event(video:HTMLVideoElement,name:string,signal:AbortSignal):Promise<void>{
 return new Promise((resolve,reject)=>{
  let timer:number;
  const clean=()=>{window.clearTimeout(timer);video.removeEventListener(name,ok);video.removeEventListener("error",fail);signal.removeEventListener("abort",cancel);};
  const ok=()=>{clean();resolve();};const fail=()=>{clean();reject(new Error("Could not decode the recorded video."));};const cancel=()=>{clean();reject(new DOMException("Cancelled","AbortError"));};
  video.addEventListener(name,ok,{once:true});video.addEventListener("error",fail,{once:true});signal.addEventListener("abort",cancel,{once:true});
  timer=window.setTimeout(()=>{clean();reject(new Error("Video seek or decode timed out."));},8000);if(signal.aborted)cancel();
 });
}
export async function analyzeVisual(url:string,recordedDuration:number|null,signal:AbortSignal,onProgress:(s:string)=>void):Promise<VisualReport>{
 const video=document.createElement("video");video.muted=true;video.playsInline=true;video.preload="auto";
 let landmarker:import("@mediapipe/tasks-vision").PoseLandmarker|undefined;
 try{
  const loaded=event(video,"loadeddata",signal);video.src=url;await loaded;check(signal);
  const actual=Number.isFinite(video.duration)&&video.duration>0?video.duration:recordedDuration;
  if(!actual||actual<1)throw new Error("Record at least a few seconds before running review.");
  if(!video.videoWidth||!video.videoHeight)throw new Error("The recording has no readable video frames.");
  onProgress("Loading optional motion model…");
  const {FilesetResolver,PoseLandmarker}=await import("@mediapipe/tasks-vision");check(signal);
  const vision=await FilesetResolver.forVisionTasks(WASM);check(signal);
  landmarker=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:MODEL,delegate:"CPU"},runningMode:"IMAGE",numPoses:1,minPoseDetectionConfidence:0.5,minPosePresenceConfidence:0.5,outputSegmentationMasks:false});
  check(signal);
  const canvas=document.createElement("canvas");const scale=Math.min(1,480/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas is unavailable.");
  const count=Math.min(32,Math.max(2,Math.floor(actual*1.2)));const frames:Sample[]=[];
  for(let i=0;i<count;i++){check(signal);const time=(i+0.5)*actual/count;
   if(Math.abs(video.currentTime-time)>0.01){const seek=event(video,"seeked",signal);video.currentTime=time;await seek;}
   check(signal);ctx.drawImage(video,0,0,canvas.width,canvas.height);const result=landmarker.detect(canvas);
   frames.push({seconds:Math.round(video.currentTime*10)/10,landmarks:result.landmarks[0]});
   onProgress("Reviewing sample "+(i+1)+" of "+count+"…");await new Promise<void>(r=>window.setTimeout(r,0));
  }
  return summarizeVisualSamples(frames);
 }finally{landmarker?.close();video.removeAttribute("src");video.load();}
}

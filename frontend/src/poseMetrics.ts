export type Point={x:number;y:number;visibility?:number};
export type Sample={seconds:number;landmarks?:Point[]};
export type VisualReport={samples:number;tracked:number;wristFrames:number;comparablePairs:number;motionTimes:number[];notTrackedTimes:number[]};
function visible(p:Point|undefined){return p!==undefined&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&(p.visibility??0)>=0.5;}
function upper(s:Sample){const l=s.landmarks??[];return visible(l[0])&&visible(l[11])&&visible(l[12]);}
export function summarizeVisualSamples(samples:Sample[]):VisualReport{
 const report:VisualReport={samples:samples.length,tracked:0,wristFrames:0,comparablePairs:0,motionTimes:[],notTrackedTimes:[]};
 for(let i=0;i<samples.length;i++){const s=samples[i],p=s.landmarks??[];if(!upper(s)){if(report.notTrackedTimes.length<5)report.notTrackedTimes.push(s.seconds);continue;}report.tracked++;if(visible(p[15])||visible(p[16]))report.wristFrames++;
 if(i===0||!upper(samples[i-1]))continue;const prev=samples[i-1].landmarks??[];const dt=s.seconds-samples[i-1].seconds;if(dt<=0||dt>4)continue;
 // Compare movements relative to shoulder midpoint, not anatomy or appearance.
 const relative=(l:Point[],j:number)=>({x:l[j].x-(l[11].x+l[12].x)/2,y:l[j].y-(l[11].y+l[12].y)/2});
 const comparable=[15,16].filter(j=>visible(p[j])&&visible(prev[j]));if(!comparable.length)continue;report.comparablePairs++;
 if(comparable.some(j=>{const a=relative(p,j),b=relative(prev,j);return Math.hypot(a.x-b.x,a.y-b.y)>=0.055;}))report.motionTimes.push(s.seconds);
 }
 return report;
}

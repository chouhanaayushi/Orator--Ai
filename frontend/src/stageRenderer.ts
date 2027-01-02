// Small dependency-free, real perspective WebGL auditorium.
// Static geometry is batched into one GPU buffer to minimize mobile CPU use.
type V3=[number,number,number];
type RGB=[number,number,number];
type Vertex=V3;
const rgb=(hex:string):RGB => [parseInt(hex.slice(0,2),16)/255,parseInt(hex.slice(2,4),16)/255,parseInt(hex.slice(4,6),16)/255];
const norm=(a:V3):V3=>{const d=Math.hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d];};
const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function perspective(fov:number,aspect:number,near:number,far:number) {
  const f=1/Math.tan(fov/2),r=1/(near-far);
  return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(near+far)*r,-1,0,0,2*near*far*r,0]);
}
function camera(eye:V3,target:V3){
  const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function makeHall(size:"hall"|"forum"){
  const out:number[]=[];
  const key=norm([-0.4,0.9,0.52]);
  const tri=(a:Vertex,b:Vertex,c:Vertex,color:RGB,emissive=false)=>{
    const n=norm(cross(sub(b,a),sub(c,a)));
    const lighting=emissive?1:0.52+0.48*Math.max(0,dot(n,key));
    for(const p of [a,b,c])out.push(...p,color[0]*lighting,color[1]*lighting,color[2]*lighting);
  };
  const quad=(a:Vertex,b:Vertex,c:Vertex,d:Vertex,color:RGB,light=false)=>{tri(a,b,c,color,light);tri(a,c,d,color,light);};
  function box(x:number,y:number,z:number,w:number,h:number,d:number,hex:string,light=false){
    const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2,C=rgb(hex);
    quad([a,l,f],[b,l,f],[b,t,f],[a,t,f],C,light);quad([b,l,n],[a,l,n],[a,t,n],[b,t,n],C,light);
    quad([a,l,n],[a,l,f],[a,t,f],[a,t,n],C,light);quad([b,l,f],[b,l,n],[b,t,n],[b,t,f],C,light);
    quad([a,t,f],[b,t,f],[b,t,n],[a,t,n],C,light);quad([a,l,n],[b,l,n],[b,l,f],[a,l,f],C,light);
  }
  function ellipsoid(x:number,y:number,z:number,rx:number,ry:number,rz:number,hex:string,detail=8){
    const c=rgb(hex),lat=5;
    const point=(a:number,b:number):V3=>[x+Math.cos(b)*Math.cos(a)*rx,y+Math.sin(b)*ry,z+Math.cos(b)*Math.sin(a)*rz];
    for(let j=0;j<lat;j++)for(let i=0;i<detail;i++){
      const lo=-Math.PI/2+j*Math.PI/lat,hi=lo+Math.PI/lat,a=i*2*Math.PI/detail,b=(i+1)*2*Math.PI/detail;
      quad(point(a,lo),point(a,hi),point(b,hi),point(b,lo),c);
    }
  }
  // Architectural shell and stage deck.
  box(0,-1.15,-12,24,0.3,37,"172335");
  box(0,8.2,-12,24,0.45,37,"101827");
  box(-12.1,3.5,-12,0.35,9.6,37,"182d44");
  box(12.1,3.5,-12,0.35,9.6,37,"182d44");
  box(0,3.5,-30.5,24,9.6,0.4,"21334a");
  box(0,-0.15,3.6,23.3,0.35,7.7,"a8774f");
  for(let i=0;i<34;i++)box(-11.5+i*0.68,0.031,3.6,0.015,0.012,7.5,"6a4a39");
  box(0,0.06,-0.17,23.3,0.08,0.14,"ddb779",true);
  box(0,-0.43,-0.42,23.4,0.40,0.38,"584334");
  // Warm stage monitor wedges and a lectern/podium with a mic just off-center.
  for(const x of [-4.8,4.8]) {box(x,0.18,0.48,1.13,0.30,0.62,"273040");box(x,0.36,0.48,1,0.045,0.52,"111b29");}
  box(-2.25,0.10,2.68,0.95,0.18,0.7,"654a33");
  box(-2.25,0.59,2.68,0.40,0.90,0.35,"665244");
  box(-2.25,1.14,2.68,1.06,0.16,0.73,"94714c");
  box(-2.25,1.24,2.68,0.92,0.045,0.62,"23374a");
  box(-2.25,1.45,2.40,0.045,0.40,0.045,"17202b");
  ellipsoid(-2.25,1.66,2.40,0.075,0.055,0.085,"778e9e");
  // Side walls, brass acoustic ribs and light strips.
  for(const x of [-11.78,11.78])for(let i=0;i<9;i++){
    const z=-1.5-i*3.35;
    box(x,3.1,z,0.27,7.5,0.39,"4e5060");
    box(x>0?x-0.17:x+0.17,3.1,z,0.04,6.8,0.07,"50d6d5",true);
    box(x>0?x-0.27:x+0.27,2.2,z+0.6,0.10,1.0,0.13,"e6c287",true);
  }
  for(let i=0;i<4;i++){
    const z=3-i*8.5;
    box(0,7.56,z,23,0.19,0.21,"3e5165");
    for(const x of [-8,-4,0,4,8]){
      box(x,7.25,z,0.44,0.45,0.46,"162538");
      box(x,7.0,z,0.34,0.055,0.36,i%2?"8de2e5":"f0ce98",true);
    }
  }
  box(0,1.7,-30.05,23.1,0.1,0.12,"66c8cc",true);
  box(0,5.5,-30.05,23.1,0.08,0.14,"bd9f71",true);
  box(0,0.2,-30.08,23.1,2.8,0.72,"273950");
  for(let x=-10;x<=10;x+=2.5)box(x,4.7,-30.06,0.12,5,0.13,"425d72");
  // Balcony and backlit glass panel.
  box(0,3.25,-28.5,23.3,0.40,3.6,"395168");
  box(0,3.50,-26.85,23.3,0.12,0.13,"c4aa78",true);
  for(let x=-10;x<=10;x+=1)box(x,3.88,-26.85,0.045,0.66,0.045,"738397");
  box(0,4.20,-26.85,23.2,0.07,0.08,"647487");
  box(0,4.5,-30.02,8,2.0,0.08,"233f57");
  box(0,5.48,-29.95,8.1,0.055,0.05,"61bccc",true);
  const rows=size==="hall"?12:7,cols=size==="hall"?7:5;
  const jackets=["344a64","2e384c","455971","48435d","536655","584c48","313e56"];
  const skins=["d1a074","9a664d","b88364","e5b990","926248","c89d80"];
  function rand(a:number,b:number){const n=Math.sin(a*131.7+b*17.1)*43758.5453;return n-Math.floor(n);}
  for(let r=0;r<rows;r++){
    const z=-2.0-r*2.03, floor=-0.94+r*0.17;
    box(0,floor-0.13,z,22.9,0.25,2.04,"29384b");
    const seatW=1.18;
    // Center and side aisles help users gauge the scale of a real venue.
    for(const x of [-0.80,0.80,-10.8,10.8]) box(x,floor+0.025,z,0.045,0.04,1.94,"68d4ce",true);
    box(0,floor+0.02,z,1.5,0.04,2.02,"283c4e");
    for(const side of [-1,1])for(let i=0;i<cols;i++){
      const x=side*(1.66+i*seatW);
      const occupied=rand(r,i+side*9)>0.12;
      const red=(r%3===1)?"455f78":"354c65";
      box(x,floor+0.23,z,0.96,0.28,0.83,red);
      box(x,floor+0.65,z-0.38,0.94,0.85,0.21,red);
      box(x-0.53,floor+0.46,z,0.13,0.11,0.87,"607383");
      box(x+0.53,floor+0.46,z,0.13,0.11,0.87,"607383");
      if(!occupied)continue;
      const style=Math.floor(rand(r+3,i*side+2)*jackets.length),skin=skins[Math.floor(rand(r+19,i*side+4)*skins.length)];
      const h=0.91+rand(r+9,i+side)*0.13;
      ellipsoid(x,floor+0.71,z+0.03,0.36,0.42,0.23,jackets[style]);
      box(x,floor+0.46,z+0.26,0.56,0.28,0.40,"293949");
      ellipsoid(x-0.25,floor+0.57,z+0.11,0.10,0.28,0.13,jackets[style],6);
      ellipsoid(x+0.25,floor+0.57,z+0.11,0.10,0.28,0.13,jackets[style],6);
      ellipsoid(x,floor+h+0.24,z+0.055,0.18,0.23,0.17,skin);
      ellipsoid(x,floor+h+0.37,z+0.002,0.183,0.13,0.172,rand(r+6,i*side)>0.7?"7b6253":"312c33");
      box(x,floor+0.95,z+0.257,0.095,0.23,0.03,"bac5c8");
    }
  }
  if(size==="forum"){
    // Close off empty rear rows in the smaller rehearsal room.
    box(0,2.5,-17.6,23.5,6.8,0.5,"21354b");
    for(let i=-10;i<=10;i+=2)box(i,2.4,-17.27,0.11,6.6,0.12,"5f999f");
  }
  return new Float32Array(out);
}
export type HallSize="hall"|"forum";
export interface AuditoriumRenderer {draw:(angle:number,size:HallSize)=>void;dispose:()=>void;}
export function createAuditorium(canvas:HTMLCanvasElement):AuditoriumRenderer|null{
  const gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:"low-power",preserveDrawingBuffer:false});
  if(!gl)return null;
  const vert=`attribute vec3 aPosition; attribute vec3 aColor; uniform mat4 uView; uniform mat4 uProjection; varying vec3 vColor; varying float vDistance; void main(){vec4 eye=uView*vec4(aPosition,1.0);vDistance=-eye.z;vColor=aColor;gl_Position=uProjection*eye;}`;
  const frag=`precision mediump float; varying vec3 vColor; varying float vDistance; void main(){float fog=clamp((vDistance-7.0)/46.0,0.0,0.63); vec3 color=mix(vColor,vec3(0.09,0.15,0.23),fog); gl_FragColor=vec4(color,1.0);}`;
  function compile(kind:number,source:string){
    const shader=gl!.createShader(kind);if(!shader)throw Error("WebGL shader unavailable.");
    gl!.shaderSource(shader,source);gl!.compileShader(shader);
    if(!gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)){const err=gl!.getShaderInfoLog(shader);gl!.deleteShader(shader);throw Error(err||"WebGL shader failed.");}
    return shader;
  }
  let vs:WebGLShader|undefined,fs:WebGLShader|undefined,program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null;
  try {
    vs=compile(gl.VERTEX_SHADER,vert);fs=compile(gl.FRAGMENT_SHADER,frag);
    program=gl.createProgram();if(!program)throw Error("WebGL program unavailable.");
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("WebGL program failed.");
    buffer=gl.createBuffer();if(!buffer)throw Error("WebGL buffer unavailable.");
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    const pos=gl.getAttribLocation(program,"aPosition"),col=gl.getAttribLocation(program,"aColor");
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
    gl.enableVertexAttribArray(col);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,12);
    const vp=gl.getUniformLocation(program,"uProjection"),view=gl.getUniformLocation(program,"uView");
    let current:HallSize|null=null,count=0;
    const draw=(angle:number,size:HallSize)=>{
      if(gl.isContextLost())return;
      if(current!==size){const mesh=makeHall(size);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);count=mesh.length/6;current=size;}
      const dpr=Math.min(window.devicePixelRatio||1,1.5);
      const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clearColor(0.045,0.085,0.14,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      const yaw=angle*Math.PI/180,eye:V3=[0,2.18,5.4],target:V3=[Math.sin(yaw)*16,0.65,5.4-Math.cos(yaw)*16];
      gl.uniformMatrix4fv(vp,false,perspective((w/h<1.15?74:61)*Math.PI/180,w/h,0.10,70));
      gl.uniformMatrix4fv(view,false,camera(eye,target));
      gl.drawArrays(gl.TRIANGLES,0,count);
    };
    gl.deleteShader(vs);gl.deleteShader(fs);vs=undefined;fs=undefined;
    return {draw,dispose:()=>{gl.deleteBuffer(buffer);gl.deleteProgram(program);}};
  }catch{
    if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);
    return null;
  }
}

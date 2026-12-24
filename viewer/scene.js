"use strict";
const $=s=>document.querySelector(s);
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
const mix=(a,b,k)=>a+(b-a)*k;
const sat=x=>Math.min(1,Math.max(0,x));
const ease=x=>(x=sat(x),x*x*(3-2*x));
function stream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

// One tree height = 1 unit. The hanging prints and the particle shader use the
// same perspective camera. A positive Z points towards the viewer.
function project(theta,height,radius){
  const depth=cos(theta),z=radius*depth,zoom=1/(1-.246*z);
  return {x:sin(theta)*radius*zoom,y:.50+(height-.50+z*.092)*zoom,depth,z,zoom};
}

function constellation(){
 const rng=stream(251226),cloud=stream(1202625),a=[],jit=()=>rng()+rng()+rng()-1.5;
 const ice=[.52,.73,1],silver=[.84,.92,1],frost=[.69,.77,1],white=[1,.98,.92],
       gold=[1,.66,.26],honey=[1,.81,.51];
 const tones=[ice,ice,silver,frost,silver,silver,white,ice,honey];

 // Four packed vec4 attributes per particle. Each point keeps its own seat
 // both on the tree and in one of the arcing bands of escaping stardust.
 function dot(x,y,z,size,light,col,kind=0,group=0){
   const phase=rng()*TAU, seed=rng();
   const r=.043+Math.pow(cloud(),.70)*(cloud()>.91?1.37:1.03);
   const arm=cloud(), width=.39+.2*r;
   const sweep=arm<.40?cloud()*TAU:
      (arm<.60?0:arm<.78?Math.PI:arm<.90?1.67:4.74)+r*3.6-.58+(cloud()+cloud()+cloud()-1.5)*width;
   const X=r*cos(sweep),Y=r*sin(sweep)*(.80+cloud()*.20)-X*.21;
   a.push(x,y,z,group,X,Y,seed,phase,size,light,kind,1/Math.max(.001,Math.hypot(x,z)),...col,cloud());
 }
 for(let i=0;i<11400;i++){
   const t=rng()**.70,r=(.004+.305*t)*Math.sqrt(rng()),angle=rng()*TAU;
   dot(r*sin(angle),.028+t*.931,r*cos(angle),1+rng()**2*2.85,.18+rng()*.66,tones[i%9]);
 }
 // Drooping branch sprays. Uneven ends catch the light as they turn past the eye.
 for(let tier=0;tier<12;tier++){
   const h=.123+tier*.077;
   const branches=11+tier*3;
   for(let b=0;b<branches;b++){
     const angle=TAU*(b+rng()*.88)/branches+tier*1.42;
     const len=(.015+h*.338)*(.87+rng()*.20),y=h+jit()*.019;
     const shade=.72+.41*rng(), bend=jit()*.20;
     for(let i=0;i<85;i++){
       const f=rng()**.57,d=.32+.68*f,w=(.013+.022*h)*(1.09-f*.57);
       const X=len*d*sin(angle+bend*d)+w*jit(),Z=len*d*cos(angle+bend*d)+w*jit();
       const Y=y-(1-f)**1.4*(.091+.045*h)+w*jit();
       if(Y<.039)continue;
       dot(X,Y,Z,1.13+rng()**3*3.18,(.29+rng()*.86)*shade*(.72+.38*f),tones[(rng()*9)|0]);
       if(rng()<.085)dot(X,Y,Z,5+rng()*16,.035+rng()*.10,ice,1);
     }
   }
 }
 // Free powder along the contour.
 for(let i=0;i<2850;i++){
   const t=.047+rng()*.93,angle=rng()*TAU,r=(.043+.365*t)*(.93+rng()*.45);
   dot(r*sin(angle),t,r*cos(angle),.8+rng()**4*3.25,.1+rng()**2*.76,i%7?silver:honey,0,3);
 }
 // Two slender pearl strands, with gold pendants just below the main wire.
 for(let i=0;i<5550;i++){
   const t=i/5550,angle=TAU*(t*4.56+.46),rad=.008+.369*t;
   const d=(rng()<.19?.008:.00165)*jit();
   const x=sin(angle)*(rad+d),y=.044+.899*t+d+sin(angle*2+t*8)*.004,z=cos(angle)*(rad+d);
   if(i%4!==0)dot(x,y,z,.89+rng()*1.76,.4+rng()*.54,i%5?honey:white,0,1);
   if(i%3===0){
     dot(x,y+.014*t,z,1.89,.71,white,0,1);
     dot(x,y,z,11+rng()*13,.143,gold,1,1);
   }
   if(i%18===0){
     dot(x,y,z,4+rng()*3,1.78,white,0,1);
     dot(x,y,z,21+rng()*9,.50,gold,1,1);
   }
   if(i%186===0)dot(x,y,z,25+rng()*21,1.33,white,2,1);
 }
 for(let i=0;i<680;i++){
   const h=.073+.86*rng()**.73,theta=rng()*TAU;
   const radius=(.014+.348*h)*(.82+rng()*.22),x=radius*sin(theta),y=h+.015*jit(),z=radius*cos(theta);
   const warm=i%4===0;
   dot(x,y,z,2.55+rng()**3*5.1,.68+rng()*.81,warm?honey:silver);
   dot(x,y,z,10+rng()*24,.18+rng()*.39,warm?gold:ice,1);
   if(i%4===0)dot(x,y,z,12+rng()**2*33,1.1+rng()*.4,warm?honey:silver,2);
 }
 // Starlight reflected on the lake. The rings are level and do not tilt with the tree.
 for(let i=0;i<3800;i++){
   const theta=rng()*TAU,r=(i%3===0?.456:.402)+jit()*(i<2900?.005:.085);
   const x=r*sin(theta),y=1.037+.005*jit(),z=r*cos(theta);
   dot(x,y,z,.74+rng()**3*2.35,.14+rng()*.68,i%4===0?honey:silver,0,2);
   if(i%33===0)dot(x,y,z,17,.22,ice,1,2);
   if(i%105===0)dot(x,y,z,14+rng()*18,1.1,white,2,2);
 }
 return new Float32Array(a);
}
const vertexShader=`
attribute vec4 pos;
attribute vec4 field;
attribute vec4 params;
attribute vec4 tint;
uniform vec2 bounds;
uniform vec3 tree;
uniform vec2 orbit;
uniform vec2 source;
uniform vec2 turn;
uniform float progress, clock, pixelRatio;
varying mediump vec3 rgb;
varying mediump float kind,alpha;
void main(){
  float x=pos.x*turn.x+pos.z*turn.y;
  float z=pos.z*turn.x-pos.x*turn.y;
  float nearSide=z*params.w;
  float zoom=1./(1.-.246*z);
  vec2 xy=vec2(x*zoom,.50+(pos.y-.50+z*.092)*zoom);
  float shade=.25+.81*smoothstep(-.74,1.,nearSide);
  if(pos.w==1.) shade=.012+.96*smoothstep(-.24,.48,nearSide);
  if(pos.w==2.) {
    xy=vec2(x,pos.y+.181*z);
    shade=.65+.24*nearSide;
    zoom=1.;
  }
  if(pos.w==3.)shade=.7;
  float dist=length(xy-source);
  float f=field.z,phase=field.w;
  kind=params.z;
  float wave=smoothstep(.048*dist+.095*f,.82+.17*f,progress);
  float flare=sin(wave*3.141593);
  float spin=(.31+f*.77)*flare+wave*(.064*sin(clock*.22+phase)+.017*clock);
  vec2 dest=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*field.xy;
  vec2 center=bounds*vec2(.5,.476);
  vec2 start=tree.xy+tree.z*(xy+(xy-source)*.3*flare);
  vec2 end=center+orbit*dest*(1.+.37*flare);
  vec2 drift=vec2(sin(clock*.53+phase),cos(clock*.66+phase))*(.0012+.015*wave);
  vec2 screen=mix(start,end,wave)+drift*tree.z;
  gl_Position=vec4(screen/bounds*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  float pulse=.76+.24*sin(clock*(.9+f*2.5)+phase*13.);
  // Keep short phone landscapes from blowing out the lights.
  float relative=tree.z/601.;
  float size=params.x*clamp(relative,.46,2.25);
  if(kind>1.5){pulse=pow(pulse,3.);size*=.54+.58*pulse;}
  float physical=size*(mix(zoom,.66+.83*tint.w,wave)+.56*flare)*pixelRatio;
  gl_PointSize=max(1.31,physical);
  float tail=(.28+.52*tint.w)*(.64+.36*smoothstep(.03,.62,length(field.xy)));
  alpha=params.y*pulse*min(1.,physical*.82)*(mix(shade,tail,wave)+.35*flare);
  alpha*=mix(.57,1.,smoothstep(.29,.59,relative));
  rgb=tint.xyz;
}`;
const fragmentShader=`
precision mediump float;
varying mediump vec3 rgb;
varying mediump float kind,alpha;
void main(){
 vec2 uv=abs(gl_PointCoord*2.-1.);
 float r=dot(uv,uv);
 float strength;
 if(kind>1.5){
   float ray=max(0.,1.-max(uv.x,uv.y));
   strength=pow(ray,2.)*exp(-min(uv.x,uv.y)*34.)+exp(-r*73.)+.11*exp(-r*6.);
 }else if(kind>.5){
   strength=max(0.,exp(-r*5.)-.007);
 }else{
   strength=1.-smoothstep(.025,1.,r);
 }
 gl_FragColor=vec4(rgb*alpha*strength,alpha*strength);
}`;
function makeTree(canvas,onCanvasChange=()=>{}){
 const data=constellation();
 // A constrained browser can refuse an additional canvas altogether.
 // Leave the ornaments, photos and all controls usable in that case.
 function software(surface){
   try{return makeFlatTree(surface,data)}catch{return ()=>{}}
 }
 let gl;
 try{gl=canvas.getContext("webgl",{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true})}catch(e){}
 if(!gl)return software(canvas);
 function compile(type,src){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   return shader;
 }
 let program,loc={},firstDraw=true,backup=null,flat=null;
 function init(){
   program=gl.createProgram();
   gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));
   gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   ["pos","field","params","tint"].forEach((name,i)=>{
     const id=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(id);
     gl.vertexAttribPointer(id,4,gl.FLOAT,false,64,i*16);
   });
   for(const name of ["bounds","tree","orbit","turn","clock","pixelRatio","progress","source"])loc[name]=gl.getUniformLocation(program,name);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL initialization failed");
   firstDraw=true;
 }
 // Once WebGL has claimed a canvas, getContext("2d") on that same canvas
 // cannot succeed. Keep its original ID, position, and backing dimensions.
 function fallBack(){
   if(flat)return;
   backup=canvas.cloneNode(false);
   flat=software(backup);
   canvas.replaceWith(backup);
   onCanvasChange(backup);
 }
 canvas.addEventListener("webglcontextlost",event=>{
   event.preventDefault();
   fallBack();
 });
 canvas.addEventListener("webglcontextrestored",()=>{
   try{
     // The fallback may have been resized while the device was suspended.
     if(backup){canvas.width=backup.width;canvas.height=backup.height}
     init();
   }catch{fallBack();return}
   if(backup){
     backup.replaceWith(canvas);
     backup.width=backup.height=0;
     backup=flat=null;
   }
   onCanvasChange(canvas);
 });
 try{init()}catch{fallBack()}
 function draw(s,p,time,origin,rotation){
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform2f(loc.bounds,s.w,s.h);
   gl.uniform3f(loc.tree,s.w/2,s.top,s.len);
   gl.uniform2f(loc.orbit,s.w*.465,s.h*.448);
   gl.uniform2f(loc.turn,cos(rotation),sin(rotation));
   gl.uniform2f(loc.source,...origin);
   gl.uniform1f(loc.pixelRatio,s.dpr);
   gl.uniform1f(loc.progress,p);
   gl.uniform1f(loc.clock,time);
   gl.drawArrays(gl.POINTS,0,data.length/16);
   if(firstDraw){
     firstDraw=false;
     if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL drawing failed");
   }
 }
 return (s,p,time,origin,rotation)=>{
   if(!flat){
     try{return draw(s,p,time,origin,rotation)}catch{fallBack()}
   }
   flat(s,p,time,origin,rotation);
 };
}

// Software path uses a stratified selection of the same 3D points.
function makeFlatTree(canvas,data){
 const ctx=canvas.getContext('2d'),sprites=[],draw=[];
 if(!ctx)return ()=>{};
 for(const color of ["#b8d6ff","#ffffff","#ffe096"]){
   for(const halo of [false,true]){
     const spr=document.createElement("canvas");spr.width=spr.height=32;
     const c=spr.getContext("2d"),g=c.createRadialGradient(16,16,0,16,16,16);
     g.addColorStop(0,color);g.addColorStop(.44,color+(halo?"49":"b0"));g.addColorStop(1,color+"00");
     c.fillStyle=g;c.fillRect(0,0,32,32);sprites.push(spr);
   }
 }
 const rng=stream(111);
 for(let i=0;i<data.length;i+=16){
   const kind=data[i+10],strand=data[i+3]===1;
   if(kind<2&&rng()>(strand?.47:data[i+8]>6?.32:.14))continue;
   draw.push(i);
 }
 let last=-100,step=1;
 return (s,p,time,origin,radian)=>{
   const cs=cos(radian),sn=sin(radian);
   const scale=Math.max(.46,s.len/601);
   const startTime=performance.now();
   if(startTime-last<23&&p>0&&p<1)return;
   last=startTime;
   ctx.setTransform(s.dpr,0,0,s.dpr,0,0);ctx.clearRect(0,0,s.w,s.h);ctx.globalCompositeOperation='lighter';
   for(let n=0;n<draw.length;n+=step){
     const i=draw[n],t=ease((p-.13*data[i+6])/.87),f=sin(t*Math.PI),kind=data[i+10],group=data[i+3];
     const X=data[i]*cs+data[i+2]*sn,Z=data[i+2]*cs-data[i]*sn;
     const side=Z*data[i+11],zoom=1/(1-.246*Z);
     let shade=.26+.8*ease(.46+.54*side);
     if(group===1)shade=ease((side+.24)/.72);
     const y=group===2?data[i+1]+Z*.181:.50+(data[i+1]-.50+Z*.092)*zoom;
     const a=f*.85+.017*time*t;
     const x=s.w*.5+mix(X*s.len*(group===2?1:zoom),(data[i+4]*cos(a)-data[i+5]*sin(a))*s.w*.47,t)*(1+.36*f);
     const screenY=mix(s.top+y*s.len,s.h*(.476+.448*(data[i+5]*cos(a)+data[i+4]*sin(a))*(1+.36*f)),t);
     let r=data[i+8]*scale*(1+f*.4)*(kind===2?.78:group===1?1.25:1.83)*Math.sqrt(step);
     ctx.globalAlpha=sat(data[i+9]*mix(shade,.40,t)*(.84+.16*sin(time*1.6+data[i+7]))*(1+.78*f));
     const j=data[i+12]<.8?0:data[i+14]<.7?4:2;
     if(kind===2){ctx.drawImage(sprites[j],x-r*.5,screenY-.8,r,1.6);ctx.drawImage(sprites[j],x-.8,screenY-.5*r,1.6,r);continue}
     ctx.drawImage(sprites[j+kind],x-r*.5,screenY-r*.5,r,r);
   }
   if(performance.now()-startTime>27&&step<3)step++;
 };
}

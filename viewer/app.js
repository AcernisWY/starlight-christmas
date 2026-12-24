"use strict";
(()=>{
const files=window.cardData.items;
const motion=matchMedia("(prefers-reduced-motion: reduce)");
let reduced=motion.matches;
const world=$("#world"),hit=$("#tree"),gather=$("#gather"),rotator=$("#rotation"),
  viewer=$("#viewer"),wish=$("#wish"),lights=$("#lights"),prints=$("#prints"),gifts=$("#gifts"),
  decor=$("#decor"),weather=$("#weather"),fullscreen=$("#screen"),fire=$("#fire"),
  frost=$("#frost"),halo=$("#halo"),ground=$("#ground");
let s,p=0,target=false,origin=[0,.5],picked=-1,pass=0;
let clock=0,floatTime=0,last=0,frameId=0,snowOn=true;
let dust=$("#dust");
const tree=makeTree(dust,replacement=>{
  dust=replacement;
  if(s)wake();
});
function makeSky(){
 const air=$("#air"),sparks=$("#sparks");
 try{
   if(air.getContext("2d")&&sparks.getContext("2d"))return createSky(air,sparks);
 }catch{}
 // An iOS canvas allocation limit must not block the album or greeting.
 const noop=()=>{};
 return {draw:noop,fire:noop,burst:noop,reset:noop,show:noop,trace:noop};
}
const sky=makeSky(),rand=stream(4815);
let rotation=-.047,speed=0,lag=0,hold=0,paused=reduced,drag=null,suppress=0;
let pointerX=0,pointerY=0,viewX=0,viewY=0,sparkStamp=0;
const px=x=>x+"px";
const anchor=.157; // nominal angular speed, radians per second
const album=createAlbum(files,()=>reduced,()=>{last=0;wake()});
if(!files.length){
 $("#gallery").hidden=true;
 hit.setAttribute("aria-label","圣诞树，点击打开贺卡，左右拖动或按方向键旋转");
 $(".hint span").textContent="拖动旋转　·　轻触树身打开贺卡";
}
const cards=files.map((obj,id)=>{
 const el=document.createElement("button"),movie=obj.duration>0;
 el.className="print"+(movie?" movie":"");el.tabIndex=-1;
 el.setAttribute("aria-label",(movie?"播放视频 ":"查看照片 ")+(id+1));
 el.innerHTML='<span class="cord"></span><span class="paper"><img alt="" draggable="false"><span class="pin"></span></span>';
 const image=el.querySelector("img");image.src=obj.small;
 image.decoding="async";
 if(movie){
   const seal=document.createElement("span");
   seal.className="seal";seal.setAttribute("aria-hidden","true");
   seal.innerHTML='<svg><use href="#play"/></svg>';
   el.querySelector(".paper").append(seal);
 }
 el.addEventListener("click",e=>{
   if(!target||p<.63||performance.now()<suppress)return;
   album.open(id,el,true);
 });
 prints.append(el);
 // Keep a tappable paper frame even for an unusually narrow panorama.
 const ratio=obj.w/obj.h,fw=Math.max(.31,Math.min(1,ratio))+.092,fh=Math.max(.31,Math.min(1,1/ratio))+.184;
 return {el,image,id,fw,fh,hang:hangingPlace(id,files.length),ph:rand()*TAU,ratio,
         depth:0,alpha:0,projection:null};
});
const stars=starPlaces(cards).map(({y,r,theta,size},i)=>{
 const el=document.createElement("span");
 el.className="star"+(i?"":" top");el.dataset.which=i;
 el.innerHTML='<span><svg aria-hidden="true"><use href="#jewel"/></svg></span>';
 el.style.setProperty("--phase",(-i*.72)+"s");
 lights.append(el);
 return {y,r,theta,size,el};
});
const balls=Array.from({length:68},(_,i)=>{
 const y=.12+.78*rand()**.71,theta=rand()*TAU,r=(.011+y*.34)*(.88+rand()*.15);
 const size=(.009+rand()**2*.024)*(.80+y*.32);
 const el=document.createElement("i");
 el.className="ball"+([" pearl","",""," warm"," pearl",""][i%6]);decor.append(el);
 return {el,theta,r,y,size};
});
function preparePrints(){
 for(const item of cards){
   if(item.upgraded||files[item.id].duration)continue;
   if(item.scene.size*s.dpr<367&&item.id!==picked)continue;
   item.upgraded=true;
   const pic=new Image();pic.src=files[item.id].large;
   pic.decode().then(()=>{item.image.src=pic.src}).catch(()=>{item.upgraded=false});
 }
}
function setBox(el,w,h,top){
 el.style.width=px(w);if(h)el.style.height=px(h);el.style.top=px(top);
}
function layout(){
 const w=Math.max(1,world.clientWidth),h=Math.max(1,world.clientHeight),portrait=w/h<=.80,square=w<=h&&!portrait;
 const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(4360000/(w*h)));
 const top=portrait?Math.max(h*.146,83):square?h*.117:h*.098;
 const reserved=111+Math.max(22,h*.043)+Math.min(w*.158,h*.089);
 const len=Math.max(96,portrait?Math.min((h-top-reserved)/1.135,w*1.15):
    square?Math.min((h-top-reserved)/1.14,w*.77):Math.min(h*.707,w*.61,(h-top-(w<970?67:39))/1.107));
 const root=getComputedStyle(document.documentElement);
 const inset=k=>parseFloat(root.getPropertyValue("--safe"+k))||0;
 s={w,h,len,top,dpr,portrait,square,safeX:Math.max(inset("L"),inset("R")),safeTop:inset("Top"),safeBottom:inset("Bottom")};
 for(const el of [$("#air"),dust,$("#sparks")]){
   const W=Math.round(w*dpr),H=Math.round(h*dpr);
   if(el.width!==W)el.width=W;if(el.height!==H)el.height=H;
 }
 sky.reset(s);
 setBox(ground,len*1.63,len*.416,top+len*1.051);
 setBox(halo,len*1.18,len*1.355,top+len*.525);
 setBox(frost,len*.86,len*1.071,top+len*.536);
 setBox(gifts,len*.646,0,top+len*1.011);
 setBox(hit,len*.964,len*1.19,top-len*.077);
 world.style.setProperty("--under",px(top+len*1.121));
 for(const {el,size} of balls)el.style.width=el.style.height=px(size*len);
 for(const {el,y,size} of stars){
   el.style.setProperty("--star",px(Math.max(y?18:33,len*size*(y?1.07:1))));
   el.style.setProperty("--target",px(Math.max(y?36:48,len*size*1.31)));
 }
 arrange(cards,s,picked,pass);
 if(target)preparePrints();
 updateObjects();wake();
}
function show(el,alpha){
 const invisible=alpha<.014;
 if(el.hidden!==invisible)el.hidden=invisible;
 if(!invisible)el.style.opacity=alpha>.993?"1":alpha.toFixed(2);
 return !invisible;
}
function place(el,x,y,scale=1,angle=0,yaw=0){
 const plane=Math.abs(yaw)>.1?" perspective(970px) rotateY("+yaw.toFixed(2)+"deg)":"";
 el.style.transform="translate("+x.toFixed(2)+"px,"+y.toFixed(2)+"px) translate(-50%,-50%)"+plane+" rotate("+angle.toFixed(2)+"deg) scale("+scale.toFixed(4)+")";
}
function updateObjects(){
 const f=ease(p),fade=1-ease((p-.025)/.42),{w,h,len,top}=s;
 lights.style.opacity=fade;lights.hidden=p>.46;
 decor.style.opacity=1-ease(p/.4);decor.hidden=p>.41;
 frost.style.opacity=.81*(1-ease(p/.39));
 gifts.style.opacity=1-ease((p-.05)/.47);
 ground.style.opacity=1-ease(p/.66);
 halo.style.opacity=1-f*.81;
 if(p<.41){
   for(const {el,theta,r,y} of balls){
     const q=project(theta+rotation,y,r);
     if(!show(el,ease((q.depth+.20)/.52)))continue;
     place(el,w/2+len*q.x,top+len*q.y,q.zoom);
   }
 }
 // Every print has a small pendulum. Its sideways angle is relative to
 // the camera, while the brass pin at its top stays attached to the bough.
 for(const item of cards){
   const {el,ph,hang,scene}=item;
   const theta=hang.swing?hang.theta+hang.swing*sin(rotation):hang.theta+rotation;
   const q=project(theta,hang.y,hang.r);
   const face=ease((q.depth-.09)/.48);
   const front=.80+.20*sat(q.depth);
   const homeX=w*.5+len*q.x,homeY=top+len*q.y;
   const side=hang.size*len*q.zoom*front;
   const delay=.01+.068*(1-face)+.032*(1+sin(ph));
   const t=sat((p-delay)/(.965+.034*cos(ph)-delay));
   const alpha=mix(face,1,ease((t-.095)*2.35));
   item.alpha=face;item.projection=q;item.side=side;
   if(!show(el,alpha))continue;
   const u=ease(t),wave=sin(Math.PI*u);
   const compass=Math.atan2(sin(theta),q.depth);
   const yaw=Math.max(-74,Math.min(74,compass*43.25))*(1-u)+wave*viewX*2.5;
   const swing=hang.tilt+1.65*sin(floatTime*1.48+ph)+lag*(4+3*q.depth);
   const freeAngle=scene.angle+1.86*sin(floatTime*.67+ph);
   const angle=mix(swing,freeAngle,u)+wave*(11*sin(ph)+4*cos(ph*3));
   const scale=mix(side/scene.size*(.055+.60*face+.345*ease((q.depth-.05)/.34)),1,u)*(1+.099*wave);
   // Particles on the rear half emerge from within the crown.
   // The front mounts stay on their branches even at the edge. Only
   // fully occluded prints can start their flight at the point of contact.
   const mounted=ease((q.depth+.54)/.63);
   const startX=mix(w*.5+origin[0]*len,homeX,mounted);
   const startY=mix(top+origin[1]*len,homeY,mounted);
   const drift=scene.drift;
   const dx=drift*(.72*cos(ph+floatTime*.54)+viewX*(.16+1.20*scene.depth));
   const dy=drift*(.75*sin(ph+floatTime*.65)+viewY*(.16+1.10*scene.depth));
   const destX=scene.x+dx,destY=scene.y+dy;
   const x=mix(startX,destX,u)+wave*(.082*(destY-startY)+len*.023*cos(ph));
   const y=mix(startY,destY,u)-wave*(.084*(destX-startX)+len*.052)-side*.016*(1-u)*sin(ph+floatTime*1.42);
   el.style.zIndex=String(Math.round(mix(q.depth,scene.depth,u)*30)+31);
   place(el,x,y,scale,angle,yaw);
 }
 if(p>.46)return;
 const out=ease(p/.46);
 for(const star of stars){
   const {el,y,r,theta,size}=star;
   const q=project(theta+rotation,y,r);
   let alpha=y?ease((q.depth-.09)/.45):1;
   if(alpha>.01&&y){
     for(const item of cards){
       if(item.alpha<.10)continue;
       const dx=Math.max(0,Math.abs(q.x-item.projection.x)-item.side/len*item.fw*.46);
       const dy=Math.max(0,Math.abs(q.y-item.projection.y)-item.side/len*item.fh*.46);
       alpha*=1-item.alpha*(1-ease((Math.hypot(dx,dy)-size*.15)/(size*.65)));
     }
   }
   if(!show(el,alpha))continue;
   const x=w*.5+len*q.x*(1+.47*out),Y=top+len*(q.y+(q.y-.5)*.29*out);
   const scale=(y?q.zoom*(.85+.17*q.depth):1)*(1+.26*sin(out*Math.PI)-out*.35);
   place(el,x,Y,scale,y?4*sin(floatTime+theta)+out*20:out*20);
 }
}

function tip(el,text){el.setAttribute("aria-label",text);el.title=text}
function describeMotion(){
 rotator.setAttribute("aria-pressed",String(paused));
 const what=target?"漂浮":"旋转";
 tip(rotator,(paused?"继续":"暂停")+what);
 rotator.querySelector("use").setAttribute("href",paused?"#resume":"#horizon");
}
function spread(on,index=-1,point=[0,.49]){
 if(on===target)return;
 if(on&&!cards.length){album.wish(hit);return}
 if(on){
   // Keep the actual angular position for a seamless outward flight.
   origin=point;
   if(p<.22){
     picked=index<0?pass%cards.length:index;
     arrange(cards,s,picked,++pass);preparePrints();
   }
   if(!reduced)sky.burst(s.w*.5+point[0]*s.len,s.top+point[1]*s.len,1,1.42);
 }else if(!reduced)sky.burst(s.w*.5,s.top+s.len*.48,2,.75);
 const wasHit=document.activeElement===hit;
 const wasOpening=document.activeElement===gather||prints.contains(document.activeElement);
 target=on;world.classList.toggle("spread",on);
 hit.setAttribute("aria-expanded",String(on));hit.inert=on;
 gather.hidden=!on;
 prints.setAttribute("aria-hidden",String(!on));
 for(const c of cards)c.el.tabIndex=on?0:-1;
 if(on&&wasHit)gather.focus({preventScroll:true});
 if(!on&&wasOpening)hit.focus({preventScroll:true});
 describeMotion();updateObjects();wake();
}
function treePart(el){return el.closest("#tree,.star,.print")}
function pointAt(x,y){return [(x-s.w*.5)/s.len,(y-s.top)/s.len]}
function pickIndex(el,x,y){
 const paper=el.closest(".print");
 if(paper)return cards.findIndex(c=>c.el===paper);
 const star=el.closest(".star");
 if(star&&!star.classList.contains("top")){
   const point=pointAt(x,y);
   let best=Infinity,selected=-1;
   for(const c of cards){
     if(c.alpha<.32)continue;
     const d=Math.hypot(c.projection.x-point[0],c.projection.y-point[1]);
     if(d<best){best=d;selected=c.id}
   }
   return selected;
 }
 return -1;
}
function startDrag(e){
 if(e.button!==0||!e.isPrimary)return;
 if(!target&&treePart(e.target)&&p<.29){
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,at:e.timeStamp,moved:false,
         focus:pickIndex(e.target,e.clientX,e.clientY),rot:rotation,velocity:0};
   world.setPointerCapture(e.pointerId);
   speed=0;hold=0;
   world.classList.add("holding","explored");
   e.preventDefault();
 }
}
function move(e){
 if(e.pointerType==="mouse"){
   pointerX=sat(e.clientX/s.w)*2-1;
   pointerY=sat(e.clientY/s.h)*2-1;
 }
 if(!drag||drag.id!==e.pointerId)return;
 const delta=e.clientX-drag.x;
 if(Math.hypot(delta,e.clientY-drag.y)>6)drag.moved=true;
 if(!drag.moved)return;
 const factor=4.72/s.len;
 rotation=drag.rot+delta*factor;
 const dt=Math.max(6,e.timeStamp-drag.at);
 const instant=Math.min(5,Math.max(-5,(e.clientX-drag.lastX)*factor*1000/dt));
 drag.velocity=mix(drag.velocity,instant,1-Math.exp(-dt/36));
 if(!reduced&&e.timeStamp-sparkStamp>27&&Math.abs(e.clientX-drag.lastX)>1){
   sky.trace(e.clientX,e.clientY,drag.velocity);
   sparkStamp=e.timeStamp;
 }
 drag.lastX=e.clientX;drag.at=e.timeStamp;
 wake();
}
function endDrag(e){
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag;drag=null;
 if(world.hasPointerCapture(d.id))world.releasePointerCapture(d.id);
 world.classList.remove("holding");
 suppress=performance.now()+210;
 if(e.type==="pointerup"&&!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8){
   spread(true,d.focus,pointAt(d.x,d.y));
 }else{
   speed=reduced?0:d.velocity*Math.exp(-Math.max(0,e.timeStamp-d.at-22)/90);
   hold=1.05;
 }
 wake();
}
world.addEventListener("pointerdown",startDrag);
world.addEventListener("pointermove",move);
for(const type of ["pointerup","pointercancel","lostpointercapture"])world.addEventListener(type,endDrag);
world.addEventListener("pointerleave",()=>{pointerX=pointerY=0});
world.addEventListener("click",event=>{
 if(event.target===hit&&event.detail===0){spread(true);return}
 if(performance.now()<suppress)return;
 if(!target&&treePart(event.target)){
   spread(true,pickIndex(event.target,event.clientX,event.clientY),pointAt(event.clientX,event.clientY));
   return;
 }
 if(event.target.closest("button,nav,header,.print"))return;
 if(target){if(p>.45)spread(false);return}
 if(reduced)return;
 const {clientX:x,clientY:y}=event;
 if(y<s.h*.62)sky.fire(x,y,Math.min(s.w*.146,s.h*.158),rand()<.5?1:2,0,3.25,90,true);
 sky.burst(x,y,1,.57);
});
rotator.onclick=()=>{
 paused=!paused;speed=0;hold=0;
 describeMotion();wake();
};
gather.onclick=()=>spread(false);
weather.onclick=()=>{
 snowOn=!snowOn;weather.setAttribute("aria-pressed",String(snowOn));
 tip(weather,snowOn?"暂停飘雪":"开启飘雪");wake();
};
fire.onclick=()=>{
 if(!reduced)sky.show();
 else sky.fire(s.w*(.14+.74*rand()),s.h*(.17+.28*rand()),Math.min(.22*s.h,.2*s.w),rand()>.5?1:2,1.6,4.6,100,true);
 if(!reduced)fire.querySelector("svg").animate([
   {transform:"translateY(2px) scale(.75)"},{transform:"translateY(-4px) scale(1.23)"},{transform:"none"}
 ],{duration:560,easing:"cubic-bezier(.21,.84,.33,1)"});
 wake();
};
$("#gallery").onclick=e=>album.open(picked>=0&&target?picked:0,e.currentTarget,false);
$("#greeting").onclick=e=>album.wish(e.currentTarget);

if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)fullscreen.hidden=true;
fullscreen.onclick=async()=>{
 try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else{const root=document.documentElement;await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)}
 }catch(e){fullscreen.hidden=true}
};
function screenChanged(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
 tip(fullscreen,active?"退出全屏":"全屏");fullscreen.querySelector("use").setAttribute("href",active?"#leave":"#full");
}
document.addEventListener("fullscreenchange",screenChanged);
document.addEventListener("webkitfullscreenchange",screenChanged);

function wake(){
 if(!document.hidden&&!frameId)frameId=requestAnimationFrame(frame);
}
function frame(ms){
 frameId=0;
 const delta=Math.min(.076,Math.max(0,(ms-(last||ms))*.001));last=ms;
 const dt=reduced?0:delta;
 clock+=dt;
 if(!paused){
   floatTime+=delta;
   const smooth=1-Math.exp(-delta*3.2);
   viewX=mix(viewX,pointerX,smooth);
   viewY=mix(viewY,pointerY,smooth);
 }
 if(!drag){
   hold=Math.max(0,hold-delta);
   const nominal=paused||hold>0?0:anchor;
   speed=mix(speed,nominal,1-Math.exp(-delta*(hold>0?3.5:2.60)));
   rotation+=speed*delta*(1-ease(p/.51));
 }
 lag=mix(lag,drag?drag.velocity:speed-anchor,1-Math.exp(-delta*6));
 p=reduced?Number(target):sat(p+(target?1/1.24:-1/1.05)*delta);
 updateObjects();
 tree(s,p,clock,origin,rotation);sky.draw(clock,dt,ease(p),snowOn,reduced);
 if((!reduced||!paused)&&!(viewer.open||wish.open))wake();
}
document.addEventListener("visibilitychange",()=>{last=0;if(!document.hidden)wake()});
function motionChanged(){paused=reduced=motion.matches;speed=0;describeMotion();wake()}
if(motion.addEventListener)motion.addEventListener("change",motionChanged);
else if(motion.addListener)motion.addListener(motionChanged);
window.addEventListener("resize",layout);
window.addEventListener("keydown",e=>{
 if(viewer.open||wish.open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==="Escape"&&target)spread(false);
 if(!target&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){
   e.preventDefault();const dir=e.key==="ArrowRight"?1:-1;
   if(reduced||paused)rotation+=dir*.30;
   else{speed=dir*1.45;hold=.66}
   wake();
 }
 if((e.code==="Space"||e.key==="Enter")&&document.activeElement===document.body){e.preventDefault();spread(!target)}
});
prints.setAttribute("aria-hidden","true");
describeMotion();layout();
document.documentElement.dataset.ready="true";
})();

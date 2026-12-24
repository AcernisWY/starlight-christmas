"use strict";
function createAlbum(files,reduced,resumeScene){
 const viewer=$("#viewer"),wish=$("#wish"),stage=$("#photo-stage"),rail=$(".reel");
 const play=$("#auto"),indexLabel=$(".index"),single=files.length<2;
 function timeText(seconds){
   const t=Math.floor(seconds),h=Math.floor(t/3600),m=Math.floor(t/60)%60;
   return (h?h+":"+String(m).padStart(2,"0"):String(m))+":"+String(t%60).padStart(2,"0");
 }
 if(single){
   play.hidden=rail.hidden=indexLabel.hidden=$(".prev").hidden=$(".next").hidden=true;
   stage.style.inset="max(70px,calc(var(--safeTop) + 48px)) max(3vw,var(--safeL)) max(4vh,var(--safeBottom)) max(3vw,var(--safeR))";
 }
 let current=0,playing=false,timer=0,modalTimer=0,lastFocus=null,drag=null,ignoreUntil=0,clip=null;
 const blobs=new Map();
 const countdown=$("#countdown"),meetingLabel=$("#meeting-label");
 let meeting=Date.parse(countdown.dataset.meeting);
 document.addEventListener("letterchange",()=>{
   meeting=Date.parse(countdown.dataset.meeting);
   refreshCountdown();
 });
 const digits=Array.from(countdown.querySelectorAll("[data-unit]"));
 let nextTick;
 function refreshCountdown(animate=false){
   clearTimeout(nextTick);
   if(!Number.isFinite(meeting)||document.hidden||!wish.open||!wish.classList.contains("show"))return;
   // Use the absolute meeting time, even after standby or a background tab.
   const left=Math.max(0,meeting-Date.now()),total=Math.ceil(left/1000);
   const values=[Math.floor(total/86400),Math.floor(total/3600)%24,Math.floor(total/60)%60,total%60];
   const title=left?countdown.dataset.label:countdown.dataset.end;
   if(meetingLabel.textContent!==title)meetingLabel.textContent=title;
   digits.forEach((el,i)=>{
     const value=String(values[i]).padStart(2,"0");
     if(el.textContent===value)return;
     el.textContent=value;
     if(i===0){
       // More than ninety-nine days can still fit the four-column dial.
       el.style.fontSize=value.length>2?Math.min(90,255/value.length)+"%":"";
       el.style.lineHeight=value.length>2?String(120/Math.min(90,255/value.length)):"";
     }
     if(animate&&!reduced())el.animate([
       {opacity:.62,transform:"translateY(-.07em)"},{opacity:1,transform:"translateY(0)"}
     ],{duration:230,easing:"cubic-bezier(.18,.7,.23,1)"});
   });
   if(left>0)nextTick=setTimeout(()=>refreshCountdown(true),(left%1000||1000));
 }
 window.addEventListener("pageshow",()=>refreshCountdown());
 let watchdog,stalls=0;
 // Some embedded browsers start video frames but have no running audio clock.
 // Only retry muted during an actual stall. The native speaker control remains available.
 function checkProgress(el){
   clearTimeout(watchdog);
   const start=el.currentTime;
   watchdog=setTimeout(()=>{
     if(clip!==el||document.hidden||el.paused||el.ended)return;
     // Only restart a stalled clock with buffered frames. Respect scrubbing,
     // explicit pause, playback speed and backgrounding.
     if(!el.seeking&&el.readyState>=3&&el.playbackRate>0){
       if(Math.abs(el.currentTime-start)<.075&&el.duration-el.currentTime>.15){
         if(++stalls>2){el.pause();stop();return}
         el.muted=true;
         el.currentTime=el.currentTime;
       }else stalls=0;
     }
     checkProgress(el);
   },1850);
 }
 const thumbs=files.map((item,i)=>{
   const el=document.createElement("button"),isVideo=item.duration>0;
   el.innerHTML='<img alt="" draggable="false">';
   el.querySelector("img").src=item.small;
   el.setAttribute("aria-label",isVideo?"播放视频 "+(i+1):"跳到第 "+(i+1)+" 张");
   if(isVideo){
     el.className="clip-thumb";
     const badge=document.createElement("span");
     badge.innerHTML='<svg aria-hidden="true"><use href="#play"/></svg>';
     badge.append(timeText(item.duration));
     if(item.duration>=600)badge.querySelector("svg").style.display="none";
     if(item.duration>=3600)badge.style.fontSize="8px";
     el.append(badge);
   }
   el.onclick=()=>show(i,{playClip:true});
   rail.append(el);
   return el;
 });

 function videoFormat(item){
   const type=/^data:video\/(webm|mp4|quicktime|ogg|x-m4v)\b/i.exec(item.large.slice(0,48));
   const sub=type?type[1].toLowerCase():/\.webm$/i.test(item.large)?"webm":"mp4";
   return {mime:"video/"+sub,ext:sub==="quicktime"?"mov":sub==="x-m4v"?"m4v":sub};
 }
 function fitVideo(){
   if(!clip)return;
   const w=clip.videoWidth||clip.width,h=clip.videoHeight||clip.height;
   const width=Math.min(stage.clientWidth,stage.clientHeight*w/h);
   if(!(width>0))return;
   clip.style.aspectRatio=w+" / "+h;
   clip.style.width=width+"px";
   clip.style.height=width*h/w+"px";
 }
 if(typeof ResizeObserver!=="undefined")new ResizeObserver(fitVideo).observe(stage);
 function source(item){
   if(!item.large.startsWith("data:"))return item.large;
   if(blobs.has(item))return blobs.get(item);
   const encoded=item.large.slice(item.large.indexOf(",")+1),chunks=[];
   for(let i=0;i<encoded.length;i+=65536){
     const b=atob(encoded.slice(i,i+65536)),bytes=new Uint8Array(b.length);
     for(let j=0;j<b.length;j++)bytes[j]=b.charCodeAt(j);
     chunks.push(bytes);
   }
   const url=URL.createObjectURL(new Blob(chunks,{type:videoFormat(item).mime}));
   blobs.set(item,url);
   return url;
 }
 function release(){
   clearTimeout(timer);clearTimeout(watchdog);
   if(clip){
     const old=clip;
     clip=null;old.pause();
     old.removeAttribute("src");old.load();
   }
 }
 function stop(){
   clearTimeout(timer);playing=false;
   play.title="自动播放";play.setAttribute("aria-label",play.title);
   play.querySelector("use").setAttribute("href","#play");
 }
 function schedule(wait=3900){
   clearTimeout(timer);
   if(single||!playing||!viewer.open||document.hidden)return;
   timer=setTimeout(()=>show(current+1,{slideshow:true}),wait);
 }
 function runClip(el){
   const pending=el.play();
   if(pending)pending.catch(()=>{if(clip===el)stop()});
 }
 function toggleShow(){
   if(single)return;
   if(playing){stop();if(clip)clip.pause();return}
   playing=true;play.title="暂停播放";play.setAttribute("aria-label",play.title);
   play.querySelector("use").setAttribute("href","#pause");
   if(clip){if(clip.paused)runClip(clip)}
   else schedule();
 }
 play.onclick=toggleShow;
 function show(index,{playClip=false,initial=false,slideshow=false}={}){
   if(!slideshow)stop();
   const n=files.length,dir=index>=current?1:-1;
   current=(index+n)%n;const item=files[current];
   release();
   const total=document.createElement("small");
   total.textContent="/ "+n;
   indexLabel.replaceChildren(String(current+1).padStart(2,"0")+" ",total);
   if(item.duration>0){
     const length=document.createElement("span");
     length.className="length";length.textContent=timeText(item.duration);
     indexLabel.append(" ",length);
   }
   let media;
   if(item.duration>0){
     const el=document.createElement("video");media=clip=el;
     el.playsInline=true;el.controls=true;el.preload="metadata";
     el.width=item.w;el.height=item.h;el.poster=item.small;
     el.muted=slideshow;
     el.addEventListener("play",()=>{if(clip===el)stalls=0});
     el.addEventListener("playing",()=>{if(clip===el)checkProgress(el)});
     el.setAttribute("aria-label","视频 "+(current+1));
     el.addEventListener("loadedmetadata",fitVideo);
     el.addEventListener("ended",()=>{if(clip===el&&playing)schedule(540)});
     el.addEventListener("pause",()=>{if(clip===el&&!el.ended&&playing&&el.currentTime<el.duration-.12)stop()});
     el.addEventListener("error",()=>{
       if(clip!==el||!el.hasAttribute("src"))return;
       stop();
       const link=document.createElement("a");
       link.textContent="在本机播放器中查看";link.href=el.src;link.download="Christmas-"+(current+1)+"."+videoFormat(item).ext;
       link.className="video-fallback";stage.append(link);
     });
     el.src=source(item);
   }else{
     media=new Image();media.draggable=false;
     media.alt="照片 "+(current+1);media.src=item.large;
   }
   stage.replaceChildren(media);
   fitVideo();
   if(clip&&(playClip||slideshow))runClip(clip);
   if(!clip&&playing)schedule();
   if(!reduced()&&!initial)media.animate([
     {opacity:.1,transform:"translateX("+(dir*28)+"px) scale(.976)"},{opacity:1,transform:"none"}
   ],{duration:320,easing:"cubic-bezier(.18,.76,.2,1)"});
   thumbs.forEach((c,i)=>c.setAttribute("aria-current",String(current===i)));
   centerThumb(initial||reduced());
   if(single)return;
   const next=files[(current+1)%n];
   if(!next.duration){const img=new Image();img.src=next.large}
 }
 function centerThumb(instant){
   if(single)return;
   const el=thumbs[current];
   rail.scrollTo({left:el.offsetLeft+(el.offsetWidth-rail.clientWidth)*.5,
                  behavior:instant?"instant":"smooth"});
 }
 function openModal(modal,el){
   clearTimeout(modalTimer);lastFocus=el;
   if(modal===wish)modal.querySelector("article").scrollTop=0;
   modal.showModal();modal.querySelector(".close").focus({preventScroll:true});
   modal.getBoundingClientRect();modal.classList.add("show");
   if(modal===wish)refreshCountdown();
 }
 function closeModal(modal){
   if(!modal.open||!modal.classList.contains("show"))return;
   if(modal===wish)clearTimeout(nextTick);
   stop();if(clip)clip.pause();modal.classList.remove("show");
   modalTimer=setTimeout(()=>{
     modal.close();release();stage.replaceChildren();
     if(document.hasFocus()&&lastFocus&&lastFocus.isConnected&&!lastFocus.hidden)lastFocus.focus({preventScroll:true});
     resumeScene();
   },reduced()?0:290);
 }
 for(const modal of [viewer,wish]){
   const close=modal.querySelector(".close");
   close.onclick=()=>closeModal(modal);
   close.addEventListener("pointerup",e=>{
     if(e.pointerType!=="touch"||!e.isPrimary)return;
     const r=close.getBoundingClientRect();
     if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)closeModal(modal);
   });
   modal.oncancel=e=>{e.preventDefault();closeModal(modal)};
   modal.querySelector(".overlay").addEventListener("click",e=>{
     if(e.target===e.currentTarget&&performance.now()>ignoreUntil)closeModal(modal);
   });
 }
 $(".prev").onclick=()=>show(current-1);
 $(".next").onclick=()=>show(current+1);
 viewer.addEventListener("pointerdown",e=>{
   drag=null;
   if(single||e.target.closest("button,.reel,a")||!e.isPrimary)return;
   if(clip&&e.target===clip&&e.clientY>clip.getBoundingClientRect().bottom-66)return;
   drag=[e.clientX,e.clientY,e.pointerId];
 });
 viewer.addEventListener("pointercancel",()=>{drag=null});
 viewer.addEventListener("pointerup",e=>{
   if(!drag||drag[2]!==e.pointerId)return;
   const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null;
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){
     show(current+(dx<0?1:-1));ignoreUntil=performance.now()+240;
   }
 });
 window.addEventListener("keydown",e=>{
   if(single||!viewer.open||e.target===clip)return;
   if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();show(current+(e.key==="ArrowLeft"?-1:1))}
 });
 window.addEventListener("resize",()=>{if(viewer.open){centerThumb(true);fitVideo()}});
 document.addEventListener("visibilitychange",()=>{
   refreshCountdown();
   if(document.hidden){
     clearTimeout(timer);if(clip&&!clip.paused)clip.pause();
   }else if(playing&&!clip)schedule();
 });
 return {
   open(id,el,playClip){openModal(viewer,el);show(id,{initial:true,playClip})},
   wish(el){openModal(wish,el)}
 };
}
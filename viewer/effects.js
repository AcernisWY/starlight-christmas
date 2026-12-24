"use strict";
function createSky(back,front){
 const sky=back.getContext("2d"),fx=front.getContext("2d"),rand=stream(8008);
 let s,wind=0,bursts=[],trails=[],manual=0,flare=null;
 const colors=["174,204,255","255,231,186","228,233,255","249,196,210"];
 function stamp(color,sharp){
   const src=document.createElement("canvas");src.width=src.height=96;
   const ctx=src.getContext("2d"),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
   for(const [t,o] of [[0,1],[.063,.89],[.145,.36],[.32,.13],[.56,.05],[1,0]]) gradient.addColorStop(t,"rgba("+color+","+o+")");
   ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
   if(sharp){
     ctx.fillStyle="rgba("+color+",.86)";
     for(let k=0;k<4;k++){
       ctx.beginPath();ctx.moveTo(48,0);ctx.lineTo(50.25,48);ctx.lineTo(45.75,48);ctx.fill();
       ctx.translate(48,48);ctx.rotate(Math.PI/2);ctx.translate(-48,-48);
     }
   }
   return src;
 }
 const smooth=colors.map(c=>stamp(c,false)),sharp=colors.map(c=>stamp(c,true));
 const snow=Array.from({length:320},()=>[rand(),rand(),rand()**2,rand()*TAU]);
 const stars=Array.from({length:107},()=>[rand(),rand()*.72,rand()**4,rand()*TAU]);
 function glow(ctx,spr,x,y,d,a){
   if(a<=0)return;
   ctx.globalAlpha=sat(a);ctx.drawImage(spr,x-d/2,y-d/2,d,d);
 }
 function fire(x,y,r=100,color=1,age=0,duration=3.9,count=99,big=false){
   let arms=[];
   for(let i=0;i<count;i++){
     const a=(i+rand()*.81)/count*TAU,d=rand()>.31?.74+.26*rand():.29+.54*rand();
     arms.push([d*cos(a),d*sin(a),.78+.37*rand(),.32+.68*rand(),rand()*TAU]);
   }
   bursts.push({x,y,r,color,age,duration,arms,big});
   if(bursts.length>9)bursts.shift();
 }
 function burst(x,y,color=1,scale=1){
   if(!s)return;
   if(scale>1)flare={x,y,age:0};
   const n=Math.floor(124*scale);
   for(let i=0;i<n;i++){
     const a=rand()*TAU,r=(.04+rand()**1.32*.39)*s.len*scale;
     trails.push({x,y,dx:cos(a)*r,dy:sin(a)*r,age:0,d:.58+rand()*.85,rad:5+rand()**2*24,color:i%2?color:2});
   }
   if(trails.length>650)trails.splice(0,trails.length-650);
 }
 function trace(x,y,velocity){
   if(trails.length>290)return;
   for(let i=0;i<4;i++){
     const angle=rand()*TAU,r=rand()*22;
     trails.push({x,y,dx:r*cos(angle)+velocity*1.4,dy:r*sin(angle)-22,age:0,
       d:.42+rand()*.31,rad:i<1?21:4+rand()*10,color:i%3===0?1:2});
   }
 }
 function show(){
   const mirror=rand()<.5;
   const sequence=[[.19,.26,.95,1],[.83,.32,.91,2],[.71,.17,.5,0],[.085,.405,.60,3],
                   [.276,.228,.65,2],[.895,.235,.69,1],[.788,.37,1.06,3],[.174,.29,1.17,1]];
   for(let i=0;i<sequence.length;i++){
     const [x,y,size,color]=sequence[i];
     fire(s.w*((mirror?1-x:x)+.035*(rand()-.5)),s.h*(y+rand()*.052),
       Math.min(s.h*.242,s.w*.193)*size,color,-[.24,.85,1.49,2.19,2.72,3.40,4.21,4.52][i],
       3.1+size*.72,Math.round(60+52*size),true);
   }
   manual=8.47;
 }
 function reset(size){
   s=size;
   for(const c of [sky,fx]){c.setTransform(s.dpr,0,0,s.dpr,0,0);c.globalCompositeOperation="lighter"}
   bursts=[];trails=[];flare=null;
   fire(.165*s.w,.29*s.h,Math.min(.203*s.h,.156*s.w),2,1.79,5.8,114);
   fire(.845*s.w,.41*s.h,Math.min(.12*s.h,.098*s.w),1,1.0,5.2,76);
   manual=4.8;
 }
 function drawFirework(b,time,p){
   let {age,duration,color,x,y,r,arms,big}=b,t=age/duration;
   if(big&&t<0&&age>-.78){
     const u=1+age/.78;
     // A rising ember with decaying sparks, from the shore to the burst.
     for(let i=0;i<25;i++){
       const q=u-i*.011;
       if(q<0)break;
       const z=1-Math.pow(1-q,1.62);
       const x1=x+(x<s.w/2?1:-1)*(1-z)*r*.48+sin(5*q)*r*.019+sin(2.16*i+time*5)*i*.13;
       const y1=mix(s.h*.655,y,z)+i*.16;
       const power=(1-i/25)**1.7;
       glow(sky,i===0?sharp[color]:smooth[color],x1,y1,i===0?31:11,power*(1-.44*p));
     }
     return;
   }
   if(t<0||t>1)return;
   const envelope=sat(1.85-t*1.95)*(1-(big?.28:.88)*p);
   if(envelope<=0)return;
   const brightness=envelope*(big?.99:.78)*(.08+.92*sat(t*9));
   glow(sky,smooth[color],x,y,r*2,brightness*.57*(1-t));
   if(t<.27)glow(sky,smooth[color],x,y,r*1.71*(1-t),brightness*(1-t/.27));
   if(big){
     const reflected=brightness*sin(Math.min(1,t*2.32)*Math.PI*.99);
     sky.fillStyle="rgb("+colors[color]+")";
     for(let j=0;j<68;j++){
       const q=j/68;
       const len=(.31+.67*Math.abs(sin(18*j+time)))*(9+34*q);
       const cx=x+r*(.15+.19*q)*cos(j*j+time*1.25);
       sky.globalAlpha=reflected*(1-q)**2*(.17+.15*sin(13*j-time));
       sky.fillRect(cx-len*.5,(.661+q*.159)*s.h,len,.5+q*1.2);
     }
   }
   const drag=z=>1-Math.exp(-z*5.1);
   const fall=z=>z*z*1.44;
   const start=Math.max(.002,t-Math.min(.315,t*.83));
   sky.strokeStyle="rgb("+colors[color]+")";sky.lineCap="round";
   let n=0;
   for(const [vx,vy,life,base,phi] of arms){
     let a=brightness*base*sat((life-t)*3.45)*(.77+.23*sin(time*5+phi));
     if(a<.02)continue;
     const px=x+r*vx*drag(t),py=y+r*(vy*drag(t)+fall(t));
     let qx=px,qy=py;
     for(let j=1;j<=6;j++){
       const u=mix(t,start,j/6),xx=x+r*vx*drag(u),yy=y+r*(vy*drag(u)+fall(u));
       sky.lineWidth=(.39+base*.89)*Math.min(1.4,r/135+.17)*(1-.10*j);
       sky.globalAlpha=a*(1.14-j*.169);
       sky.beginPath();sky.moveTo(qx,qy);sky.lineTo(xx,yy);sky.stroke();
       if((n+j)%4===0)glow(sky,smooth[color],xx,yy,4,a*(1-j*.095));
       qx=xx;qy=yy;
     }
     glow(sky,n%13?smooth[color]:sharp[color],px,py,(5+8*base)*(big?1.6:1),a*1.55);
     n++;
   }
 }
 function draw(t,dt,p,snowOn,still){
   const {w,h}=s;
   sky.clearRect(0,0,w,h);fx.clearRect(0,0,w,h);
   for(const [u,v,power,ph] of stars){
     glow(sky,sharp[ph<1?1:0],u*w,v*h,5+power*27,(.54+.4*sin(1.7*t+ph))*(1-p*.7));
   }
   if(snowOn){
     wind+=dt;
     let count=Math.min(snow.length,Math.max(110,Math.round(w*h/4050)));
     for(let i=0;i<count;i++){
       const [u,v,z,ph]=snow[i];
       const x=u*(w+40)-20+sin(wind*.35+ph)*19, y=((v*(h+44)+wind*(11+z*29))%(h+44))-22;
       const a=(.41+z*.39+.14*sin(ph+t*1.32))*(1-.44*p);
       if(z>.85||i%5===0)glow(sky,smooth[2],x,y,5+z*22,a*.75);
       sky.fillStyle="#eff7ff";sky.globalAlpha=a*(z>.91?.32:.81);
       sky.beginPath();sky.arc(x,y,.52+z*1.65,0,TAU);sky.fill();
     }
   }
   let m=(t+.8)%9.6;
   for(let i=0;i<2;i++){
     let v=(m-i*4.3)/2.1;
     if(v<0||v>1)continue;
     const length=Math.min(w*.175,h*.28),x=w*(i?.55:.923)-v*length*1.47,y=h*(i?.004:.076)+v*length*.87;
     let g=sky.createLinearGradient(x,y,x+length,y-.59*length);
     g.addColorStop(0,"#fff");g.addColorStop(.22,"#c3dbff9c");g.addColorStop(1,"#b8d7ff00");
     sky.fillStyle=g;sky.globalAlpha=sin(v*Math.PI)*(1-.8*p);
     sky.beginPath();sky.moveTo(x,y-1.3);sky.lineTo(x+length,y-length*.59);sky.lineTo(x,y+1.3);sky.fill();
     glow(sky,sharp[2],x,y,38,sky.globalAlpha);glow(sky,smooth[0],x,y,62,sky.globalAlpha*.67);
   }
   manual-=dt;
   if(manual<0&&p<.02&&!still){
     manual=3.9+rand()*2.65;
     const x=rand()<.5?.08+rand()*.17:.73+rand()*.18;
     fire(x*w,h*(.17+rand()*.24),Math.min(.17*w,.21*h)*(.67+.37*rand()),rand()>.53?2:1,0,4.5+rand()*1.5,94);
   }
   for(const b of bursts){b.age+=dt;drawFirework(b,t,p)}
   bursts=bursts.filter(b=>b.age<b.duration);
   if(flare){
     const {x,y}=flare,t=sat((flare.age+=dt)/.57);
     const radius=s.len*(.10+.48*(1-(1-t)**3));
     const power=Math.sin(Math.PI*Math.sqrt(t))*(1-t);
     glow(fx,smooth[1],x,y,radius*1.88,power*.73);
     fx.save();fx.translate(x,y);fx.rotate(t*.24-.055);
     fx.globalAlpha=power;fx.drawImage(sharp[1],-radius,-radius*.12,radius*2,radius*.24);
     glow(fx,sharp[1],0,0,radius*.88,power);
     fx.restore();
     if(t===1)flare=null;
   }
   for(const b of trails){
     b.age+=dt;
     const u=sat(b.age/b.d),v=1-(1-u)**3.3;
     const x=b.x+b.dx*v,y=b.y+b.dy*v+u*u*39;
     glow(fx,sharp[b.color],x,y,b.rad*(1-.55*u),1-u);
   }
   if(trails.length)trails=trails.filter(b=>b.age<b.d);
 }
 return {draw,fire,burst,reset,show,trace};
}

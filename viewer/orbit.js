"use strict";
// Height, longitude, long edge and resting angle. Suspension points are tuned
// against 72 views around the tree so neighbouring prints clear one another.
const pins=[
  [0.28451,-1.47098,0.10765,-5.36489],
  [0.59682,2.57284,0.11683,-1.84463],
  [0.69763,-2.6255,0.12004,-3.06563],
  [0.50776,-1.9594,0.11457,5.25981],
  [0.26703,-3.10611,0.11086,4.64083],
  [0.81559,-1.61437,0.12309,-4.10557],
  [0.55938,-0.93298,0.12655,5.56814],
  [0.79153,0.09358,0.12477,5.19941],
  [0.39201,1.05793,0.11216,-4.81914],
  [0.77256,2.41284,0.12552,-1.68422],
  [0.58559,1.63036,0.11899,-2.92281],
  [0.75746,-0.71934,0.12107,5.5476],
  [0.21794,0.33348,0.10944,0.84567],
  [0.82187,1.55475,0.12507,-0.34616],
  [0.43124,-3.13398,0.11339,-0.51468],
  [0.57526,0.65753,0.11572,-3.98877]
];
// Front, left, back, then progressively fill the remaining branches.
// A lone card (or a pair) swings across the front so a slow rotation never
// leaves the tree bare for half a turn.
const mountOrder=[15,11,4,2,12,6,1,13,14,7,0,8,5,10,9,3];
function hangingPlace(id,count){
 if(count<=2){
   const y=count===1?.56:id?.73:.395;
   return {y,theta:count===1?.035:id?.38:-.38,swing:count===1?.65:.51,
           size:count===1?.211:.179,tilt:id?5:-5,r:.012+.385*y};
 }
 const [y,theta,size,tilt]=pins[mountOrder[id]];
 const scale=count<=4?1.29:count<=6?1.16:count<=9?1.065:1;
 return {y,theta,size:size*scale,tilt,r:.012+.385*y};
}
function starPlaces(){
 const lights=[
   [0.14414,-1.52112,0.05004],
   [0.15568,2.41899,0.05132],
   [0.33311,-0.23703,0.05244],
   [0.27228,1.79031,0.05349],
   [0.40425,-1.08276,0.05451],
   [0.43763,-0.02287,0.05551],
   [0.4448,2.121,0.05648],
   [0.57981,-2.78176,0.05744],
   [0.62184,-0.16495,0.05839],
   [0.714,1.47366,0.05932],
   [0.6712,-1.70335,0.06024],
   [0.71516,0.7895,0.06116],
   [0.83883,3.13837,0.06206],
   [0.83971,-2.42012,0.06296]
 ];
 return [{y:0,theta:0,size:.098,r:0},...lights.map(([y,theta,size])=>({y,theta,size,r:.012+.365*y}))];
}

// A loose arrangement along two intersecting arcs, from the nearest print to
// the smaller satellites. The composition turns upright on a portrait screen.
const paths=[
 [
   [0.48,0.456,0.35,-6],
   [0.254,0.257,0.229,-13],
   [0.364,0.117,0.126,9],
   [0.097,0.439,0.187,-10],
   [0.746,0.369,0.248,12],
   [0.642,0.812,0.25,-10],
   [0.258,0.727,0.254,9],
   [0.389,0.899,0.121,-6],
   [0.835,0.721,0.189,16],
   [0.926,0.525,0.158,9],
   [0.075,0.739,0.119,17],
   [0.574,0.12,0.192,-8],
   [0.344,0.582,0.116,19],
   [0.885,0.185,0.116,13],
   [0.515,0.77,0.121,8],
   [0.143,0.099,0.105,13]
 ],
 [
   [0.508,0.48,0.358,-5.5],
   [0.226,0.31,0.255,-9],
   [0.345,0.686,0.139,13],
   [0.175,0.79,0.2,-10],
   [0.731,0.28,0.231,12],
   [0.611,0.834,0.198,-14],
   [0.814,0.702,0.272,9],
   [0.4,0.1,0.122,-8],
   [0.413,0.873,0.184,11],
   [0.913,0.218,0.139,-15],
   [0.042,0.394,0.113,17],
   [0.623,0.121,0.12,12],
   [0.309,0.504,0.14,-15],
   [0.911,0.47,0.118,14],
   [0.696,0.593,0.116,-9],
   [0.142,0.128,0.146,9]
 ],
 [
   [0.494,0.517,0.363,-5],
   [0.209,0.427,0.208,13],
   [0.344,0.242,0.191,-12],
   [0.138,0.831,0.159,-5],
   [0.594,0.123,0.189,8],
   [0.875,0.614,0.207,-15],
   [0.715,0.327,0.255,13],
   [0.069,0.596,0.111,-17],
   [0.33,0.749,0.195,-14],
   [0.923,0.196,0.122,15],
   [0.18,0.108,0.14,12],
   [0.47,0.868,0.122,12],
   [0.677,0.718,0.191,13],
   [0.811,0.895,0.127,-10],
   [0.102,0.276,0.116,-12],
   [0.471,0.163,0.106,-10]
 ]
];
// Small albums use larger prints and fewer arcs. The first slot is the
// selected print. Each next opening reflects the arc and advances the order.
const compact=[
 [],
 [[.5,.5,.92,-4]],
 [[.298,.413,.57,-7],[.722,.597,.51,9]],
 [[.493,.505,.488,-5],[.151,.3,.315,-12],[.838,.649,.348,11]],
 [[.493,.397,.463,-4],[.172,.288,.337,-12],[.826,.565,.357,10],[.335,.806,.25,8]],
 [[.496,.484,.448,-5],[.195,.288,.307,-12],[.815,.293,.28,12],[.254,.755,.286,10],[.758,.75,.303,-11]],
 [[.482,.51,.438,-5],[.18,.319,.321,-13],[.807,.255,.30,11],[.241,.736,.243,9],[.763,.75,.302,-9],[.525,.119,.165,8]]
];
const middle=[
 [.492,.489,.41,-5],[.222,.242,.257,-11],[.796,.352,.276,13],
 [.257,.739,.273,10],[.733,.765,.25,-11],[.523,.127,.162,8],
 [.093,.546,.172,-15],[.91,.62,.166,12],[.497,.868,.16,-8],[.655,.245,.15,13]
];
const spreadOrder=[0,1,4,5,6,3,8,11,9,2,7,13,10,12,14,15];
function flightPath(count,pass){
 if(count<=6)return compact[count];
 if(count<=10)return middle;
 const full=paths[(Math.max(1,pass)-1)%paths.length];
 return spreadOrder.map(k=>full[k]);
}
function arrange(cards,s,focus,pass){
 const n=cards.length;
 if(!n)return;
 const portrait=s.w<s.h;
 const path=flightPath(n,pass);
 const width=Math.max(1,Math.min(s.w*(portrait?.938:.932),s.h*2.05,s.w-2*(s.safeX+5)));
 const up=Math.max(s.safeTop+52,portrait?Math.max(70,.107*s.h):Math.max(64,.102*s.h));
 const down=Math.max(s.safeBottom+56,portrait?Math.max(87,.118*s.h):Math.max(67,.146*s.h));
 const height=Math.max(1,s.h-up-down),unit=Math.sqrt(width*height/1.32);
 const horizontal=(s.w-width)/2;
 const rng=stream(824*(focus+7)+pass*1747);
 const first=focus>=0&&focus<n?focus:0;
 const order=cards.map((_,i)=>(i+first)%n);
 const list=order.map((id,k)=>{
   const item=cards[id];
   let [u,v,f,a]=path[k];
   if(n<=10&&pass>0&&pass%2===0){u=1-u;a=-a}
   if(n<=10&&pass>0&&pass%3===0)v=1-v;
   if(portrait)[u,v]=[v,1-u];
   if(k){
     u+=(rng()-.5)*.045;
     v+=(rng()-.5)*.058;
     a+=(rng()-.5)*5;
   }
   const depth=k?sat((f-.112)/Math.max(.21,path[0][2]-.112)):1;
   const side=f*unit*(n>=11?Math.pow(16/n,.35):1);
   return {item,k,depth,angle:a,ideal:side,
           u:horizontal+u*width,v:up+v*height,
           w:item.fw,h:item.fh,weight:k?(1.23-depth*.95):n===2?.77:.048};
 });
 const margin=Math.min(width*.03,height*.03,Math.max(3,unit*.008));
 let scale=1;
 // Allow for the maximum swing, pointer parallax and slow drift. First
 // clamp individual prints, then solve overlaps by moving neighbours.
 for(const q of list){
   const tilt=(Math.abs(q.angle)+2.5)*Math.PI/180;
   q.bw=q.w*cos(tilt)+q.h*sin(tilt);
   q.bh=q.h*cos(tilt)+q.w*sin(tilt);
   q.drift=Math.min(Math.min(width,height)*.04,unit*(.006+.004*(1-q.depth)));
   q.padX=q.drift*(.88+1.2*q.depth)+margin*.55;
   q.padY=q.drift*(.91+1.1*q.depth)+margin*.55;
   q.ideal=Math.min(q.ideal,(width-2*q.padX)/q.bw,(height-2*q.padY)/q.bh);
 }
 for(let attempt=0;attempt<16;attempt++){
   for(const q of list){
     q.size=q.ideal*scale;
     q.rx=.5*q.size*q.bw+q.padX;
     q.ry=.5*q.size*q.bh+q.padY;
     q.x=q.u;q.y=q.v;
   }
   let overlap=0;
   for(let count=0;count<84;count++){
     overlap=0;
     for(let i=0;i<n;i++){
       const a=list[i];
       const pull=.083*sat(1-count/41);
       a.x+=(a.u-a.x)*pull;a.y+=(a.v-a.y)*pull;
       a.x=Math.max(horizontal+a.rx,Math.min(horizontal+width-a.rx,a.x));
       a.y=Math.max(up+a.ry,Math.min(up+height-a.ry,a.y));
       for(let j=0;j<i;j++){
         const b=list[j],dx=a.x-b.x,dy=a.y-b.y;
         const ox=a.rx+b.rx-Math.abs(dx),oy=a.ry+b.ry-Math.abs(dy);
         if(ox<=0||oy<=0)continue;
         overlap=Math.max(overlap,Math.min(ox,oy));
         const split=a.weight/(a.weight+b.weight);
         if(ox<oy){
           const shift=(dx<0?-1:1)*ox;
           a.x+=split*shift;b.x-=(1-split)*shift;
         }else{
           const shift=(dy<0?-1:1)*oy;
           a.y+=split*shift;b.y-=(1-split)*shift;
         }
       }
     }
     if(overlap<.08&&(count>44||count===0))break;
   }
   let overflow=0;
   for(const a of list){
     overflow=Math.max(overflow,horizontal+a.rx-a.x,a.x+a.rx-horizontal-width,up+a.ry-a.y,a.y+a.ry-up-height);
   }
   if(overlap<margin*.64&&overflow<margin*.45)break;
   scale*=.95;
 }
 for(const q of list){
   const item=q.item;
   item.scene=q;
   item.el.style.setProperty("--straight",(-q.angle)+"deg");
   item.el.style.setProperty("--depth",q.depth.toFixed(3));
   item.el.style.setProperty("--pad",(q.size*.046)+"px");
   item.el.style.width=(q.size*q.w)+"px";
   item.el.style.height=(q.size*q.h)+"px";
   item.el.classList.toggle("picked",q.k===0);
 }
}
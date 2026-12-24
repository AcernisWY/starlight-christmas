"use strict";
const StarProject = (() => {
  const samples = JSON.parse(document.querySelector("#samples").textContent);
  let resources;
  function attachViewer(){
    const node=document.getElementById("resources");
    resources=JSON.parse(node.textContent);
    node.remove();
    document.dispatchEvent(new Event("viewerready"));
  }
  const limits = {name:28, year:4, intro:20, heading:32, message:240, sign:40, when:16, label:16, end:16};
  const MiB = 1024 * 1024;
  const kind = "starlight-christmas";
  const year = String(new Date().getFullYear());
  const initial = {
    name:"我的圣诞夜", year, intro:"愿今夜的星光，照亮每一个心愿",
    heading:"Merry Christmas", message:"雪落在窗前，星星挂上树梢。\n愿你每个冬夜，都有温暖的灯光。",
    sign:"圣诞快乐", when:"", label:"离见面还有", end:"见面的时间到了"
  };
  function example(){
    return {kind,version:1,letter:{...initial},demo:true,
      items:samples.map(item=>({...item,small:item.large}))};
  }

  function checkSize(items){
    const total=items.reduce((n,item)=>n + item.large.length + item.small.length,0);
    if(total>64*MiB)throw Error("素材合计过大，请缩短视频或减少文件。处理后总量上限约 48 MB。");
    if(items.length>16)throw Error("最多放入 16 张照片或视频。");
  }

  const invalid=()=>{throw Error("无法读取作品，请选择从本编辑器导出的网页或 JSON 草稿。")};
  function checkMedia(value,video=false){
    if(typeof value!=="string"||value.length<30||value.length>40*MiB+100)invalid();
    const pattern=video?/^data:video\/(?:mp4|webm);base64,/:/^data:image\/(?:webp|jpeg|png|avif|gif);base64,/;
    if(!pattern.test(value)||/[^a-zA-Z0-9+/=]/.test(value.slice(value.indexOf(",")+1)))invalid();
    return value;
  }

  function validate(raw){
    if(raw?.kind!==kind||raw.version!==1||!raw.letter||!Array.isArray(raw.items)||raw.items.length>16)invalid();
    const letter={};
    for(const [key,max] of Object.entries(limits)){
      const val=raw.letter[key]??initial[key];
      if(typeof val!=="string"||val.length>max)invalid();
      letter[key]=val;
    }
    const items=raw.items.map(entry=>{
      const {w,h,small,large,duration}=entry||{};
      if(![w,h].every(n=>Number.isInteger(n)&&n>=1&&n<=64000)||w*h>64000000)invalid();
      const item={w,h,small:checkMedia(small),large:checkMedia(large,!!duration)};
      if(duration!=null){
        if(!Number.isFinite(duration)||duration<=0)invalid();
        item.duration=duration;
      }
      return item;
    });
    checkSize(items);
    const demo=!!raw.demo&&items.length===samples.length&&items.every((it,i)=>it.large===samples[i].large);
    return {kind,version:1,letter,items,demo};
  }

  // Extract plain JSON only. Never render imported HTML, templates, or scripts.
  function block(source,tag){
    const start=source.indexOf(tag);
    if(start<0)invalid();
    const end=source.indexOf("<\/script>",start+tag.length);
    if(end<0)invalid();
    return JSON.parse(source.slice(start+tag.length,end));
  }
  function legacy(source){
    const items=block(source,'<script type="application/json" id="media">');
    const start=source.indexOf('<header>');
    if(start<0)invalid();
    const before=source.slice(start,start+24000);
    const field=(regex,defaultText="")=>before.match(regex)?.[1]??defaultText;
    const letter={...initial,name:field(/<title>([^<]{1,28})<\/title>/,"星光圣诞夜").split(" · ")[0],
      intro:field(/<div class="greet">[\s\S]*?<p>([^<]{0,20})<\/p>/),
      sign:field(/<p class="dedication">([^<]{0,40})<\/p>/),
      when:field(/data-meeting="(\d{4}-\d\d-\d\dT\d\d:\d\d)/),
      year:field(/CHRISTMAS <span>(\d{4})<\/span>/,year),message:""};
    return validate({kind,version:1,items,letter});
  }

  async function read(file){
    if(file.size>70*MiB)throw Error("作品文件过大，请选择小于 70 MB 的草稿或成品网页。");
    const source=await file.text();
    const type='<script id="starlight-project" type="application/json">';
    try{
      if(source.trimStart().startsWith("{"))return validate(JSON.parse(source));
      if(source.includes(type))return validate(block(source,type));
      return legacy(source);
    }catch(e){if(e instanceof SyntaxError)invalid();throw e}
  }
  function html(project){
    // Same-origin previews read a snapshot from the frame. Only the exported
    // file needs to serialize all the photos and videos into the document.
    if(!project)return resources.viewer.replace("__STAR_PROJECT__","null");
    // Prevent any part of an author's text from terminating the JSON element.
    const data=JSON.stringify(project).replace(/</g,"\\u003C").replace(/>/g,"\\u003E").replace(/&/g,"\\u0026");
    return resources.viewer.replace("__STAR_PROJECT__",()=>data);
  }
  function website(source){
    return StarZip.pack({
      "index.html":source,
      "README.md":"# 星光圣诞夜\n\n双击 index.html 即可离线打开。若需生成链接，可将 index.html 放到静态网站的根目录，所有能访问网站的人都可提取文件中包含的素材。\n\n要继续编辑，请打开 https://acerniswy.github.io/starlight-christmas/ 或离线编辑器，点击「打开作品」，选择 index.html 即可。所有内容都在本机处理。\n\n编辑器及源代码 https://github.com/AcernisWY/starlight-christmas\n\n代码采用 MIT 许可。请尊重内容创作者的权利，文字和素材的使用需另行获得授权。",
      "LICENSE.txt":resources.license
    });
  }

  // One local snapshot per editor address. File downloads remain the durable copy.
  let connection;
  function db(){
    if(!connection)connection=new Promise((resolve,reject)=>{
      const req=indexedDB.open("starlight-studio",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("projects");
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error("blocked"));
      req.onsuccess=()=>resolve(req.result);
    });
    return connection;
  }
  async function draft(action,value){
    const store=await db();
    return new Promise((resolve,reject)=>{
      const tx=store.transaction("projects",action==="get"?"readonly":"readwrite");
      const table=tx.objectStore("projects");
      const req=action==="put"?table.put(value,location.pathname):table[action](location.pathname);
      tx.oncomplete=()=>{
        try{resolve(action==="get"&&req.result?validate(req.result):undefined)}
        catch(err){reject(err)}
      };
      tx.onerror=tx.onabort=()=>reject(tx.error);
    });
  }
  return {attachViewer,example,html,read,draft,website,checkSize,limits};
})();

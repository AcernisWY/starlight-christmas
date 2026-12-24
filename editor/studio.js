"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const editor=StarProject,stage=$("stage"),canvas=$("canvas");
  const fields=Object.keys(editor.limits);
  const isNarrow=()=>matchMedia("(max-width:840px)").matches;
  let project=editor.example(),index=0,replaceAt=-1,dragFrom=-1,phone=isNarrow(),pendingCard=false;
  let busy=false,saveTimer,toastTimer,exportFile,exportSource,revision=0,changed=false,autoOK=true;
  let controlsReady=false,viewerReady=false,protectDraft=false;
  $("retry").onclick=async e=>{
    if(!changed&&!busy)return;
    e.preventDefault();
    if(busy){notify("请等素材处理完成后再重新加载");return}
    if(await ask("重新加载编辑器？","最近的修改可能还没有保存。请先点「保存草稿」下载文件。","重新加载"))location.reload();
  };
  function notify(text){
    clearTimeout(toastTimer);
    $("toast").textContent=text;
    $("toast").hidden=false;
    toastTimer=setTimeout(()=>$("toast").hidden=true,3800);
  }
  function setStatus(text){$("status").textContent=text}
  function ask(title,text,action){
    return new Promise(resolve=>{
      const dialog=$("confirm");
      $("confirmTitle").textContent=title;
      $("confirmText").textContent=text;
      $("accept").textContent=action;
      $("accept").onclick=()=>dialog.close("yes");
      $("cancel").onclick=()=>dialog.close("no");
      dialog.returnValue="";
      dialog.addEventListener("close",()=>resolve(dialog.returnValue==="yes"),{once:true});
      dialog.showModal();
      $("cancel").focus();
    });
  }
  async function work(text,fn){
    if(busy)return;
    busy=true;
    $("workingText").textContent=text;
    $("working").hidden=false;
    document.querySelector(".top").inert=true;
    document.querySelector(".workspace").inert=true;
    try{await fn()}catch(err){notify(err?.message||"操作失败，请重试。")}
    finally{
      busy=false;
      $("working").hidden=true;
      document.querySelector(".top").inert=false;
      document.querySelector(".workspace").inert=false;
    }
  }
  function fileName(){
    const clean=project.letter.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,"").trim().replace(/\.+$/g,"");
    return (clean&&!/^(nul|aux|prn|con|com\d|lpt\d)(\.|$)/i.test(clean))?clean:"星光圣诞夜";
  }
  function download(file,name){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(file);a.download=name;
    document.body.append(a);
    a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }

  async function saveLocal(token){
    if(protectDraft||!changed||token!==revision)return;
    clearTimeout(saveTimer);
    try{
      await editor.draft("put",project);
      if(revision===token){
        autoOK=true; changed=false;
        setStatus("已自动保存到本机");
      }
    }catch{
      autoOK=false;
      setStatus("无法自动保存，请下载草稿");
    }
  }
  function dirty(){
    clearTimeout(saveTimer);revision++;changed=true;
    if(protectDraft){setStatus("请手动保存草稿");return}
    setStatus("正在保存…");
    const token=revision;
    saveTimer=setTimeout(()=>saveLocal(token),520);
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&changed)saveLocal(revision)});
  window.addEventListener("beforeunload",event=>{
    if((!autoOK&&changed)||busy){event.preventDefault();event.returnValue=""}
  });

  // Preview and export use the same viewer. Resize its viewport without
  // changing the paper layout or the actual gift file.
  function sizePreview(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w<3||h<3)return;
    const pad=phone?(isNarrow()?0:32):0;
    let width=phone?393:w,height=phone?852:h;
    if(!phone&&width/height<1.20)height=width/1.24;
    if(phone&&isNarrow()){
      width=393;height=Math.min(852,Math.max(535,393*h/w));
    }
    if(!phone&&width<970){height*=1050/width;width=1050}
    const scale=Math.min((w-pad)/width,(h-pad)/height,phone?1.28:1);
    Object.assign($("screen").style,{width:width+"px",height:height+"px",
      transform:"translate(-50%,-50%) scale("+scale+")"});
    canvas.classList.toggle("portrait",phone);
    $("desktop").setAttribute("aria-pressed",String(!phone));
    $("phone").setAttribute("aria-pressed",String(phone));
  }
  if(window.ResizeObserver)new ResizeObserver(sizePreview).observe(canvas);
  else window.addEventListener("resize",sizePreview);
  $("desktop").onclick=()=>{phone=false;sizePreview()};
  $("phone").onclick=()=>{phone=true;sizePreview()};
  function expand(){
    const full=document.body.classList.toggle("enlarged");
    $("expand").title=full?"返回编辑":"大屏预览";
    $("expand").setAttribute("aria-label",$("expand").title);
    document.querySelector(".top").inert=full;
    document.querySelector(".panel").inert=full;
    sizePreview();
  }
  $("expand").onclick=expand;
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&document.body.classList.contains("enlarged"))expand();
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"&&!document.querySelector("dialog[open]")){
      e.preventDefault();$("save").click();
    }
  });
  function preview(){
    if(!viewerReady||!controlsReady)return;
    pendingCard=false;
    clearTimeout(window.startupTimer);
    $("startupText").textContent="正在点亮星光…";
    $("retry").hidden=true;
    window.startupTimer=setTimeout(()=>{
      $("startup").hidden=false;
      $("startupText").textContent="预览暂时无法显示，仍可保存草稿";
      $("retry").hidden=false;
      $("retry").textContent="重新预览";
      $("retry").onclick=e=>{e.preventDefault();preview()};
    },7500);
    stage.previewProject={...project,items:project.items.slice(),letter:{...project.letter}};
    stage.srcdoc=editor.html();
  }
  document.addEventListener("viewerready",()=>{
    viewerReady=true;
    $("send").disabled=$("viewCard").disabled=false;
    document.querySelector(".previewbar").inert=false;
    preview();
  },{once:true});
  function showCard(){
    const doc=stage.contentDocument;
    if(!doc?.querySelector("#wish")){pendingCard=true;return}
    if(doc.querySelector("#viewer").open){pendingCard=true;doc.querySelector("#viewer .close").click();setTimeout(()=>{if(pendingCard)showCard()},370);return}
    if(!doc.querySelector("#wish").classList.contains("show")){
      const active=document.activeElement;
      doc.querySelector("#greeting").click();
      if(active&&active!==stage&&active!==document.body)active.focus({preventScroll:true});
    }
    pendingCard=false;
    if(isNarrow())document.querySelector(".preview").scrollIntoView({block:"center",behavior:"smooth"});
  }
  stage.onload=()=>{
    if(stage.contentDocument?.documentElement.dataset.ready!=="true")return;
    clearTimeout(window.startupTimer);
    $("startup").hidden=true;
    stage.contentWindow.updateLetter?.(project.letter);
    stage.contentWindow.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&document.body.classList.contains("enlarged")&&!stage.contentDocument.querySelector("dialog[open]"))expand();
    });
    if(pendingCard)showCard();
  };
  $("redo").onclick=preview;
  $("viewCard").onclick=showCard;
  function tab(card){
    $("mediaTab").setAttribute("aria-pressed",String(!card));
    $("cardTab").setAttribute("aria-pressed",String(card));
    $("mediaPanel").hidden=card;$("cardPanel").hidden=!card;
    document.querySelector(".panelbody").scrollTop=0;
    if(!card&&stage.contentDocument?.querySelector("#wish")?.open)stage.contentDocument.querySelector("#wish .close").click();
  }
  $("cardTab").onclick=()=>tab(true);
  $("mediaTab").onclick=()=>tab(false);
  function updateFields(){
    $("compactName").value=$("name").value;
    $("chars").textContent=$("message").value.length+" / 240";
    $("timerFields").hidden=!$("timer").checked;
    $("past").hidden=!$("timer").checked||!$("when").value||Date.parse($("when").value+":00+08:00")>Date.now();
    $("name").style.width=Math.max(5,Math.min(16,Array.from($("name").value).reduce((sum,c)=>sum+(c.charCodeAt(0)>255?1:.65),1)))+"em";
  }
  function form(){
    for(const k of fields)$(k).value=project.letter[k];
    $("timer").checked=!!project.letter.when;
    if(!$("when").value){
      const now=new Date(Date.now()+8*3600*1000);
      let year=now.getUTCFullYear();
      if(Date.UTC(year,11,25)<=now.getTime())year++;
      $("when").value=year+"-12-25T00:00";
    }
    updateFields();
  }
  function edit(e){
    for(const k of fields)project.letter[k]=$(k).value;
    if(!$("timer").checked)project.letter.when="";
    updateFields();dirty();
    stage.contentWindow.updateLetter?.(project.letter);
    const doc=stage.contentDocument;
    const card=doc?.querySelector("#wish");
    if(["intro","year"].includes(e.target.id)&&card?.open)doc.querySelector("#wish .close").click();
    if(!isNarrow()&&["heading","message","sign","timer","when","label","end"].includes(e.target.id)&&!card?.classList.contains("show"))showCard();
  }
  $("compactName").oninput=e=>{$("name").value=e.target.value;edit(e)};
  for(const k of fields.concat("timer"))$(k).addEventListener("input",edit);

  function select(i){
    index=i;
    Array.from($("grid").children).forEach((el,n)=>el.setAttribute("aria-pressed",String(n===i)));
    const item=project.items[i];
    $("replace").disabled=$("remove").disabled=!item;
    $("rotate").disabled=!item||!!item.duration;
    $("earlier").disabled=!item||i===0;
    $("later").disabled=!item||i>=project.items.length-1;
  }
  function move(from,to){
    if(to<0||from<0||to>=project.items.length||from===to)return;
    project.items.splice(to,0,...project.items.splice(from,1));
    commit(to);
  }
  function grid(){
    const items=project.items;
    $("total").textContent=items.length+" / 16";
    $("verb").textContent=items.length?"拖动旋转圣诞树，轻点展开照片":"拖动旋转圣诞树，轻点打开贺卡";
    $("clear").disabled=!items.length;
    $("demoNote").hidden=!project.demo;
    $("localNote").hidden=project.demo;
    $("add").disabled=items.length>=16;
    $("addLabel").textContent=items.length>=16?"已放满 16 项":project.demo?"选择照片或视频":"添加照片或视频";
    $("addNote").textContent=items.length>=16?"可选中一项进行替换":"支持多选，也可以拖到这里";
    $("grid").replaceChildren(...items.map((item,i)=>{
      const button=document.createElement("button");
      button.className="tile";button.draggable=true;
      button.setAttribute("aria-label","选择第 "+(i+1)+" 项"+(item.duration?"视频":"照片"));
      const img=document.createElement("img");img.src=item.small;img.alt="";img.draggable=false;
      const n=document.createElement("em");n.textContent=String(i+1).padStart(2,"0");
      button.append(img,n);
      if(item.duration){
        const b=document.createElement("b");
        b.textContent="▶ "+Math.floor(item.duration/60)+":"+String(Math.floor(item.duration%60)).padStart(2,"0");
        button.append(b);
      }
      button.onclick=()=>select(i);
      button.ondblclick=()=>{select(i);$("replace").click()};
      button.ondragstart=e=>{dragFrom=i;e.dataTransfer.setData("text/plain",String(i));e.dataTransfer.effectAllowed="move";button.classList.add("dragging")};
      button.ondragover=e=>{if(dragFrom>=0){e.preventDefault();button.classList.add("over")}};
      button.ondragleave=()=>button.classList.remove("over");
      button.ondrop=e=>{if(dragFrom>=0){e.preventDefault();button.classList.remove("over");move(dragFrom,i);dragFrom=-1}};
      button.ondragend=()=>{dragFrom=-1;button.classList.remove("dragging","over")};
      return button;
    }));
    select(Math.max(0,Math.min(index,items.length-1)));
  }
  function commit(at){
    index=at;project.demo=false;grid();preview();dirty();
  }
  function choose(at){
    replaceAt=at;
    $("picker").multiple=at<0;
    $("picker").value="";$("picker").click();
  }
  $("add").onclick=()=>choose(-1);
  $("replace").onclick=()=>choose(index);
  $("rotate").onclick=()=>work("正在旋转照片…",async()=>{
    const replacement=await StarMedia.rotate(project.items[index]);
    const items=project.items.slice();items[index]=replacement;
    editor.checkSize(items);project.items=items;commit(index);
  });
  $("earlier").onclick=()=>move(index,index-1);
  $("later").onclick=()=>move(index,index+1);
  $("remove").onclick=()=>{project.items.splice(index,1);commit(index)};
  $("clear").onclick=async()=>{
    if(project.demo||await ask("清空树上的影像？","只移除当前作品里的照片和视频，原始文件不受影响。","清空")){
      project.items=[];commit(0);
    }
  };

  async function addFiles(files,at){
    if(!files.length)return;
    const base=project.demo&&at<0?[]:project.items.slice();
    if((at<0&&base.length+files.length>16)||(at>=0&&files.length!==1)){
      notify("最多放入 16 项，请减少选择的文件数量。");return;
    }
    await work("正在准备素材…",async()=>{
      const selected=at>=0?at:base.length;
      for(let n=0;n<files.length;n++){
        $("workingText").textContent="正在读取素材  "+(n+1)+" / "+files.length;
        const item=await StarMedia.read(files[n]);
        if(at>=0)base[at]=item;
        else base.push(item);
        editor.checkSize(base);
      }
      project.items=base;commit(selected);
      notify(at>=0?"已替换第 "+(at+1)+" 项":"已添加 "+files.length+" 项素材");
    });
  }
  $("picker").onchange=e=>addFiles([...e.target.files],replaceAt);
  window.addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("Files"))e.preventDefault()});
  window.addEventListener("drop",e=>{if(e.dataTransfer.files.length)e.preventDefault()});
  $("add").ondragover=e=>{if(e.dataTransfer.types.includes("Files")){e.preventDefault();$("add").classList.add("isover")}};
  $("add").ondragleave=()=>$("add").classList.remove("isover");
  $("add").ondrop=e=>{e.preventDefault();$("add").classList.remove("isover");addFiles([...e.dataTransfer.files],-1)};

  function render(){
    index=0;form();grid();tab(false);sizePreview();preview();
  }
  $("reset").onclick=async()=>{
    if(!await ask("恢复示例作品？","这将清除本机暂存的作品。需要保留时，请先下载草稿。","恢复示例"))return;
    clearTimeout(saveTimer);revision++;changed=false;
    project=editor.example();render();
    try{await editor.draft("delete");protectDraft=false;autoOK=true;setStatus("已恢复示例")}
    catch{setStatus("本机存储不可用")}
  };
  $("import").onclick=()=>{$("openFile").value="";$("openFile").click()};
  $("openFile").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    if((!project.demo||revision>0)&&!await ask("打开另一件作品？","将替换这里的内容。需要保留当前编辑时，请先保存草稿。","打开"))return;
    await work("正在打开作品…",async()=>{
      const obj=await editor.read(file);
      project=obj;render();dirty();notify("作品已打开，可以继续编辑");
    });
  };
  $("save").onclick=()=>{
    download(new Blob([JSON.stringify(project)],{type:"application/json"}),fileName()+".starlight.json");
    notify("已生成草稿，之后可通过「打开作品」继续编辑");
  };
  $("send").onclick=()=>{
    if(!$("year").validity.valid||!$("year").value||($("timer").checked&&(!$("when").validity.valid||!project.letter.when))){
      tab(true);notify("请检查年份及倒计时的日期和时间。");return;
    }
    if(!project.letter.when&&![project.letter.heading,project.letter.message,project.letter.sign].some(s=>s.trim())){
      tab(true);notify("请填写贺卡标题、祝福或落款。");return;
    }
    exportSource=editor.html(project);
    exportFile=new File([exportSource],fileName()+".html",{type:"text/html"});
    $("fileName").textContent=exportFile.name;
    const n=project.items.length,v=project.items.filter(it=>it.duration).length;
    $("fileSize").textContent=(exportFile.size/1048576).toFixed(1)+" MB · "+(n-v)+" 张照片 · "+v+" 段视频";
    $("share").hidden=true;
    try{$("share").hidden=!(navigator.share&&navigator.canShare?.({files:[exportFile]}))}catch{}
    $("sendNote").textContent="请用浏览器打开成品。iPhone 文件预览和部分聊天应用无法播放动画，建议分享已发布的网页链接。";
    $("export").querySelector("details").open=false;
    $("export").showModal();
  };
  $("download").onclick=()=>{
    download(exportFile,exportFile.name);
    $("sendNote").textContent="请在下载列表中找到这个 HTML 文件，直接发送给对方。若聊天应用拦截，可发送下方 ZIP 包。";
  };
  $("share").onclick=async()=>{
    try{await navigator.share({files:[exportFile],title:project.letter.name})}
    catch(e){if(e.name!=="AbortError")$("sendNote").textContent="此设备未能直接分享，请下载成品网页后作为文件发送。"}
  };
  $("zip").onclick=()=>{
    try{download(editor.website(exportSource),exportFile.name.slice(0,-5)+".zip")}
    catch(e){$("sendNote").textContent=e.message}
  };
  $("export").onclose=()=>{exportFile=exportSource=null};
  $("help").onclick=()=>$("guide").showModal();
  for(const dialog of document.querySelectorAll("dialog")){
    dialog.querySelectorAll("button.close,button.closeGuide").forEach(button=>button.onclick=()=>dialog.close());
    dialog.addEventListener("click",e=>{
      if(e.target!==dialog)return;
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
    });
  }
  // A suspended Safari storage request must never lock the entire editor.
  // If recovery times out, leave the old snapshot alone for this session.
  async function start(){
    let timer;
    try{
      const timeout=new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error("storage timeout")),1500);
      });
      const local=await Promise.race([editor.draft("get"),timeout]);
      if(local)project=local;
      setStatus(local?"已恢复本机草稿":"素材仅在本机处理");
    }catch{
      protectDraft=true;autoOK=false;
      setStatus("请手动保存草稿");
      notify("本机草稿暂时无法读取，编辑后请点「保存草稿」");
    }finally{clearTimeout(timer)}
    controlsReady=true;
    document.body.classList.remove("starting");
    document.querySelector(".top").inert=false;
    document.querySelector(".panel").inert=false;
    if(!viewerReady&&$("retry").hidden)$("startupText").textContent="正在加载预览，可以先编辑照片和贺卡";
    render();
  }
  start();
})();

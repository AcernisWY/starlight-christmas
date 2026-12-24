// Run with Playwright WebKit. This simulates a phone viewport, not iOS hardware.
const {webkit,devices}=require("playwright");
const {readFileSync}=require("node:fs");
const {createServer}=require("node:http");
const {join}=require("node:path");
const assert=require("node:assert/strict");

async function main(){
  const root=join(__dirname,"..");
  const documentBytes=readFileSync(join(root,"index.html"));
  const pause=documentBytes.indexOf('id="resources"')+45;
  assert.ok(pause>0&&pause<180000,"editor initialization must stay near the start");
  assert.ok(documentBytes.length<520000,"keep the web edition small");
  let finish;
  const server=createServer((req,res)=>{
    if(req.url!=="/"&&req.url!=="/slow"){res.writeHead(404);res.end();return}
    res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Content-Length":documentBytes.length});
    if(req.url==="/slow"){
      res.write(documentBytes.subarray(0,pause));
      finish=()=>res.end(documentBytes.subarray(pause));
    }else res.end(documentBytes);
  });
  const browser=await webkit.launch();
  try{
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const origin="http://127.0.0.1:"+server.address().port;
    const errors=[];
    const phone=async()=>{
      const page=await browser.newPage({...devices["iPhone 15"],viewport:{width:393,height:722},deviceScaleFactor:3});
      page.on("pageerror",error=>errors.push(error.message));
      page.setDefaultTimeout(12000);
      return page;
    };
    const page=await phone();
    await page.goto(origin+"/slow",{waitUntil:"commit"});
    await page.waitForSelector(".tile");
    assert.equal(await page.locator(".tile").count(),8);
    assert.equal(await page.getAttribute("#phone","aria-pressed"),"true");
    assert.equal(await page.isDisabled("#send"),true);
    assert.equal(await page.isVisible("#startup"),true);
    await page.tap("#cardTab");
    await page.fill("#message","窗外有雪，树上有星星。");
    await page.waitForSelector("#retry");
    finish();
    await page.locator("#startup").waitFor({state:"hidden"});
    assert.equal(await page.isEnabled("#send"),true);
    await page.tap("#viewCard");
    const frame=page.frameLocator("#stage");
    await frame.locator("#wish.show").waitFor();
    assert.equal(await frame.locator(".message").textContent(),"窗外有雪，树上有星星。");
    await page.tap("#mediaTab");
    await page.setInputFiles("#picker",[join(root,"demo/01.webp"),join(root,"demo/02.webp")]);
    await page.waitForFunction(()=>document.querySelectorAll(".tile").length===2);
    await frame.locator(".print:nth-child(3)").waitFor({state:"detached"});
    await frame.locator("#tree").tap({force:true});
    await frame.locator("#world.spread").waitFor();
    await frame.locator("#gather").tap();
    await frame.locator("#fire").tap();
    await page.tap("#send");
    const download=page.waitForEvent("download");
    await page.tap("#download");
    const file=await download;
    assert.equal(await file.failure(),null);
    const html=readFileSync(await file.path(),"utf8");
    assert.ok(html.includes("窗外有雪，树上有星星。"));
    const recipient=await phone();
    await recipient.route(origin+"/card",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:html}));
    await recipient.goto(origin+"/card");
    await recipient.tap("#gallery");
    await recipient.waitForFunction(()=>document.querySelector("#photo-stage img")?.naturalWidth===1120);
    assert.equal(await recipient.locator(".print").count(),2);
    await recipient.close();
    await page.close();
    console.log("PASS  WebKit phone: stalled download, retry prompt, early edits, tree, photos, fireworks, export and recipient.");

    const blocked=await phone();
    await blocked.addInitScript(()=>{
      window.ResizeObserver=undefined;
      window.storageCalls=0;
      IDBFactory.prototype.open=()=>{window.storageCalls++;return {}};
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        if(type==="webgl")return {createProgram(){throw Error("GPU unavailable")}};
        return get.call(this,type,...args);
      };
    });
    await blocked.goto(origin+"/");
    await blocked.waitForSelector(".tile");
    await blocked.locator("#startup").waitFor({state:"hidden"});
    assert.equal(await blocked.locator("#status").textContent(),"请手动保存草稿");
    assert.equal(await blocked.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const stage=blocked.frameLocator("#stage");
    await stage.locator("#greeting").tap();
    await stage.locator("#wish.show").waitFor();
    await blocked.tap("#cardTab");
    await blocked.fill("#message","本机存储不可用时仍可编辑。");
    await blocked.waitForTimeout(700);
    assert.equal(await blocked.evaluate(()=>window.storageCalls),1);
    assert.equal(await stage.locator(".message").textContent(),"本机存储不可用时仍可编辑。");
    assert.deepEqual(errors,[]);
    console.log("PASS  Blocked storage, no ResizeObserver and failed GPU initialization still allow preview and editing.");
  }finally{
    await browser.close();
    server.close();
  }
}
main().catch(e=>{console.error(String(e.stack).slice(0,1200));process.exitCode=1});

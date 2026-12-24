// Optional developer smoke test. Requires Playwright, not needed to run the editor.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {mkdtemp, readFile, rm}=require("node:fs/promises");
const {join,resolve}=require("node:path");
const {tmpdir}=require("node:os");
const {pathToFileURL}=require("node:url");
const root=resolve(__dirname,"..");
const fileURL=(path)=>pathToFileURL(path).href;
const cardText="圣诞快乐！\n星光 & 雪花 <3";
const main=async()=>{
  const temp=await mkdtemp(join(tmpdir(),"starlight-test-"));
  const browser=await chromium.launch({
    executablePath:process.env.CHROME_PATH||undefined,
    args:["--disable-audio-output"]
  });
  try{
    const context=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:1320,height:820}});
    const page=await context.newPage();
    const issues=[];
    page.on("pageerror",e=>issues.push(e.message));
    page.on("request",r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
    page.setDefaultTimeout(10000);
    const click=s=>page.locator(s).click();
    const snapshot=async (selector,file)=>{
      const event=page.waitForEvent("download");
      await click(selector);
      const dl=await event;
      assert.equal(await dl.failure(),null);
      await dl.saveAs(join(temp,file));
      return readFile(join(temp,file));
    };
    const editor=fileURL(join(root,"index.html"));
    await page.goto(editor);
    await page.waitForSelector(".tile");
    assert.equal(await page.locator(".tile").count(),8);
    const example=i=>join(root,"demo",String(i).padStart(2,"0")+".webp");
    const choose=async (selector,files)=>{
      const queue=page.waitForEvent("filechooser");await click(selector);
      await (await queue).setFiles(files);
      await page.locator("#working").waitFor({state:"hidden"});
    };
    const checkGrid=async n=>page.waitForFunction(expected=>document.querySelectorAll(".tile").length===expected,n);
    await choose("#add",[example(1),example(2),example(5)]);
    await checkGrid(3);
    const source=()=>page.locator(".tile[aria-pressed=true] img").getAttribute("src");
    const first=await source();
    await click("#later");
    assert.equal(await page.locator(".tile:nth-child(2)").getAttribute("aria-pressed"),"true");
    await click("#rotate");
    await page.locator("#working").waitFor({state:"hidden"});
    assert.notEqual(await source(),first);
    await choose("#replace",example(3));
    await click("#earlier");
    await click(".tile:last-child");
    await click("#remove");
    await checkGrid(2);
    await click("#cardTab");
    await page.fill("#name","冬日的信");
    await page.fill("#sign","一颗星星");
    await page.fill("#intro","一盏灯，一场雪");
    await page.fill("#heading","冬夜快乐");
    await page.fill("#message",cardText);
    await click(".switch i");
    await page.fill("#when","2099-12-24T20:30");
    await page.fill("#label","离冬夜还有");
    await click("#viewCard");
    await page.frameLocator("#stage").locator("#wish.show").waitFor();
    await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("已自动保存"));
    const draft=JSON.parse(await snapshot("#save","sample.json"));
    assert.equal(draft.items.length,2);
    assert.equal(draft.letter.message,cardText);
    assert.ok(draft.items[0].w>draft.items[0].h);
    await page.reload();
    await checkGrid(2);
    assert.equal(await page.inputValue("#sign"),"一颗星星");
    await click("#send");
    const html=(await snapshot("#download","sample.html")).toString();
    assert.ok(!html.includes('id="picker"'));
    assert.ok(!html.includes('id="resources"'));
    assert.ok(!html.includes('assets/solstice.webp'));
    await click("#export summary");
    const bundle=await snapshot("#zip","site.zip");
    assert.ok(bundle.includes(Buffer.from(html)));
    await page.goto(fileURL(join(temp,"sample.html")));
    await page.locator("#tree").waitFor();
    assert.equal(await page.locator(".print").count(),2);
    await click("#greeting");
    await page.locator("#wish.show").waitFor();
    assert.equal(await page.textContent(".message"),cardText);
    assert.equal(await page.textContent("#meeting-label"),"离冬夜还有");
    const sec=await page.textContent("[data-unit=seconds]");
    await page.waitForFunction(t=>document.querySelector("[data-unit=seconds]").textContent!==t,sec);
    await page.keyboard.press("Escape");
    await page.locator("#wish").waitFor({state:"hidden"});
    await click("#gallery");
    await page.waitForFunction(()=>document.querySelector("#photo-stage img")?.naturalWidth>0);
    for(const name of ["sample.json","sample.html"]){
      await page.goto(editor);
      await page.waitForSelector(".tile");
      await click("#reset");await click("#accept");await checkGrid(8);
      await choose("#import",join(temp,name));
      if(await page.locator("#confirm").isVisible())await click("#accept");
      await checkGrid(2);
      assert.equal(await page.inputValue("#message"),cardText);
      assert.equal(await page.inputValue("#when"),draft.letter.when);
    }
    await click("#mediaTab");await click("#clear");await click("#accept");await checkGrid(0);
    await click("#cardTab");await click(".switch i");
    await click("#send");await snapshot("#download","plain.html");
    await page.goto(fileURL(join(temp,"plain.html")));
    await click("#greeting");await page.locator("#wish.show").waitFor();
    assert.equal(await page.locator("#countdown").isVisible(),false);
    assert.equal(await page.locator("#gallery").isVisible(),false);
    assert.deepEqual(issues,[]);
    console.log("PASS  Offline editor, uploads, rotation, replace, ordering, persistence, JSON, HTML, ZIP, reimport, timer, card-only mode.");
  } finally {
    await browser.close();
    await rm(temp,{recursive:true,force:true});
  }
};
main().catch(e=>{console.error(e.message.slice(0,700));process.exitCode=1});
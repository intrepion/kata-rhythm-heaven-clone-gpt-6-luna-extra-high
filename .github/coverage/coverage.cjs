const assert=require('node:assert/strict');
const fs=require('node:fs'), http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const {chromium}=require('playwright');
const {createInstrumenter}=require('istanbul-lib-instrument');
const ts=require(path.join(root,'node_modules/typescript'));
const inst=createInstrumenter({parserPlugins:['typescript']});
const compiled=ts.transpileModule(inst.instrumentSync(fs.readFileSync(path.join(root,'game.ts'),'utf8'),'game.ts'),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const files={'/':['text/html','index.html'],'/game.js':['text/javascript',null],'/styles.css':['text/css','styles.css']};
async function main(){
 const server=http.createServer((req,res)=>{const f=files[req.url];if(!f){res.writeHead(404).end();return}res.writeHead(200,{'content-type':f[0]}).end(f[1]?fs.readFileSync(path.join(root,f[1])):compiled)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined});
  const page=await browser.newPage(), url='http://127.0.0.1:'+server.address().port;
  await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.fulfill({status:204}));
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now()+1000));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.locator('#help-toggle').click();
  assert.equal(await page.locator('#help-modal').isVisible(),true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#help-modal').isVisible(),false);
  await page.locator('#sound-toggle').click();
  assert.equal(await page.locator('#sound-toggle').getAttribute('aria-label'),'Turn sound on');
  await page.keyboard.press('Space');
  await page.clock.runFor(11000+1200);
  assert.equal(await page.locator('#score-value').innerText(),'0');
  assert.equal(await page.locator('#miss-count').innerText(),'8');
  await page.locator('#sound-toggle').click();
  await page.keyboard.press('Space');
  let elapsed=0;
  for(const b of [0,2,3,5,8,10,11,13]){
    const t=Math.round(2802+b*(60000/108));await page.clock.runFor(t-elapsed);elapsed=t;
    await page.keyboard.press('ArrowUp');
  }
  await page.clock.runFor(12200-elapsed);
  assert.equal(await page.locator('#perfect-count').innerText(),'8');
  assert.equal(await page.locator('#score-value').innerText(),'100');
  await page.locator('#help-toggle').click();
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent("keydown",{code:"Space",bubbles:true})));
  assert.equal(await page.locator('#help-modal').isVisible(),true);
  await page.locator('#modal-start').click();
  assert.equal(await page.locator('#help-modal').isVisible(),false);
  await page.keyboard.press('Space');
  await page.clock.runFor(2570);
  elapsed=2570;
  for(const [i,b] of [0,2,3,5,8,10,11,13].entries()){
    if(i===1){
      await page.clock.runFor(3300-elapsed);elapsed=3300;
      await page.locator('#stage').dispatchEvent('pointerdown');
      assert.match(await page.locator('#feedback').innerText(),/TOO SOON/);
    }
    const t=Math.round(2802+b*(60000/108)+(i===7?0:i%2?150:-150));
    await page.clock.runFor(t-elapsed);elapsed=t;
    await page.locator('#stage').dispatchEvent('pointerdown');
    assert.match(await page.locator('#feedback').innerText(),i===7 ? /PERFECT/ : i%2 ? /NICE PICK/ : /A LITTLE EARLY/);
  }
  await page.clock.runFor(12200-elapsed);
  assert.equal(await page.locator('#good-count').innerText(),'7');
  assert.equal(await page.locator('#score-value').innerText(),'72');
  assert.match(await page.locator('#message-kicker').innerText(),/GOOD GROWING/);
  await page.locator('#help-toggle').click();
  await page.locator('#help-close').click();
  assert.equal(await page.locator('#help-modal').isVisible(),false);
  await page.evaluate(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;});
  await page.locator('#stage').dispatchEvent('pointerdown');
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowUp',repeat:true,bubbles:true})));
  elapsed=0;
  for(const b of [0,2,3,5,8,10,11]){
    const t=Math.round(2802+b*(60000/108));await page.clock.runFor(t-elapsed);elapsed=t;
    await page.keyboard.press('Enter');
  }
  await page.clock.runFor(12200-elapsed);
  assert.equal(await page.locator('#perfect-count').innerText(),'7');
  assert.equal(await page.locator('#miss-count').innerText(),'1');
  assert.equal(await page.locator('#score-value').innerText(),'88');
  assert.match(await page.locator('#message-kicker').innerText(),/NICE HARVEST/);
  assert.deepEqual(errors,[]);
  const got=await page.evaluate(()=>globalThis.__coverage__);
  const {createCoverageMap}=require('istanbul-lib-coverage');
  console.log(JSON.stringify(createCoverageMap(got).getCoverageSummary().data));
 }finally{if(browser)await browser.close(); await new Promise(r=>server.close(r))}
}
main().catch(e=>{console.error(e);process.exitCode=1});

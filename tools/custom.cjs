const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1366,height:820}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(7500);
 const seek=async t=>p.locator('#edSeek').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},t);
 const exportJSON=async()=>{const event=p.waitForEvent('download');await p.click('#edExport');return JSON.parse(fs.readFileSync(await (await event).path(),'utf8'))};
 const shot=async n=>p.screenshot({path:'qa/'+n+'.png'});
 await p.goto(pathToFileURL('CallLeader/app/index.html').href);
 await p.click('#library');await p.locator('#files').setInputFiles('.work/drills.wav');
 await p.waitForSelector('#arrangeImport');await p.click('#arrangeImport');
 await p.waitForSelector('#edSplit');assert.equal(await p.inputValue('#edTitle'),'drills');
 await p.click('#edBlank');await p.click('#question .primary');
 await p.waitForFunction(()=>document.querySelectorAll('.ed-row').length===1);
 await p.fill('#edBpm','120');await p.fill('#edOffset','0');
 await p.selectOption('#edAction','clap');await p.click('[data-clap="11111111"]');
 await p.check('#edSnap');
 const wave=await p.locator('#edWave').boundingBox();
 await p.mouse.click(wave.x+wave.width*.186,wave.y+10);
 await p.click('#edSplit');assert.equal(await p.locator('.ed-row').count(),2);
 assert.equal(await p.inputValue('#edAction'),'clap');assert.equal(await p.inputValue('#edAt'),'00:04.000');
 assert.equal(await p.locator('[data-pad][aria-pressed="true"]').count(),8);
 await p.fill('#edSection','副歌练习');await p.selectOption('#edAction','spin');
 await seek(10.1);await p.click('#edAdd');await p.selectOption('#edAction','jump');
 await seek(14.02);await p.focus('#edSeek');await p.keyboard.press('s');
 assert.equal(await p.inputValue('#edAt'),'00:14.000');
 await p.fill('#edSection','尾奏');await p.selectOption('#edAction','lift');await p.click('[data-lift="2"]');
 await p.click('[data-row="1"]');await shot('arrange');
 const data=await exportJSON();
 assert.deepEqual(data.cues.map(k=>[k.at,k.action]),[[0,'clap'],[4,'spin'],[10,'jump'],[14,'lift']]);
 assert.equal(data.cues[3].lift,2);assert.equal(data.cues[0].clap,'11111111');
 await p.click('#edSave');await p.waitForSelector('#modal',{state:'hidden'});await p.reload();
 await p.waitForFunction(()=>document.querySelector('#title').textContent==='drills');
 await p.click('#chapters');await p.waitForSelector('[data-repeat="1"]');
 assert.equal(await p.locator('[data-repeat]').count(),3);
 await p.click('[data-repeat="1"]');await p.waitForFunction(()=>document.querySelector('audio').currentTime>4.1);
 assert.equal(await p.innerText('#currentAction strong'),'风火轮');
 await p.click('#play');await p.keyboard.press('c');await p.click('#current');
 await p.click('[data-beat="0"]');await p.waitForSelector('#toast',{state:'hidden'});await shot('windmill');
 await p.click('#guideExit');await p.click('#library');await p.click('[data-song="0"]');
 await p.click('#play');await p.click('#edit');await p.waitForSelector('#edSeek');
 await seek(74);await p.click('#edSplit');
 const split=await exportJSON();
 assert.deepEqual(split.cues.slice(7,9).map(c=>c.hits.length),[3,4]);
 assert.equal(split.cues.flatMap(c=>c.hits||[]).length,21);
 await p.click('#edUndo');assert.equal(await p.locator('.ed-row').count(),26);
 for(const width of [1024,800,390]){
   await p.setViewportSize({width,height:width===390?844:610});
   await p.waitForTimeout(100);
   const sizes=await p.evaluate(()=>['modal','modal-body','ed-top','edRight'].map(id=>{const el=document.getElementById(id);return [id,el.clientWidth,el.scrollWidth]}));
   console.log(width,sizes);
   assert.ok(sizes.every(([,w,scroll])=>scroll-w<=2));
 }
 assert.deepEqual(errors,[]);console.log('PASS · local WAV, new chart, snapped cut, named sections, action changes, save/reload/loop, split Hey and undo, layout');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

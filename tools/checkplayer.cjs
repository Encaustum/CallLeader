const { chromium }=require("playwright");
const {pathToFileURL}=require('url'),assert=require('assert').strict;
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
   let p=await b.newPage({viewport:{width:1300,height:790}}),errors=[];
   const shot=async name=>p.screenshot({path:'.work/'+name+'.png'});
   p.setDefaultTimeout(5800);
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))});
   await p.goto(pathToFileURL("CallLeader/app/index.html").href);await require('./silent.cjs')(p);await p.waitForSelector('#currentAction strong');
   const time=()=>p.locator('audio').evaluate(a=>a.currentTime),playing=()=>p.locator('audio').evaluate(a=>!a.paused),pause=async()=>{if(await playing())await p.click('#play')};
   const go=async t=>p.locator('#seek').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},t);
   await p.click('#play');await p.waitForTimeout(770);assert.ok(await time()>.44);
   await p.keyboard.press('Space');await p.waitForTimeout(75);assert.ok(!await playing(),'pause');
   await p.click('#speed');await p.click('[data-rate="0.75"]');assert.equal(await p.locator('audio').evaluate(a=>a.playbackRate),.75);
   await p.click('#settings');await p.click('[data-opt="voice"]');await p.click('[data-opt="alt"]');await p.click('#prefDone');
   await go(62.1);assert.equal(await p.innerText('#currentAction strong'),'风火轮');
   await p.click('#current');await p.click('[data-action="hey"]');await p.click('[data-beat="5"]');await shot('guide');
   await p.click('#guideExit');assert.ok(Math.abs(await time()-62.1)<.1);
   await p.click('#chapters');await p.click('[data-tab="hey"]');await shot('chapters');
   assert.equal(await p.locator('[data-repeat]').count(),3);
   await p.click('[data-repeat="0"]');await p.waitForTimeout(200);assert.ok(await playing());
   console.log("loop start",await time());
   await go(79.06);await p.waitForTimeout(750);console.log('loop back',await time());assert.ok(await time()>=70.6&&await time()<71.8,'hey loop');
   await pause();await p.keyboard.press('c');
   await go(2);await p.keyboard.press('a');await go(3);await p.keyboard.press('b');await p.click('#play');
   await p.waitForTimeout(1630);assert.ok(await time()>1.98&&await time()<2.95,'ab loop');await pause();await p.keyboard.press('c');
   await go(71.78);await p.click('#practice');await p.waitForTimeout(286);await p.keyboard.press('f');
   console.log('tap:',await p.innerText('#stage-message'));await p.keyboard.press('Escape');await pause();
   await p.click('#library');await p.locator('#files').setInputFiles('.work/test-source.mp3');
   await p.waitForFunction(()=>document.querySelector('#importMusic')?.disabled===false&&document.querySelectorAll('[data-song]').length===2);
   console.log('import',await p.innerText('#songs'),await p.innerText('#importStatus'));
   await shot('library');
   await p.click('[data-song="0"]');await p.waitForTimeout(400);assert.ok(await playing());assert.ok(await time()>.15);
   await p.reload();await p.waitForFunction(()=>document.querySelector('#title').textContent.includes('离线导入'));
   console.log('reloaded',await p.innerText('#title'));
   await p.click('#library');await p.click('[data-remove="0"]');await p.click('#question .danger');
   await p.waitForFunction(()=>document.querySelectorAll('[data-song]').length===1);
   assert.ok((await p.innerText('#title')).includes('孤壊牢'));
   assert.deepEqual(errors,[]);console.log('All checks passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

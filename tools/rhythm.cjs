const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:864}}),issues=[];
 p.on('pageerror',e=>{issues.push(e.message);console.log(e.stack)});p.setDefaultTimeout(7500);
 const go=async n=>p.locator('#seek').evaluate((s,n)=>{s.value=.458+(n+.08)*60/182;s.dispatchEvent(new Event('input'))},n);
 const shot=async name=>p.screenshot({path:'qa/'+name+'.png'});
 const read=async()=>p.locator('[data-pad][aria-pressed="true"]').evaluateAll(btns=>btns.map(b=>+b.dataset.pad+1));
 const exp=async()=>{const dl=p.waitForEvent('download');await p.click('#edExport');return JSON.parse(fs.readFileSync(await (await dl).path(),'utf8'))};
 await p.goto(pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p);
 await go(8);await p.click('#edit');await p.waitForSelector('#edRhythm');
 assert.deepEqual(await read(),[2,4,6,8]);
 await p.click('[data-clap="11111111"]');assert.equal((await read()).length,8);
 await p.click('[data-clap="10101010"]');assert.deepEqual(await read(),[1,3,5,7]);
 await p.click('[data-pad="1"]');await p.click('[data-pad="6"]');
 assert.deepEqual(await read(),[1,2,3,5]);await p.locator('#edRight').evaluate(e=>e.scrollTop=0);await shot('clap-editor');
 const data=await exp();assert.equal(data.cues[1].clap,'11101000');
 await p.click('[data-row="4"]');await p.click('[data-lift="8"]');await p.locator('#edRight').evaluate(e=>e.scrollTop=0);await shot('lift-editor');
 await p.click('#edSave');await p.waitForSelector('#modal',{state:'hidden'});
 await p.reload();await p.waitForFunction(()=>document.querySelector('#audio').readyState>=2);await p.waitForTimeout(400);
 for(const [n,count] of [[8,1],[9,2],[10,3],[11,3],[12,4],[13,4],[15,4],[16,5],[43,19]]){
   await go(n);const c=await p.innerText('#count');assert.ok(c.replace(/\s/g,'').startsWith(count+'/19'),c+' n='+n);
 }
 await go(10);await shot('clap-practice');
 await p.click('#current');
 const lit=()=>p.locator('#steps button.hit').evaluateAll(btns=>btns.map(b=>+b.dataset.beat+1));
 assert.deepEqual(await lit(),[1,2,3,5]);
 await p.selectOption('#gRhythm','11111111');assert.equal((await lit()).length,8);
 await p.click('[data-action="lift"]');
 for(const [k,list] of [[2,[2,4,6,8]],[4,[4,8]],[8,[8]]]){
   await p.selectOption('#gRhythm',String(k));assert.deepEqual(await lit(),list);
 }
 await p.selectOption('#gRhythm','4');await p.click('[data-beat="3"]');await shot('lift-guide');
 await p.click('[data-action="jump"]');await p.click('[data-beat="1"]');assert.equal(await p.innerText('#heyPop.on'),'Hai!');
 await p.click('[data-beat="0"]');assert.equal(await p.locator('#heyPop.on').count(),0);
 await p.click('#guideExit');await go(179);assert.equal((await p.innerText('#count')).replace(/\s/g,''),'1/1次');
 await go(9);await p.click('#edit');await p.click('[data-clap="11111111"]');await p.click('#edSave');await p.waitForSelector('#modal',{state:'hidden'});
 await go(10);assert.equal((await p.innerText('#count')).replace(/\s/g,''),'3/36次');
 await p.click('#edit');const all=await exp();assert.equal(all.cues[1].clap,'11111111');assert.equal(all.cues[4].lift,8);
 await p.locator('#edInput').setInputFiles({name:'clap.call.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await p.click('#question .primary');await p.click('[data-row="1"]');assert.deepEqual(await read(),[1,2,3,5]);
 assert.deepEqual(issues,[]);console.log('PASS · clap presets, custom, hit counts, save, reload, JSON export/import, Hai, three lift speeds');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

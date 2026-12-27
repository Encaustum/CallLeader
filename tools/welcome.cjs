const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:760}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 p.on('request',r=>{if(/^https?:/.test(r.url())||/\.(mp3|jpg|lrc|wav)$/i.test(r.url()))errors.push(r.url())});
 await p.goto(pathToFileURL('CallLeader/app/index.html').href);
 await p.waitForSelector('#startImport');await p.waitForTimeout(500);
 assert(!await p.isVisible('#player'));assert(!await p.isVisible('#edit'));
 await p.screenshot({path:'qa/welcome.png'});
 await p.setViewportSize({width:390,height:800});await p.screenshot({path:'qa/welcome-mobile.png'});
 await p.setViewportSize({width:1280,height:760});
 await p.click('#startGuide');await p.click('#guideExit');await p.click('#startCatalog');
 await p.waitForSelector('.page-row');assert.equal(await p.locator('.page-row').count(),39);
 await p.click('#localTab');assert.equal(await p.locator('[data-song]').count(),0);
 await p.click('#dismiss');await p.click('#help');assert.match(await p.innerText('#modal'),/非商业/);
 await p.click('#dismiss');
 await require('./silent.cjs')(p);
 await p.click('#library');await p.click('[data-remove]');await p.click('#question .danger');
 await p.waitForSelector('#startImport');await p.click('#dismiss');await p.reload();
 await p.waitForSelector('#startGuide');assert.equal(await p.locator('audio').getAttribute('src'),null);
 assert.deepEqual(errors,[]);console.log('PASS empty start, offline guide, catalog, notice, import and removal');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

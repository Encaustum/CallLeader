// Exercise the real F key and the touch target from the live audio clock. No virtualized song time.
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('assert').strict;
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1250,height:760}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p);
  await p.waitForFunction(()=>document.querySelector('audio').readyState===4);
  await p.click('#chapters');await p.click('[data-tab="hey"]');await p.click('[data-repeat="0"]');
  await p.click('#practice');
  const hits=[217,219,221,225,227,233,235].map(n=>.458+n*60/182);
  for(const [i,h]of hits.entries()){
   await p.waitForFunction(t=>document.querySelector('audio').currentTime>=t,h-.011);
   if(i%2===0)await p.keyboard.press('f');
   else await p.locator('#stage-message').evaluate(e=>e.click());
   const feedback=await p.innerText('#stage-message');
   console.log(i+1,h.toFixed(3),feedback);
  }
  await p.waitForFunction(()=>document.getElementById('stage-message').textContent.startsWith('命中'),null,{timeout:4000});
  const summary=await p.innerText('#stage-message');console.log(summary);
  await p.screenshot({path:'.work/score.png'});
  assert.ok(summary.includes('7/7'),'unexpected score '+summary);
  assert.equal(await p.getAttribute('#practice','aria-pressed'),'true');
  await p.keyboard.press('Escape');await p.keyboard.press('c');await p.click('#play');
  assert.deepEqual(errors,[]);console.log('PASS · F and pointer, seven real-time hits, repeat');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

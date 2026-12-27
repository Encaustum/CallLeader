const {chromium}=require('playwright'),assert=require('assert').strict,{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
  const shot=async n=>p.screenshot({path:'.work/'+n+'.png'});
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(6000);
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p);
  await p.waitForFunction(()=>document.querySelector('#audio').readyState===4);
  const go=async t=>p.locator('#seek').evaluate((s,t)=>{s.value=t;s.dispatchEvent(new Event('input'))},t);
  const audio=()=>p.locator('#audio').evaluate(a=>({t:a.currentTime,playing:!a.paused}));
  const currentBeat=()=>p.locator('#steps .focus').getAttribute('data-beat');
  await go(13.3);await p.focus('#seek');await p.keyboard.press('ArrowRight');assert.ok(Math.abs((await audio()).t-18.3)<.01);
  await p.click('#guide');await p.click('[data-action="hey"]');await p.click('[data-beat="5"]');await p.waitForTimeout(300);
  assert.equal(await currentBeat(),'5');assert.ok(await p.locator('#heyPop.on').count());
  await shot('guide-v2');
  await p.click('#gHalfNext');assert.equal(await currentBeat(),'5');await p.keyboard.press('.');assert.equal(await currentBeat(),'6');
  await p.keyboard.press(',');await p.click('#gHalfBack');assert.equal(await currentBeat(),'5');
  await p.click('#gClicker');await p.click('#gPlay');await p.waitForTimeout(530);
  assert.equal(await p.getAttribute('#gClicker','aria-pressed'),'true');assert.notEqual(await currentBeat(),'5');
  await p.click('#guideExit');assert.ok(!(await audio()).playing);
  await go(72);await p.click('#edit');await p.fill('#edShout','加油！');
  await p.click('#edTry');await p.waitForTimeout(230);
  assert.ok((await audio()).playing);assert.ok(await p.isVisible('#edReturn'));
  await p.keyboard.press('Space');assert.ok(!(await audio()).playing);
  await p.locator('#edSeek').evaluate(s=>{s.value=72;s.dispatchEvent(new Event('input'))});
  await p.waitForTimeout(460);
  assert.equal(await p.innerText('#heyPop'),'加油！');assert.equal(await p.innerText('#nextAction strong'),'加油！');
  await shot('draft-mode');await p.keyboard.press('Escape');await p.waitForSelector('#edTry');
  assert.equal(await p.inputValue('#edShout'),'加油！');
  await p.click('#edUndo');assert.equal(await p.inputValue('#edShout'),'Hey!');
  await p.click('#edCancel');await p.click('#question .danger');await p.waitForSelector('#modal',{state:'hidden'});
  assert.ok(Math.abs((await audio()).t-72)<.05);
  await p.click('#next');assert.ok(Math.abs((await audio()).t-72.6558)<.003);
  await go(70.6);
  await p.click('#play');await p.waitForFunction(()=>document.getElementById('audio').currentTime>71.99);
  assert.equal(await p.innerText('#nextAction strong'),'Hey!');
  await p.click('#practice');await p.waitForTimeout(3500);
  assert.equal(await p.innerText('#stage-message'),'按 F 或点这里跟拍');
  await p.click('#stage-message');await p.keyboard.press('Escape');await p.click('#play');
  console.log('practice',await p.innerText('#stage-message'));
  for(const [w,h]of [[784,495],[390,844],[330,660],[1024,700]]){
    await p.setViewportSize({width:w,height:h});await p.click('#edit');await p.waitForTimeout(180);
    const overflow=await p.evaluate(()=>{const root=document.querySelector('#modal');return ['modal','modal-body','edRight','ed-top'].map(k=>{const e=document.getElementById(k);return [k,e.clientWidth,e.scrollWidth]})});
    console.log(w,h,overflow);await shot('editor-'+w);await p.click('#edTry');await p.waitForTimeout(230);await p.click('#edReturn');await p.click('#edCancel');
    await p.click('#guide');await p.click('[data-action="hey"]');await p.click('[data-beat="9"]');await p.waitForTimeout(150);await shot('guide-'+w);await p.click('#guideExit');
  }
  assert.deepEqual(errors,[]);console.log('Drills and draft preview passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

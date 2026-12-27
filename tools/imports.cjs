const assert=require('assert').strict,fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1250,height:730}}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});p.setDefaultTimeout(15000);
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);
  const chart={format:'CallLeader/1',title:'test',bpm:130,offset:.42,cues:[
    {at:0,action:'ready',section:'开始练习'},{at:3,action:'hey',section:'练习A',hits:[3.25,3.73,4.12],shout:'合！'},
    {at:5,action:'lift',tip:'保持举棒'},{at:7,action:'rest'}],lyrics:[{at:.10,text:'test'}]};
  fs.writeFileSync('.work/drills.call.json',JSON.stringify(chart));
  fs.writeFileSync('.work/drills.lrc','\ufeff[00:00.000]独立歌词|翻译|dúlì\n[00:03.02]语言配对\n','utf16le');
  fs.writeFileSync('.work/check.call.json',JSON.stringify({...chart,cues:[null]}));
  await p.click('#library');const files=['drills.wav','drills.call.json','drills.lrc','check.flac','check.call.json','sample.m4a','test-source.mp3'].map(f=>'.work/'+f);
  await p.locator('#files').setInputFiles(files);
  await p.waitForFunction(()=>document.querySelector('#importStatus')?.innerText.includes('已载入')&&!document.querySelector('#importMusic').disabled);
  console.log('status',await p.innerText('#importStatus'));console.log('list',await p.innerText('#songs'));
  assert.equal(await p.locator('[data-song]').count(),10);
  assert.ok((await p.innerText('#importStatus')).includes('无法配对'));
  await p.screenshot({path:'.work/imports.png'});
  const row=n=>p.locator('[data-song]').filter({hasText:n});
  for(const n of ['check','sample','离线导入测试','drills']){
    assert.equal(await row(n).count(),1);
    await row(n).click();
    await p.waitForFunction(()=>document.querySelector('#audio').currentTime>.26&&!document.querySelector('#audio').paused);
    await p.click('#play');console.log('playable',await p.innerText('#title'),await p.innerText('#tempo'));
    await p.click('#library');
  }
  await p.locator('#files').setInputFiles('.work/drills.wav');await p.waitForFunction(()=>document.querySelector('#importStatus')?.innerText.includes('已在曲库中'));
  assert.equal(await p.locator('[data-song]').count(),10);await p.click('#dismiss');
  await p.reload();await p.waitForFunction(()=>document.querySelector('#title').textContent==='drills');
  assert.equal(await p.innerText('#tempo'),'130');assert.equal(await p.innerText('#lyricText'),'独立歌词');
  assert.equal(await p.innerText('#translation'),'翻译');
  await p.locator('#seek').evaluate(e=>{e.value=3.255;e.dispatchEvent(new Event('input'))});
  assert.equal(await p.innerText('#heyPop'),'合！');assert.equal(await p.innerText('#section-name'),'练习A');
  assert.equal(await p.innerText('#lyricText'),'语言配对');
  await p.click('#edit');assert.equal(await p.locator('.ed-row').count(),4);
  await p.click('#edReset');await p.click('#question .primary');
  await p.waitForFunction(()=>document.querySelectorAll('.ed-row').length!==4);await p.click('#edUndo');
  assert.equal(await p.locator('.ed-row').count(),4);await p.click('#edSave');
  await p.waitForSelector('#modal',{state:'hidden'});
  assert.deepEqual(errors,[]);console.log('PASS · formats, UTF-16 LRC, chart matching, invalid input fallback, duplicate file, restored draft');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

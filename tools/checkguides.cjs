const fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const names=['迷星叫','影色舞','壱雫空','碧天伴走','残痕字'];
const files=names.map(n=>fs.readdirSync('.').find(file=>file.includes(n)&&file.endsWith('.mp3')));
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1280,height:760}}),errors=[],el=id=>p.locator('#'+id);
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url())});
  const songs=()=>p.evaluate(()=>new Promise(resolve=>{
    const q=indexedDB.open('CallLeaderLibrary',1);
    q.onsuccess=()=>{const op=q.result.transaction('songs').objectStore('songs').getAll();
    op.onsuccess=()=>{resolve(op.result.map(({title,page,bpm,offset,cues,origin,lyrics})=>({title,page,bpm,offset,cues,origin,lyrics})));q.result.close()}};
  }));
  const waitImport=()=>p.waitForFunction(()=>document.querySelector('#importStatus')?.innerText.includes('已载入')&&!document.querySelector('#importMusic').disabled,null,{timeout:75000});
  const edit=async title=>p.locator('.list-item').filter({hasText:title}).locator('[data-songedit]').click();
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);
  await p.click('#library');await el('files').setInputFiles(files);await waitImport();
  console.log(await el('importStatus').innerText());
  assert.equal(await p.locator('[data-song]').count(),11);
  const list=(await songs()).sort((a,b)=>a.page-b.page);
  assert.deepEqual(list.map(c=>c.page),[1,5,6,9,29]);assert(list.every(c=>c.origin==='timed'));
  const result=list.map(({title,page,bpm,offset,cues})=>({title,page,bpm,offset,actions:cues.length,hits:cues.flatMap(c=>c.hits||[]).length}));
  console.log(result);
  await p.screenshot({path:'qa/guides-import.png'});
  const orig=list[3];
  await edit(orig.title);
  await p.click('#edAlign');assert.equal(await p.locator('#alignSource option').count(),39);
  await el('alignAnchor').selectOption({index:0});
  await el('edSeek').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},+(orig.offset+1.25).toFixed(4));
  await p.click('#alignNow');
  assert.match(await el('alignDelta').textContent(),/延后 1.250/);
  await p.screenshot({path:'qa/guides-alignment.png'});
  await p.click('#alignApply');assert.equal(+await el('edOffset').inputValue(),+(orig.offset+1.25).toFixed(4));
  await p.click('#edUndo');assert.equal(+await el('edOffset').inputValue(),orig.offset);
  await p.click('#edAlign');await el('alignAnchor').selectOption({index:0});
  await el('alignTime').fill('00:01.836');await p.click('#alignLater');
  await p.click('#alignApply');
  await p.click('#edTry');await p.waitForFunction(()=>!document.querySelector('audio').paused);await p.click('#edReturn');
  await p.click('#edSave');await el('modal').waitFor({state:'hidden'});await p.reload();
  await p.waitForFunction(()=>document.querySelector('#title').textContent.includes('碧天伴走'));
  const saved=(await songs()).find(c=>c.page===9);assert.equal(saved.origin,'edited');
  assert.equal(saved.offset,+(orig.offset+1.25).toFixed(4));
  for(const [i,c] of saved.cues.entries()){
    if(i)assert(Math.abs(c.at-orig.cues[i].at-1.25)<.0001);
    c.hits?.forEach((t,j)=>assert(Math.abs(t-orig.cues[i].hits[j]-1.25)<.0001));
  }
  await p.click('#library');await el('files').setInputFiles(files[3]);await waitImport();
  assert.deepEqual((await songs()).find(c=>c.page===9),saved);
  await edit(orig.title);await p.click('#edAlign');await el('alignSource').selectOption('32');
  await el('alignTime').fill('0');await p.click('#alignApply');await p.click('#question .primary');
  await p.waitForFunction(()=>document.getElementById('alignment').hidden);
  await p.click('#edUndo');assert.equal(+await el('edOffset').inputValue(),saved.offset);
  await p.click('#edAlign');await el('alignAnchor').selectOption({index:3});
  await el('alignTime').fill('1');assert.match(await el('alignDelta').innerText(),/提前/);
  await p.setViewportSize({width:420,height:770});await p.screenshot({path:'qa/guides-narrow.png'});
  await p.click('#alignApply');await p.click('#question .primary');await p.click('#edSave');await el('modal').waitFor({state:'hidden'});
  assert((await songs()).find(c=>c.page===9).offset<0);
  await p.setViewportSize({width:1280,height:760});
  await p.click('#library');
  // Silence only. Exercise filename fallback, paired LRC and JSON priority
  // without relying on any unprovided recording.
  const wav=Buffer.alloc(44+8000*2*225);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
  const chart={bpm:130,offset:.345,cues:[{action:'lift',at:0,section:'原创'}]};
  await el('files').setInputFiles([
    ...['MyGO!!!!! - 迷路日々','証命讚歌','霧周途','騷混出'].map(s=>({name:s+'.wav',mimeType:'audio/wav',buffer:wav})),
    {name:'MyGO!!!!! - 迷路日々.lrc',mimeType:'text/plain',buffer:Buffer.from('[00:05.00]外部歌词')},
    {name:'証命讚歌.call.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(chart))}
  ]);
  await waitImport();
  const latest=await songs(),byPage=n=>latest.find(c=>c.page===n);
  assert.equal(byPage(13).origin,'guide');assert.equal(byPage(13).lyrics[0].at,5);
  assert.equal(byPage(32).origin,'edited');assert.equal(byPage(32).cues[0].section,'原创');
  assert.equal(byPage(23).origin,'auto');assert.equal(byPage(35).origin,'guide');
  await edit('迷路日々');await p.click('#edAlign');
  await el('alignAnchor').selectOption({index:2});await el('alignTime').fill('00:02.580');
  await p.click('#alignApply');await p.click('#edSave');
  await el('modal').waitFor({state:'hidden'});
  const shifted=(await songs()).find(s=>s.page===13);
  assert.equal(shifted.lyrics[0].at,5);assert.equal(shifted.cues[1].at,2.58);
  assert.equal(shifted.cues.at(-1).at,205.75);
  console.log('PASS · title-only matching, placeholder, pending, JSON priority, LRC unchanged, P13 -6 s');
  assert.deepEqual(errors,[]);
  fs.writeFileSync('qa/import-guides.json',JSON.stringify({result,errors},null,2));
  console.log('PASS · 5 MP3, time pin, adjust, preview, undo, reload, re-import, template replacement and negative offset');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

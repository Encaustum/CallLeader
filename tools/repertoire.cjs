const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url');
const assert=require('node:assert/strict');
const expected=[
 [20,'孤壊牢',182,26],[10,'歌いましょう鳴らしましょう',222,20],[22,'明弦音',185,21],
 [27,'掌心正銘',183,24],[28,'往欄印',180,19],[33,'羅永線',190,17]
];
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const result={songs:[],errors:[]};
 try{
  const p=await b.newPage({viewport:{width:1440,height:850}}),el=i=>p.locator('#'+i);
  p.setDefaultTimeout(12500);
  p.on('pageerror',e=>{result.errors.push(e.message);console.error(e.stack)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))result.errors.push('network '+r.url())});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,140))});
  const seek=async t=>{
   await p.evaluate(t=>{document.querySelector('audio').pause();const e=document.getElementById('seek');e.value=t;e.dispatchEvent(new Event('input'))},t);
   await p.waitForFunction(()=>!document.getElementById('audio').seeking&&document.getElementById('audio').readyState>=2);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   return await p.evaluate(()=>['currentAction','count','nextAction','lyricText','tempo','section-name','tip'].map(id=>document.getElementById(id).textContent.trim()));
  };
  const shot=async name=>p.screenshot({path:'qa/'+name+'.png'});
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p,true);
  await p.click('#library');await p.waitForSelector('#songs img');
  await p.waitForFunction(()=>[...document.querySelectorAll('#songs img')].every(el=>el.naturalWidth>0));
  assert.equal(await p.locator('[data-song]').count(),6);
  await p.waitForTimeout(120);await shot('library');
  await p.click('#guideTab');assert.equal(await p.locator('.page-row').count(),39);
  const refs=await p.locator('a.page-link').evaluateAll(rows=>rows.map(row=>row.href));
  assert.deepEqual(refs,Array.from({length:39},(_,n)=>'https://www.bilibili.com/video/BV1kHDXB1E5v?p='+(n+1)));
  await el('findSong').fill('P28');assert.equal(await p.locator('.page-row').count(),1);
  await el('findSong').fill('掌心');assert.equal(await p.locator('[data-song]').count(),1);
  await el('findSong').fill('');await p.click('#localTab');
  for(const [i,[page,title,bpm,len]] of expected.entries()){
    if(i)await p.click('#library');
    await p.click('[data-song="'+i+'"]');await p.waitForFunction(()=>document.querySelector('audio').currentTime>.1);
    await p.click('#play');assert.equal(await el('title').innerText(),title);
    await p.click('#edit');
    const exportEvent=p.waitForEvent('download');await p.click('#edExport');const file=await exportEvent;
    const chart=JSON.parse(fs.readFileSync(await file.path(),'utf8').replace(/^\ufeff/,''));
    assert.equal(chart.cues.length,len);assert.equal(chart.bpm,bpm);
    assert.ok(Math.abs(await el('audio').evaluate(a=>a.duration)-chart.duration)<.01);
    await p.click('#edCancel');await p.waitForSelector('#modal',{state:'hidden'});
    const tp=await p.evaluate(()=>[document.documentElement.scrollWidth,document.body.scrollHeight]);
    assert.ok(tp[0]<=1440&&tp[1]<=850,tp.join('x'));
    const cues=chart.cues;
    let samples=0;
    for(const [j,c] of cues.entries()){
      const state=await seek(c.at+.052);
      const names={hey:'快挥＋里跳',fast:'快挥',swing:'前挥',sway:'雨刷',rest:'收势',clap:'拍手',ready:'准备',jump:'里跳',lift:'上举',spin:'风火轮',backbeat:'里打'};
      const name=names[c.action]+(c.sing?'＋'+c.sing:'');
      assert.equal(state[0],name,title+' '+c.at+': '+JSON.stringify(state));samples++;
      if(c.launch)await shot('launch'+page);
      if(c.action==='jump'&&page===10&&j<6)assert.ok(state[1].includes('/ 4 次'),state[1]);
      if(page===28&&c.section==='独白')assert.equal(state[4],'175');
      if(page===28&&c.section==='间奏')assert.equal(state[4],'180');
    }
    const sing=cues.filter(c=>c.sing);
    if(page===28)assert.equal(sing.length,2);
    if(page===27)assert.equal(sing.length,3);
    if(page===33)assert.equal(sing.length,1);
    if(sing.length){
      await p.click('#chapters');await p.click('[data-tab="special"]');
      assert.equal(await p.locator('[data-repeat]').count(),sing.length);
      await p.click('[data-repeat="0"]');
      await p.waitForFunction(()=>!document.querySelector('audio').paused&&document.querySelector('audio').readyState>=2);
      const start=await el('audio').evaluate(a=>a.currentTime);
      assert.ok(start<sing[0].at&&start>=sing[0].at-4*60/bpm-.02,'pre-roll '+start);
      const s=await seek(sing[0].at+.85);assert.equal(s[3],'');
      await p.waitForTimeout(150);await shot('sing'+page);
      const end=cues[cues.indexOf(sing[0])+1].at;
      await seek(end-.17);await p.click('#play');
      await p.waitForFunction(x=>document.querySelector('audio').currentTime<x,sing[0].at);
      await p.click('#play');await p.keyboard.press('c');
      await seek(sing[0].at+.31);await p.click('#edit');
      assert.equal(await el('edSing').inputValue(),sing[0].sing);
      if(page===28)await shot('edit28');
      await p.click('#edCancel');
    }else if(page===10){
      await seek(3.07);await shot('p10');await p.click('#current');
      await p.click('[data-action="backbeat"]');await p.click('[data-beat="1"]');await shot('backbeat');await p.click('#guideExit');
    }
    await p.click('#help');assert.ok((await p.locator('#modal a').first().getAttribute('href')).endsWith('?p='+page));
    await p.click('#dismiss');
    const record={page,title,bpm,duration:chart.duration,cues:samples,lyrics:chart.lyrics.filter(l=>l.text).length,beats:chart.tempo,launch:cues.filter(c=>c.launch).length,groupVocals:sing.map(c=>c.at)};
    console.log(record);result.songs.push(record);
  }
  assert.deepEqual(result.errors,[]);
  fs.writeFileSync('qa/repertoire.json',JSON.stringify(result,null,2));
  console.log('PASS · all local masters, every action, group vocal loops, 39 page links, tempo changes and artwork');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('assert').strict;
const files=fs.readdirSync('.').filter(n=>/\.mp3$/i.test(n)&&/歌いましょう|明弦音|掌心正銘|往欄印|羅永線/.test(n));
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1290,height:760}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(60000);
 await p.goto(pathToFileURL('CallLeader/app/index.html').href);
 await p.click('#library');await p.locator('#files').setInputFiles(files);
 await p.waitForFunction(()=>document.querySelector('#importStatus')?.innerText.includes('已载入')&&!document.querySelector('#importMusic').disabled);
 const items=await p.locator('[data-song]').allInnerTexts();
 console.log(await p.innerText('#importStatus'),items);
 assert.equal(items.length,files.length+1);
 const check=[];
 for(let i=1;i<items.length;i++){
   await p.click('[data-song="'+i+'"]');await p.waitForFunction(()=>document.querySelector('audio').currentTime>.2);
   await p.click('#play');await p.click('#edit');
   const v=await p.evaluate(()=>{const el=id=>document.getElementById(id);
      return [el('edTitle').value,el('edBpm').value,el('edOffset').value,el('audio').duration,document.querySelectorAll('.ed-row').length,el('cover').naturalWidth]});
   check.push(v);console.log(v);await p.click('#edCancel');await p.click('#library');
 }
 await p.reload();await p.waitForFunction(title=>document.getElementById('title').textContent===title,check.at(-1)[0]);
 await p.click('#library');assert.equal(await p.locator('[data-song]').count(),files.length+1);
 fs.writeFileSync('qa/import-real.json',JSON.stringify({check,errors},null,2));assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

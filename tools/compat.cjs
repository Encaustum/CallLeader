const sharp=require('sharp'),{chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('assert').strict;
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:768}}),errors=[];
  const missing=[];p.on('requestfailed',r=>{if(r.url().endsWith('.webp'))missing.push(r.url())});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p);
  await p.waitForSelector('#stage.offline');
  const verify=async()=>{
    await p.waitForTimeout(300);
    const screenshot=await p.locator('#stage').screenshot();
    const {data,info}=await sharp(screenshot).removeAlpha().raw().toBuffer({resolveWithObject:true});
    let n=0;
    for(let i=0;i<data.length;i+=3)if(data[i]>190&&data[i+1]>170&&data[i+2]>170)n++;
    assert.ok(n>info.width*info.height*.008,'missing character · '+n);return n;
  };
  const go=async t=>p.locator('#seek').evaluate((s,t)=>{s.value=t;s.dispatchEvent(new Event('input'))},t);
  const shot=name=>p.screenshot({path:'.work/'+name+'.png'});
  console.log('ready',await verify());
  await go(72);console.log('jump',await verify());await shot('offline');
  await p.click('#settings');await p.click('[data-opt="quiet"]');await p.click('[data-opt="alt"]');await p.click('[data-pen="#ff8ebb"]');await p.click('#prefDone');
  await p.click('#mirror');await p.click('#zoom');await verify();await shot('offline-zoom');
  assert.equal(await p.getAttribute('#mirror','aria-pressed'),'true');
  await p.click('#zoom');
  for(const t of [18,60,64,75,90,213]){await go(t);await verify()}
  await p.click('#guide');
  for(const key of ['clap','backbeat','jump','swing','lift','fast','spin','hey','sway']){
   await p.click('[data-action="'+key+'"]');await p.click('[data-beat="1"]');console.log(key,await verify());
  }
  assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);console.log('Compatibility checks passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

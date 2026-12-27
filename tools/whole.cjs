// End-to-end timing check through one uninterrupted play of the local sample.
const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('assert').strict;
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1280,height:780}}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
  p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p);
  await p.waitForFunction(()=>document.querySelector('audio').readyState===4);
  await p.evaluate(()=>{
   const el=s=>document.querySelector(s),a=el('audio'),hey=el('#heyPop'),sec=el('#section-name'),act=el('#currentAction'),cc=el('#count');
   a.muted=true;
   let last=0,active=false,which='',l='',n=0;
   const log=window.observations={duration:a.duration,calls:[],invalidPrompts:[],poses:[],stalls:0,dt:[],waiting:[],lyricChanges:0,reversed:0};
   a.addEventListener('waiting',()=>log.waiting.push(a.currentTime));
   function sample(){
    const t=a.currentTime;
    if(!a.paused){
     const h=hey.classList.contains('on')&&hey.innerText==='Hey!';
     if(!active&&h){
       log.calls.push(+t.toFixed(4));
       if(el('#nextAction strong').innerText!=='Hey!' || +el('#count b').innerText!==1+(log.calls.length-1)%7)
         log.invalidPrompts.push([t,el('#nextAction strong').innerText,el('#count b').innerText]);
     }
     active=h;
     const x=sec.innerText+' '+act.innerText;
     if(x!==which){which=x;log.poses.push([+t.toFixed(3),x,cc.innerText])}
     const line=el('#lyricText').innerText;
     if(line!==l){log.lyricChanges++;l=line}
     if(t>last)log.dt.push(Math.round((t-last)*1000));
     if(t-last>.125)log.stalls++;
     if(t<last-.01)log.reversed++;
     last=t;n++;
    }
    if(!a.ended)requestAnimationFrame(sample);
   }
   requestAnimationFrame(sample);
   a.addEventListener('ended',()=>{log.finish=a.currentTime;log.frames=n});
  });
  await p.click('#play');
  await p.waitForFunction(()=>window.observations.finish,null,{timeout:270000});
  await p.waitForTimeout(500);
  const log=await p.evaluate(()=>{const x=window.observations,dt=x.dt.sort((a,b)=>a-b);delete x.dt;return {...x,medianFrameMs:dt[dt.length>>1],p95FrameMs:dt[Math.floor(.95*dt.length)],maxFrameMs:dt.at(-1),endUI:document.querySelector('#play').ariaLabel}});
  const expected=[216,392,544].flatMap(n=>[1,3,5,9,11,17,19].map(k=>.458+60*(n+k)/182));
  log.heyErrorMs=log.calls.map((t,i)=>Math.round((t-expected[i])*1000));
  log.errors=errors;console.log(JSON.stringify(log));
  fs.mkdirSync('qa',{recursive:true});fs.writeFileSync('qa/full-run.json',JSON.stringify(log,null,2));
  assert.deepEqual(errors,[]);assert.equal(log.calls.length,21);assert.equal(log.poses.length,26);
  assert.equal(log.reversed,0);assert.deepEqual(log.invalidPrompts,[]);assert.equal(log.lyricChanges,0);assert.equal(log.endUI,'播放');
  assert.ok(log.heyErrorMs.every(x=>Math.abs(x)<120));
  await p.click('#play');await p.waitForTimeout(610);
  const t=await p.evaluate(()=>document.querySelector('audio').currentTime);
  assert.ok(.12<t&&t<1.75);console.log('PASS · full song and restart');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

const {chromium}=require('playwright');
const url=require('url');
(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
p.on('pageerror',e=>console.error(e.stack));
p.on('console',m=>{if(m.type()!=='log')console.log(m.text().slice(0,300))});
await p.goto(url.pathToFileURL('CallLeader/app/index.html').href);await require('./silent.cjs')(p);
await p.waitForFunction(()=>document.querySelector('#currentAction').textContent.trim().length>0,{},{timeout:6500});
console.log(await p.locator('#audio').evaluate(a=>[a.readyState,a.duration,a.currentSrc]));
for(const [w,h,t,name] of JSON.parse(process.argv[2]||'[[1440,900,0,"main"],[1280,720,40.51,"lyric"],[1366,768,72,"hey"],[1040,660,11.95,"clap"]]')){
  await p.setViewportSize({width:w,height:h});
  await p.locator('#seek').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))},t);
  await p.waitForTimeout(270);
  await p.screenshot({path:'.work/'+name+'.png'});
  console.log(name,await p.evaluate(()=>[document.querySelector('#audio').currentTime,document.querySelector('#currentAction').textContent,document.querySelector('#until').textContent,...Array.from(document.querySelectorAll('body *')).filter(x=>x.offsetWidth>0&&x.scrollWidth>x.clientWidth+2).map(e=>(e.id||e.className)+' '+e.scrollWidth+'/'+e.clientWidth).slice(0,15)]))
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

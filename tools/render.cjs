const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
(async()=>{const b=await chromium.launch({channel:"msedge",headless:true});try{
const page=await b.newPage({viewport:{width:800,height:800}});
page.on("console",msg=>console.log(msg.text().slice(0,1200)));
page.on("pageerror",err=>console.log(err.stack));
await page.goto(pathToFileURL(".work/preview.html").href);
if(process.argv[2]==='portrait'){
 await page.setViewportSize({width:1320,height:510});await page.evaluate(()=>window.showPortrait());
 await page.screenshot({path:'qa/tomori.png'});return;
}
let j=0;
for(const turn of (process.argv[2]?JSON.parse(process.argv[2]):[0,.67,1.56])){
  console.log(await page.evaluate(arg=>window.turn(...[arg].flat()),turn))
  await page.screenshot({path:".work/test"+(j++)+".png"})
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1500,height:660}});const issues=[];
  p.on('pageerror',e=>{issues.push(e.message);console.error(e.stack)});
  p.on('console',m=>{if(['error','warning'].includes(m.type())){const t=m.text().slice(0,250);if(issues.length<7)console.log(t);if(t.includes('THREE')||m.type()==='error')issues.push(t)}});
  const file='model/Tomori_CallLeader.glb';
  fs.mkdirSync('model',{recursive:true});fs.mkdirSync('qa',{recursive:true});
  fs.writeFileSync('.work/model.html','<!doctype html><meta charset="utf-8"><style>body{margin:0;background:radial-gradient(ellipse at 52% 70%,#174c76,#0a1731)}input{display:none}</style><input type=file><script src="model.js"></script>');
  await p.goto(pathToFileURL('.work/model.html').href);p.setDefaultTimeout(50000);
  const dl=p.waitForEvent('download');
  console.log('GLB bytes',await p.evaluate(()=>window.exportModel()));
  await (await dl).saveAs(file);
  await p.locator('input').setInputFiles(file);
  const report=await p.evaluate(()=>window.loadBack());
  console.log(report);await p.screenshot({path:'qa/model.png'});
  fs.writeFileSync('qa/model-check.json',JSON.stringify({...report,issues},null,2));
  if(issues.length)throw Error('GLB diagnostic messages: '+issues.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

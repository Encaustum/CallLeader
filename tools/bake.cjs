const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await b.newPage();
  page.on('pageerror',e=>console.error(e.message));
  fs.mkdirSync('src/assets/poses',{recursive:true});
  fs.writeFileSync('.work/bake.html','<!doctype html><meta charset="utf-8"><script src="bake.js"></script>');
  await page.goto(pathToFileURL('.work/bake.html').href);
  const keys=await page.evaluate(()=>window.banks);
  for(const key of keys){
    const result=await page.evaluate(k=>window.bake(k),key);
    const out=Buffer.from(result.src,'base64');
    console.log(key,out.length,'bytes',result.count,'visible pixels',result.clipped,'edge pixels');
    if(result.count<1e5||result.clipped)throw Error('Bad pose bank '+key);
    fs.writeFileSync('src/assets/poses/'+key+'.webp',out);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

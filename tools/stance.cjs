const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
 const p=await b.newPage({viewport:{width:1100,height:1708}});
 fs.writeFileSync('.work/stance.html','<meta charset="utf-8"><body style="margin:0"><script src="stance.js"></script>');
 p.on('console',m=>console.log(m.text().slice(0,180)));
 p.on('pageerror',e=>console.error(e));
 await p.goto(pathToFileURL('.work/stance.html').href);
 const v=await p.evaluate(()=>window.checkSpin);
 if(!v||v.low<0||v.apart<0||v.tilt>.1)throw Error('Spin clearance '+JSON.stringify(v));
 await p.screenshot({path:'qa/poses.png'});
}finally{await b.close()}})()

const {chromium}=require('playwright'),{spawn}=require('child_process'),{once}=require('events'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs');
const ff=process.env.FFMPEG||path.join(process.env.LOCALAPPDATA,'oopz','ffmpeg.exe');
const start=69.1,duration=16,fps=50;
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 let encoder,done;
 try{
  const p=await b.newPage({viewport:{width:1440,height:810}}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.route('**/app.js',r=>r.fulfill({path:'.work/movie.js',contentType:'text/javascript'}));
  await p.goto(pathToFileURL('CallLeader/app/index.html').href);
  await p.waitForFunction(()=>window.renderTime&&document.querySelector('#audio').readyState>2,null,{polling:50,timeout:6000});
  await p.evaluate(()=>document.fonts.ready);
  fs.mkdirSync('qa',{recursive:true});
  encoder=spawn(ff,['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-ss',String(start),'-t',String(duration),'-i','CallLeader/app/assets/kokoro.mp3','-map','0:v:0','-map','1:a:0','-map_metadata','-1',
    '-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-crf','16','-preset','fast','-threads','6','-c:a','aac','-b:a','224k',
    '-af','afade=t=in:st=0:d=0.1,afade=t=out:st=15.72:d=0.28','-t',String(duration),'-movflags','+faststart','qa/CallLeader-preview.mp4'],
   {windowsHide:true,stdio:['pipe','ignore','inherit']});
  done=once(encoder,'exit');
  encoder.stdin.on('error',e=>errors.push(e.message));
  let last=false,n=0;
  for(let k=0;k<duration*fps;k++){
    if(encoder.exitCode!=null||errors.length)throw Error('Export failed '+errors);
    const [action,hey]=await p.evaluate(([s,first])=>window.renderTime(s,first),[start+k/fps,k===0]);
    const jpg=await p.screenshot({type:'jpeg',quality:96,animations:'disabled'});
    if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain');
    if(hey&&!last)n++;
    last=hey;
    if(k%100===0)console.log(k,action,n);
  }
  if(n!==7)throw Error('Unexpected number of calls: '+n);
 }finally{encoder?.stdin.end();await b.close()}
 if((await done)[0]!==0)throw Error('Encoder failed');console.log('Export OK',fs.statSync('qa/CallLeader-preview.mp4').size);
})().catch(e=>{console.error(e);process.exitCode=1});

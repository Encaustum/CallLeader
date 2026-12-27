// Each browser-level scenario runs in its own disposable Edge profile.
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('qa',{recursive:true});
const tests=['welcome','checkplayer','checkeditor','imports','drills','compat','score','rhythm','custom','repertoire'];
if(process.argv.includes('--full'))tests.push('whole');
let failed=0;
const report=[];
for(const task of tests){
 const start=Date.now();
 const run=spawnSync(process.execPath,['tools/'+task+'.cjs'],{encoding:'utf8',windowsHide:true,timeout:task==='whole'?320000:100000});
 const status=run.status===0?'PASS':'FAILED',secs=+((Date.now()-start)/1000).toFixed(1);
 console.log(task,status,secs+' s');
 if(run.status!==0){console.error(run.stdout,run.stderr,run.error||'');failed++}
 report.push({test:task,status,seconds:secs,details:(run.stdout||'').trim().split(/\r?\n/).at(-1)});
}
fs.mkdirSync('qa',{recursive:true});fs.writeFileSync('qa/browser-tests.json',JSON.stringify(report,null,2));
if(failed)process.exitCode=1;

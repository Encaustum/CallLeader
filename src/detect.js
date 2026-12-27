// Local onset analysis. The worker receives only a mono PCM buffer, never a path or a network URL.
export function analyse(samples,rate){
  const bins=2304,period=Math.max(8,Math.round(rate/200)),hz=rate/period;
  const grid=Math.floor(samples.length/period);
  const energy=new Float32Array(grid),onset=new Float32Array(grid),bass=new Float32Array(grid);
  const wave=new Float32Array(bins),counts=new Uint32Array(bins);
  const bands=[115,410,1800].map(f=>1-Math.exp(-2*Math.PI*f/rate));
  let low=0,mid=0,top=0,old=[0,0,0,0];
  for(let i=0;i<grid;i++){
    const sum=[0,0,0,0];
    for(let j=i*period;j<(i+1)*period;j++){
      const x=samples[j];
      low+=bands[0]*(x-low);mid+=bands[1]*(x-mid);top+=bands[2]*(x-top);
      const a=mid-low,b=top-mid,c=x-top;
      sum[0]+=low*low;sum[1]+=a*a;sum[2]+=b*b;sum[3]+=c*c;
      energy[i]+=x*x;
      const w=Math.floor(bins*j/samples.length);
      wave[w]+=x*x;counts[w]++;
    }
    let f=0;
    for(let k=0;k<4;k++){
      const db=Math.log1p(Math.sqrt(sum[k]/period)*140);
      const diff=Math.max(db-old[k],0);
      f+=diff*(k===0?1.15:k===3?1.14:.9);if(k===0)bass[i]=diff;
      old[k]=Math.max(old[k]*.81,db);
    }
    onset[i]=f;
    energy[i]=Math.sqrt(energy[i]/period);
  }
  for(let i=0;i<bins;i++)wave[i]=Math.sqrt(wave[i]/(counts[i]||1));
  const peak=wave.slice().sort()[Math.floor(bins*.997)]||1;
  const peaks=Array.from(wave,x=>Math.round(Math.min(x/peak,1)*255));
  const fail={wave:peaks,bpm:120,offset:0,confidence:0};
  if(grid<hz*4||peak<.001)return fail;
  const limit=Math.min(grid,Math.round(hz*210)),env=new Float32Array(limit);
  let acc=0,all=0;
  for(let i=0;i<limit;i++){
    acc+=onset[i]-(i>=20?onset[i-20]:0);
    const now=Math.max(0,Math.min(onset[i],3)-acc*.044);
    env[i]+=now*.5;
    if(i>0)env[i-1]+=now*.25;
    if(i<limit-1)env[i+1]+=now*.25;
    all+=now;
  }
  const avg=all/limit;
  let total=0;
  for(let i=0;i<limit;i++){env[i]-=avg;total+=env[i]*env[i]}
  if(total<.7)return fail;
  const maxLag=Math.ceil(hz*2.6),corr=new Float32Array(maxLag+2);
  for(let lag=1;lag<=maxLag;lag++){
    let s=0;
    for(let i=lag;i<limit;i++)s+=env[i]*env[i-lag];
    corr[lag]=s/total;
  }
  const at=x=>{const i=Math.floor(x);return (corr[i]||0)*(1-x+i)+(corr[i+1]||0)*(x-i)};
  const rank=bpm=>{
    const k=60*hz/bpm;
    const c=at(k)+at(2*k)*.92+at(3*k)*.58+at(4*k)*.54;
    const regular=Math.exp(-.5*((bpm-135)/73)**2);
    return (c+at(k/2)*.035)*(.79+regular*.21);
  };
  let winner=120,best=0;
  for(let v=63;v<226;v+=.125){
    const s=rank(v);if(s>best){best=s;winner=v}
  }
  if(best<.092)return fail;
  // Some fast live sets have a stronger half-tempo accent. Keep the faster
  // interpretation only when the intervening eighths also repeat consistently.
  if(winner<114&&rank(winner*2)>best*(winner<110?.63:.79)&&at(15*hz/winner)>.013)winner*=2;
  // Resolve the sub-frame tempo from long-term phase coherence.
  const positions=[];
  for(let k=1;k<limit-1;k++)if(env[k]>avg*.35&&env[k]>env[k-1]&&env[k]>=env[k+1])positions.push(k);
  let bestPhase=-100,phase=0,bpm=winner;
  for(let j=-495;j<=495;j++){
    const v=winner+j*.01,rad=Math.PI*2*v/(60*hz);
    let x=0,y=0,x2=0,y2=0;
    for(let k of positions){
      const a=Math.cos(rad*k),b=Math.sin(rad*k);
      x+=a*env[k];y+=b*env[k];
      x2+=(a*a-b*b)*env[k];y2+=2*a*b*env[k];
    }
    const strength=(Math.hypot(x,y)+.56*Math.hypot(x2,y2))*(1-.13*Math.abs(j)/495);
    if(strength>bestPhase){bestPhase=strength;bpm=v;phase=Math.atan2(y,x)/(Math.PI*2)}
  }
  if(Math.abs(bpm-Math.round(bpm))<.06)bpm=Math.round(bpm);
  const step=60/bpm;
  let start=energy.findIndex(x=>x>peak*.026);
  if(start<0)start=0;
  let offset=phase*step+.5/hz;
  offset+=Math.round((start/hz-offset)/step)*step;
  if(offset<0)offset+=offset>-.028?-offset:step;
  if(offset>=samples.length/rate)offset=0;
  return {bpm:Math.round(bpm*100)/100,offset:Math.round(offset*10000)/10000,
    wave:peaks,confidence:Math.round(Math.min(1,best*1.16)*100)/100};
}

function inWorker(samples,rate){
  return new Promise(resolve=>{
    let url,worker,timer,done=false;
    const finish=v=>{
      if(done)return;done=true;clearTimeout(timer);worker?.terminate();
      if(url)URL.revokeObjectURL(url);resolve(v);
    };
    try{
      const source=`const analyse=${analyse.toString()};self.onmessage=e=>self.postMessage(analyse(e.data.samples,e.data.rate));`;
      url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      worker=new Worker(url);worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish(null);
      worker.postMessage({samples,rate},[samples.buffer]);
      timer=setTimeout(()=>finish(null),30000);
    }catch{finish(analyse(samples,rate))}
  });
}
export async function analyseFile(file,duration){
  if(duration>1500||file.size>180*1024*1024)return null;
  try{
    const ctx=new OfflineAudioContext(1,2,11025);
    const buf=await ctx.decodeAudioData(await file.arrayBuffer());
    const pcm=buf.getChannelData(0).slice();
    if(buf.numberOfChannels>1){
      const right=buf.getChannelData(1);
      for(let i=0;i<pcm.length;i++)pcm[i]=(pcm[i]+right[i])*.5;
    }
    return await inWorker(pcm,buf.sampleRate);
  }catch{return null}
}
export function basicChart(duration,bpm,offset,wave=[]){
  const step=60/bpm,cues=[];
  const plan=(n,action,section)=>cues.push({at:n===null?0:+(offset+step*n).toFixed(4),action,section});
  if(duration<offset+step*11)return [{at:0,action:'swing',section:'基础练习'}];
  plan(null,'ready','准备');
  const total=(duration-offset)/step;
  let index=1;
  for(let n=8+64*Math.max(0,Math.ceil(((.04-offset)/step-8)/64));n<total-3&&cues.length<5000;n+=64){
    const start=Math.floor((offset+step*n)/duration*wave.length);
    const part=wave.slice(start,start+Math.max(1,Math.ceil(64*step*wave.length/duration)));
    const level=part.length?part.reduce((a,b)=>a+b)/part.length:100;
    const what=index===1?'swing':level>180?'fast':level<84?'sway':index%3===2?'clap':'swing';
    plan(n,what,'练习 '+index++);
  }
  return cues;
}

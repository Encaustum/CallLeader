import {clapPhase,liftPhase} from './rhythm.js';
// The offline player and the baker must sample exactly the same camera and poses.
export const frames=24,columns=6,width=360,height=560,units=224,center=units*.421;
export const banks=['ready','clap','jump','jump-still','lift','swing','fast','spin','hey','hey-still','sway','backbeat','rest'];
const cycle=key=>key==='lift'||key==='sway'?4:2;
function bank(action,quiet){return action+(quiet&&(action==='jump'||action==='hey')?'-still':'')}
export function sample(key,index){
  const [action,variant]=key.split('-');
  const step=60/182,beat=index*cycle(key)/frames,time=beat*step;
  return {time,beat,clock:time,step,cue:{action,hits:action==='hey'?[step]:[]},keepSticks:true,quiet:!!variant};
}
export function createCache(){
  const cache=new Map();
  let shown=null;
  function request(key){
    if(!cache.has(key)){
      const img=new Image();img.src='assets/poses/'+key+'.webp';cache.set(key,img);
    }
    return cache.get(key);
  }
  return (frame,quiet)=>{
    const {cue,beat,time,step,next}=frame;
    let key=bank(cue.action,quiet),phase=beat;
    // Resample the baked trajectories for any user-defined clap or lift cycle.
    if(key==='clap')phase=1-clapPhase(cue,beat);
    if(key==='lift')phase=3*liftPhase(cue,beat);
    const wanted=new Set([key]);
    if(next&&next.at-time<2.1)wanted.add(bank(next.action,quiet));
    if(cue.action==='hey'){
      let d=Infinity;
      for(const h of cue.hits||[])if(Math.abs(time-h)<Math.abs(d))d=time-h;
      wanted.add('fast');
      if(Math.abs(d)<=step)phase=1+d/step;
      else key='fast';
    }
    const launch=next?.launch&&next.at-time<step?next:cue.launch?cue:null;
    if(launch&&Math.abs(time-launch.at)<step*.91){
      key=bank('hey',quiet);phase=1+(time-launch.at)/step;wanted.add(key);
    }
    const img=request(key);
    for(const k of wanted)request(k);
    for(const k of cache.keys())if(!wanted.has(k))cache.delete(k);
    if(img.naturalWidth>0){
      const id=(Math.round(phase*frames/cycle(key))%frames+frames)%frames;
      if(shown?.image!==img||shown.index!==id)shown={image:img,index:id,pose:sample(key,id)};
    }
    return shown;
  }
}
export function blit(c,s,w,h,view,centre){
  const id=s.index,scale=units*h/view/height;
  const x=(w-width*scale)/2,y=(h-height*scale)/2+(centre-center)*h/view/Math.hypot(1,21.4/344);
  c.drawImage(s.image,(id%columns)*width,Math.floor(id/columns)*height,width,height,x,y,width*scale,height*scale);
}

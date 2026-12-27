import {indexAt,fmt} from './chart.js';
import {clamp} from './geometry.js';
import {$} from './common.js';

// A section is a named cue. Cutting never alters the audio or retimes lyrics.
// Shouts on the boundary belong to the right side, even for an existing Hey group.
export function cutCue(cues,at,section){
  const i=indexAt(cues,at),left=cues[i];
  const right=section?{...left,at,section}:{at,action:'swing',section:''};
  delete right.launch;
  if(left.hits?.length){
    const hits=left.hits,shout=left.shout;
    for(const c of [left,right]){
      const keep=hits.filter(t=>c===left?t<at:t>=at);
      if(keep.length){
        c.hits=keep;
        if(shout)c.shout=shout;
      }else{
        delete c.hits;delete c.shout;
        if(c.action==='hey')c.action='fast';
        if(c.alt==='hey')delete c.alt;
      }
    }
  }
  cues.splice(i+1,0,right);return right;
}

export function bindWave(editor){
  const lane=$('edWave'),head=$('edHead'),p=editor.p;
  const point=e=>{
    const r=lane.getBoundingClientRect();
    return clamp((e.clientX-r.left)/r.width)*editor.draft.duration;
  };
  function move(e){
    const t=point(e);
    if(lane.hasPointerCapture(e.pointerId)){
      p.seek(t);editor.updateTransport();
    }
    const list=editor.draft.cues;
    const at=indexAt(list,t);
    lane.title=fmt(t,2)+'　'+(list[at]?.section||'')+' · 拖动定位';
  }
  lane.onpointerdown=e=>{
    if(e.button!==0)return;
    lane.setPointerCapture(e.pointerId);
    p.seek(point(e));editor.updateTransport();
  };
  lane.onpointermove=move;
  lane.onpointerup=e=>{
    if(lane.hasPointerCapture(e.pointerId))lane.releasePointerCapture(e.pointerId);
  };
  editor.paintWave=()=>{
    const {duration,cues,wave=[]}=editor.draft;
    const w=lane.clientWidth,h=lane.clientHeight,dpr=window.devicePixelRatio||1;
    if(!w||!h)return;
    lane.width=w*dpr;lane.height=h*dpr;
    const ctx=lane.getContext('2d');ctx.scale(dpr,dpr);
    const x=t=>t/duration*w;
    const selected=editor.tab==='cues'?editor.index:indexAt(cues,editor.cur?.at||0);
    for(const [i,entry]of cues.entries()){
      const a=x(entry.at),width=x(cues[i+1]?.at??duration)-a;
      ctx.fillStyle=i===selected?'#1b5469':i%2?'#122946':'#0a1d36';
      ctx.fillRect(a,0,width,h);
    }
    for(let j=0;j<w;j+=3){
      const k=Math.floor(wave.length*j/w),n=Math.max(1,Math.ceil(3*wave.length/w));
      let v=0;for(let l=k;l<k+n;l++)v=Math.max(v,wave[l]||0);
      const amp=Math.max(1,(h-7)*v/255);
      ctx.fillStyle='#76cdddab';ctx.fillRect(j,(h-amp)/2,1.8,amp);
    }
    for (const c of cues){
      ctx.fillStyle=c.section?'#7bf5ea':'#accae68a';ctx.fillRect(x(c.at),0,c.section?2:1,h);
      if(c.section)ctx.fillRect(x(c.at),0,6,4);
      for(const hit of c.hits||[]){ctx.fillStyle='#ffcc75';ctx.fillRect(x(hit),h-7,2,7)}
    }
  };
  editor.moveHead=t=>{
    head.style.left=(100*t/editor.draft.duration)+'%';

  };
  const watch=new ResizeObserver(editor.paintWave);watch.observe(lane);
  editor.stopWave=()=>watch.disconnect();
}

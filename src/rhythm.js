// Eight slots, anchored to beat one of the first measure touched by a clap cue.
// Older charts without a pattern keep the familiar weak-beat claps.
export const claps={'01010101':'隔拍 · 2、4','10101010':'隔拍 · 1、3','11111111':'每拍','10001000':'每小节一次'};
export const lifts={8:'1/8',4:'2/8',2:'4/8'};
export const defaultClap='01010101';
export const wrap=(x,len)=>(x%len+len)%len;
export function clapOn(cue,beat){
  return (cue.clap||defaultClap)[wrap(beat-(cue.base||0),8)]==='1';
}
export function clapName(cue){
  const mask=cue.clap||defaultClap;
  return claps[mask]||[...mask].flatMap((on,i)=>on==='1'?[i+1]:[]).join('、')+' 拍';
}
export function clapPhase(cue,beat){
  // 0 = palms together, 1 = fully open. Shorten the return only when two
  // adjacent beats are both active. Rest beats always leave the hands apart.
  const left=Math.floor(beat),t=beat-left;
  const a=clapOn(cue,left),b=clapOn(cue,left+1);
  return a&&b?Math.min(t,1-t)*2:a?t:b?1-t:1;
}
export function liftPhase(cue,beat){
  if(cue.hold)return 1;
  const len=cue.lift||4;
  const pos=wrap(beat-(cue.base||0),len);
  return pos<=len-1?pos/(len-1):len-pos;
}
export function emphasis(cue,a,j){
  switch(cue.action){
    case 'clap':return clapOn(cue,j);
    case 'lift':return cue.hold?j===cue.base:wrap(j-(cue.base||0)+1,cue.lift||4)===0;
    default:return j%a.step===(a.off||0);
  }
}
export function rhythmNote(cue){
  if(cue.action==='clap')return '拍手 · '+clapName(cue);
  if(cue.action==='lift'){
    if(cue.hold)return '举至高处，保持不动';
    const k=cue.lift||4;
    return lifts[k]+' · '+k+' 拍一轮，末拍举到最高';
  }
  return '';
}
export function riseText(cue,i){
  const n=cue.lift||4,p=wrap(i-(cue.base||0),n);
  return p===0?'收棒':p===n-1?'到顶':'上举';
}

// A tempo change is anchored to an absolute beat number. Every visual, judged
// tap, cue and metronome click uses the same continuous map in both directions.
export function beatClock({bpm,offset,tempo=[]}){
  if(!Array.isArray(tempo)||tempo.length>2048)throw new Error('变速点列表有误');
  const segments=[{beat:0,at:offset,step:60/bpm}];
  for(const point of tempo){
    const prev=segments.at(-1);
    if(!Number.isInteger(point?.beat)||point.beat<=prev.beat||point.beat>1e7||
       !Number.isFinite(point.bpm)||point.bpm<35||point.bpm>320)throw new Error('变速点需依次指定第几拍和有效的 BPM');
    segments.push({beat:point.beat,at:prev.at+(point.beat-prev.beat)*prev.step,step:60/point.bpm});
  }
  const segment=(key,t)=>{
    let i=0,j=segments.length;
    while(j-i>1){
      const mid=(i+j)>>1;
      if(segments[mid][key]<=t+.000001)i=mid;else j=mid;
    }
    return segments[i];
  };
  const seconds=b=>{
    const s=segment('beat',b);
    return s.at+(b-s.beat)*s.step;
  };
  const position=t=>{
    const s=segment('at',t);
    return s.beat+(t-s.at)/s.step;
  };
  const stepAt=t=>segment('at',t).step;
  return {seconds,position,stepAt};
}

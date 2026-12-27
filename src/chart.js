import {emphasis,rhythmNote} from './rhythm.js';
import {beatClock} from './timing.js';
import {actions} from "./motion.js";
import {clamp} from "./geometry.js";

export const fmt=(v,prec=0)=>{
  if(!Number.isFinite(v))return '--:--';
  let cs=Math.floor(Math.max(0,v)*10**prec+1e-7),s=Math.floor(cs/10**prec);
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+(prec?'.'+String(cs%10**prec).padStart(prec,'0'):'');
};
export function parseTime(v){
  const m=String(v).trim().replaceAll('：',':').match(/^(?:(\d{1,3}):)?(\d+(?:\.\d+)?)$/);
  if(!m||m[1]&&+m[2]>=60)return NaN;
  return Number(m[1]||0)*60+Number(m[2]);
}
export function indexAt(items,t){
  let a=0,b=items.length;
  while(a<b){const i=(a+b)>>1;if(items[i].at<=t+.0002)a=i+1;else b=i}
  return a-1;
}
export function sectionList(song){
  const list=song.cues.filter(c=>c.section).map(c=>({name:c.section,at:c.at}));
  if(!list.length||list[0].at>0)list.unshift({name:list.length?'开场':'全曲',at:0});
  return list.map((s,i)=>({...s,end:list[i+1]?.at??song.duration}));
}
export function buildTimeline(song,alt=false){
  const {bpm,offset,duration}=song,step=60/bpm;
  const sections=sectionList(song),clock=beatClock(song);
  const beats=[],targets=[];
  for(let i=Math.max(0,Math.ceil(clock.position(0)-.000001));clock.seconds(i)<duration;i++)beats.push({at:clock.seconds(i),beat:i});
  const cues=song.cues.map((item,i)=>{
    const action=alt&&item.alt?item.alt:item.action, a=actions[action];
    const end=song.cues[i+1]?.at??duration;
    const from=clock.position(item.at),to=clock.position(end);
    const starts=Math.max(0,Math.ceil(from-.001));
    const base=action==='clap'?starts-starts%4:starts;
    const cue={...item,base,action};
    const times=[];
    if(item.hits?.length&&action!=='clap'&&action!=='lift')times.push(...item.hits);
    else if(action!=='hey'&&action!=='rest'){
      for(let j=starts;j<to-.001;j++)if(emphasis(cue,a,j))times.push(clock.seconds(j));
    }
    if(item.hits?.length||!['ready','rest'].includes(action))
      for(const at of times)targets.push({at,action,idx:i});
    const note=rhythmNote(cue);
    return {...cue,i,a:note?{...a,note}:a,end,times,beatSeconds:clock.stepAt(item.at),hits:item.hits||[],steps:Math.ceil(to-from-.001)};
  });
  return {step,offset,duration,clock,beats,cues,targets,sections,lyrics:song.lyrics||[]};
}
export function frameAt(line,time,options={}){
  const {cues,sections,lyrics,clock}=line;
  time=clamp(time,0,line.duration);
  const i=Math.max(0,indexAt(cues,time)),cue=cues[i];
  const beat=clock.position(time),step=clock.stepAt(time);
  const lyricIndex=indexAt(lyrics,time);
  const lyric=lyrics[lyricIndex];
  let up=lyricIndex+1;
  while(lyrics[up]&&!lyrics[up].text)up++;
  const n=Math.max(0,indexAt(sections,time));
  return {time,step,beat,bar:beat<0?0:Math.floor(beat+.00001)%4,
    section:sections[n],n,cue,i,prev:cues[i-1],next:cues[i+1],
    lyricIndex,lyric,lyricEnd:lyrics[lyricIndex+1]?.at??line.duration,nextLyric:lyrics[up],
    ...options};
}
export function defaultHits(at,bpm,end){
  return [1,3,5,9,11,17,19].map(k=>+(at+60*k/bpm).toFixed(4)).filter(t=>t<end-.001);
}
export function validate(song){
  if(!Number.isFinite(song.duration)||song.duration<=0)throw new Error('无法读取歌曲时长');
  if(!Number.isFinite(song.bpm)||song.bpm<35||song.bpm>320)throw new Error('BPM 需要在 35 到 320 之间');
  if(!Number.isFinite(song.offset)||song.offset< -3600||song.offset>=song.duration)throw new Error('请检查首拍时间');
  beatClock(song);
  if(!Array.isArray(song.cues)||!song.cues.length||song.cues.length>12000)throw new Error('至少需要一个动作，最多可保存 12000 个');
  if(song.cues[0].at!==0)throw new Error('请保留从 00:00 开始的动作');
  for(let [i,cue]of song.cues.entries()){
    const end=song.cues[i+1]?.at??song.duration;
    if(!Number.isFinite(cue.at)||cue.at<0||end-cue.at<.029)throw new Error(`第 ${i+1} 个动作的起点重复或超出范围`);
    if(!Object.hasOwn(actions,cue.action)||(cue.alt&&!Object.hasOwn(actions,cue.alt)))throw new Error('无法识别动作类型');
    if((cue.action==='hey'||cue.alt==='hey')&&!cue.hits?.length)throw new Error(`请在 ${fmt(cue.at)} 的里跳段添加喊点`);
    if(cue.clap!=null&&!(typeof cue.clap==='string'&&/^[01]{8}$/.test(cue.clap)&&cue.clap.includes('1')))throw new Error('拍手需要八个拍位，至少选择一拍');
    if(cue.lift!=null&&![2,4,8].includes(cue.lift))throw new Error('上举周期应为 2、4 或 8 拍');
    if(cue.hits){
      if(!Array.isArray(cue.hits)||cue.hits.length>128)throw new Error('单个动作最多可设 128 个喊点');
      for(const [k,h] of cue.hits.entries()){
        if(!Number.isFinite(h)||h<cue.at||h>=end||k&&h-cue.hits[k-1]<.075)throw new Error(`${fmt(cue.at)} 的喊点需要在本段内按顺序排列`);
      }
    }
  }
  if(!Array.isArray(song.lyrics)||song.lyrics.length>15000)throw new Error('歌词行数或格式有误');
  for(const [i,l] of song.lyrics.entries()){
    if(!Number.isFinite(l.at)||l.at<0||l.at>=song.duration||i>0&&l.at<=song.lyrics[i-1].at)throw new Error(`第 ${i+1} 行歌词时间重复或超出范围`);
  }
  return song;
}
const clean=(s,max=128)=>String(s??'').trim().slice(0,max);
export function unpackChart(song,json){
  if(!json||!Array.isArray(json.cues)||json.lyrics!=null&&!Array.isArray(json.lyrics))throw new Error('请选择 CallLeader 导出的 JSON 文件');
  if(json.cues.some(c=>!c||typeof c!=='object'||c.at==null||c.hits!=null&&!Array.isArray(c.hits)))throw new Error('请检查 JSON 中每个动作的时间和喊点列表');
  if(json.lyrics?.some(l=>!l||typeof l!=='object'||l.at==null))throw new Error('请检查 JSON 中每一行歌词的时间');
  const track={...song,bpm:Number(json.bpm),offset:Number(json.offset??0),origin:'edited'};
  if(json.tempo!=null&&!Array.isArray(json.tempo))throw new Error('变速点列表应为数组');
  track.tempo=(json.tempo||[]).map(row=>({beat:Number(row?.beat),bpm:Number(row?.bpm)}));
  track.cues=json.cues.map(c=>({
    at:Number(c.at),action:clean(c.action,16),section:clean(c.section,24),
    ...(c.clap!=null?{clap:c.clap}:{}),...(c.lift!=null?{lift:c.lift}:{}),
    ...(c.hold===true?{hold:true}:{}),...(c.fist===true?{fist:true}:{}),
    ...(c.sing?{sing:clean(c.sing,8)}:{}),...(c.launch===true?{launch:true}:{}),
    tip:clean(c.tip,64),shout:clean(c.shout,14),alt:c.alt?clean(c.alt,16):undefined,
    hits:c.hits==null?undefined:c.hits.map(Number)
  }));
  track.lyrics=(json.lyrics||song.lyrics).map(l=>({
    at:Number(l.at),text:clean(l.text,256),translation:clean(l.translation,256),reading:clean(l.reading,256)
  }));
  return validate(track);
}
export function chartData(song){
  const {title,artist,album,duration,bpm,offset,tempo,cues,lyrics}=song;
  return {format:'CallLeader/1',title,artist,album,duration,bpm,offset,tempo,cues,lyrics};
}
export function parseLrc(text,duration){
  const offset=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000;
  const map=new Map();
  for(const line of text.split(/\r?\n/)){
    const tags=[...line.matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,4}))?\]/g)];
    const body=line.replace(/\[[^\]]*\]|<\d+:\d+(?:[.:]\d+)?>/g,'').trim();
    for(const [,m,s,f] of tags){
      const at=Math.max(0,+((+m)*60+Number(s)+Number('0.'+(f||'0'))-offset).toFixed(4));
      if(at>=duration)continue;
      const existing=map.get(at);
      const [lyric,translation='',reading='']=body.split('|').map(s=>s.trim().slice(0,256));
      if(existing?.text&&lyric&&existing.text!==lyric)existing.translation=lyric;
      else if(!existing?.text)map.set(at,{at,text:lyric,reading,translation});
    }
  }
  const lines=Array.from(map.values()).sort((a,b)=>a.at-b.at);
  if(!lines.some(l=>l.text))throw new Error('未找到有效的 [分:秒.毫秒] 歌词时间戳');
  return lines;
}

// A timestamped lyric file can also be UTF-16 when saved by a Windows lyrics editor.
export async function readChartText(file){
  if(file.size>12*1024*1024)throw new Error('歌词或 Call 本请控制在 12 MB 以内');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
  try{return new TextDecoder(encoding,{fatal:true}).decode(bytes).replace(/^\uFEFF/,'')}
  catch{throw new Error('无法识别文件编码，请存为 UTF-8 后重新导入。')}
}

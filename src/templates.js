import {masters,reference} from './guidePlans.js';
import {freshSong} from './repertoire.js';
import {catalog} from './catalog.js';
import {beatClock} from './timing.js';
import {validate} from './chart.js';
import {actions} from './motion.js';

const kind={S:'swing',B:'backbeat',J:'jump',C:'clap',D:'clap',L:'lift',H:'lift',F:'fast',R:'fast',W:'sway',P:'clap',A:'ready',X:'rest',E:'hey'};
const rounded=t=>+t.toFixed(4);
const sourceId=p=>p===20?'kokoro':'p'+p;
export const hasTemplate=p=>!!catalog[p-1]&&p!==23;
export const localTiming=p=>hasTemplate(p)&&!reference[p];
export function statusOf(s){
  if(s.origin==='edited')return '已编辑';
  if(s.origin==='sample'||s.origin==='timed')return '已校准';
  if(s.origin==='guide')return catalog[s.page-1]?.status||'待对拍';
  return '节拍草稿';
}

function parse(plan){
  return plan.split(/\s+/).map(token=>{
    const [,time,move,hits,section]=token.match(/^([\d.]+)([A-Z>+*!/]+)(?:@([\d.,]+))?(?::(.+))?$/);
    return {time:+time,move,hits:hits?.split(',').map(Number),section};
  });
}
function gesture(code){
  const [main,alternate]=code.replace(/[+*!]/g,'').split('/');
  const cue={action:kind[main]};
  if(alternate)cue.alt=kind[alternate];
  if(main==='R')cue.alt='spin';
  if(main==='D')cue.clap='11111111';
  if(main==='H'){cue.hold=true;cue.tip='保持举高，直到下一次换动作'}
  if(code.includes('+'))cue.sing='跟唱';
  if(code.includes('*'))cue.sing='合唱';
  if(code.includes('!')){cue.fist=true;cue.tip=cue.hold?'握拳举高，保持不动':'握拳完成动作'}
  return cue;
}
function expand(page,clock){
  const local=masters[page],rows=parse(local?.plan||reference[page]);
  const {seconds,position}=clock;
  const timeAt=n=>rounded(local?seconds(n):n);
  const all=[],counts={};
  let chapter=-Infinity;
  for(const [i,row] of rows.entries()){
    const at=timeAt(row.time),end=timeAt(rows[i+1]?.time??row.time+8);
    const moves=row.move.split('>');
    const gestureTime=Math.min((end-at)/moves.length,4*clock.stepAt(at));
    let section=row.section||'';
    if(!local&&!section&&(at-chapter>=25||end-at>=25||row.move==='X')){
      const cue=gesture(moves[0]),title=cue.sing||actions[cue.action].name;
      counts[title]=(counts[title]||0)+1;
      section=title+' '+counts[title];
    }
    if(section)chapter=at;
    for(const [k,code] of moves.entries()){
      const t=k?rounded(end-(moves.length-k)*gestureTime):at;
      const cue={at:t,section:k?'':section,...gesture(code)};
      if(row.hits){
        cue.hits=row.hits.map(timeAt);
        cue.shout=page===9?'Hi!':page===39?'Fu↑':page===8?'Call!':'Hey!';
      }
      if(page===8&&cue.sing)cue.tip='切换本命应援色，一起合唱';
      if(page===18&&i===0)cue.tip='跟拍合掌，可用橙色应援棒';
      if(page===12&&row.time===82.83)cue.tip='跟着念白，保持前挥';
      if(page===12&&[56.67,88.67].includes(row.time))cue.tip='可选里打、前挥或快挥';
      if(page===26&&row.time===84.33)cue.tip='可选里打、里跳或前挥';
      if(page===15&&row.time===128.75)cue.tip='开花棒，准备快挥';
      if(page===6&&section.includes('×8'))cue.tip='弱拍里跳，共八次';
      if(code.includes('P')){
        // Four-count practice variant. Keep both paths editable as regular cues.
        const lead=code.startsWith('P'),slot=lead?'action':'alt';
        const first=4*Math.round(position(t)/4);
        const parts=[];
        for(let b=first;b<position(end);b++){
          const point=rounded(seconds(b));
          if(point<t+.03||point>end-.03||![0,3].includes(b%4))continue;
          parts.push({...cue,at:point,section:''});
        }
        for(const part of [cue,...parts]){
          part[slot]=Math.round(position(part.at))%4===3?'jump':'clap';
          if(part[slot]==='clap')part.clap='11101110';
          part.tip=lead?'PPPH · 三次拍手，第四拍举棒':'前挥，备选 PPPH（三拍手一举棒）';
          all.push(part);
        }
      }else all.push(cue);
    }
  }
  return all;
}

// Keep the complete template until the final offset is known. Never rescale an
// arrangement to match file length, or overwrite the user's lyrics and audio.
export function templateFor(song,page){
  if(!hasTemplate(page))throw Error('该分 P 暂无 Call 本');
  let source=masters[page];
  if(!source&&!reference[page])source=freshSong(sourceId(page));
  const bpm=source?.bpm??song.bpm, offset=source?.offset??song.offset;
  const tempo=structuredClone(source?.tempo||[]);
  const clock=beatClock({bpm,offset,tempo});
  const cues=source?.cues||expand(page,clock);
  if(cues[0].at>=.03)cues.unshift({at:0,action:'ready',section:'准备'});
  return {...song,page,bpm,offset,tempo,cues,origin:'guide'};
}
export function translateChart(source,delta){
  if(!Number.isFinite(delta))throw Error('请输入有效的对齐时间');
  const {duration}=source,shift=t=>rounded(t+delta);
  const offset=shift(source.offset);
  if(offset>=duration||offset< -3600)throw Error('对齐后首拍超出可用范围');
  const cues=[];
  for(const original of source.cues){
    const time=shift(original.at);
    if(time>duration-.03)break;
    const cue={...original,at:Math.max(0,time)};
    if(time<0)delete cue.launch;
    if(cue.hits){
      cue.hits=cue.hits.map(shift).filter(h=>h>=cue.at&&h<duration);
      if(!cue.hits.length){
        delete cue.hits;delete cue.shout;
        if(cue.action==='hey')cue.action='fast';
        if(cue.alt==='hey')delete cue.alt;
      }
    }
    if(cue.at<.03){cues.length=0;cue.at=0}
    cues.push(cue);
  }
  if(!cues.length)throw Error('对齐后没有动作留在歌曲内');
  if(cues[0].at>0){
    if(cues[0].action==='ready'&&!cues[0].sing&&!cues[0].hits&&!cues[0].launch)cues[0].at=0;
    else cues.unshift({at:0,action:'ready',section:'准备'});
  }
  return validate({...source,cues,offset});
}
export function autoGuide(song,exact=false){
  const {page,duration}=song;
  if(song.origin!=='auto'||!hasTemplate(page))return song;
  const full=templateFor(song,page);
  const span=full.cues.at(-1).at;
  if(!exact&&(duration<Math.max(30,span*.68)||duration>span*1.65+15||page===39&&duration>115))return song;
  const result=translateChart(full,0);
  if(exact)result.origin='timed';
  return result;
}

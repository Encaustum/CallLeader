import {catalog} from './catalog.js';
import {beatClock} from './timing.js';
import {demo} from './kokoro.js';
import {trackwaves} from './trackwaves.js';
import guideHashes from './guideHashes.json';
import hashes from './tracks.json';
import {linesFor} from './tracklines.js';

// Beat numbers are zero based, relative to the local master. Each pattern was
// fitted to that recording independently. A concert video has different cuts.
const spin={alt:'spin'}, jump={alt:'jump'}, launch={launch:true};
const la={sing:'跟唱',tip:'跟着唱 La，后半句留出换气'};
const pieces=[
  {page:10,album:'迷跡波',duration:176.494875,bpm:222,offset:.638,
   plan:[
    [null,'ready','前奏'],[0,'backbeat'],[40,'clap','主歌 1'],
    [64,'jump','里跳 1',{tip:'数四次，落地后换回里打'}],
    [72,'backbeat'],[96,'jump','里跳 2',{tip:'再来四次，接着改为前挥'}],
    [104,'swing','过渡'],[165,'fast','副歌 1'],
    [224,'backbeat','间奏'],[256,'backbeat','主歌 2'],
    [352,'jump','里跳 3'],[384,'swing','过渡'],[452,'lift','桥段'],
    [509,'fast','末副歌',{tip:'先快挥三拍，下一拍起跳'}],
    [512,'fast','',launch],[554,'fast','',{tip:'最后一组快挥，准备换前挥'}],
    [564,'swing'],[576,'swing','',launch],[592,'jump','尾奏'],[640,'rest']
   ]},
  {page:22,album:'跡暖空',duration:243.925624,bpm:185,offset:.480,
   plan:[
    [null,'ready','前奏'],[0,'swing','',{tip:'前挥两拍一次，可选粉色应援棒'}],[16,'jump'],
    [48,'swing','主歌 1'],[112,'backbeat','预副歌 1'],[176,'lift'],
    [184,'fast','副歌 1',spin],[280,'swing','间奏 1'],[312,'lift'],
    [320,'swing','主歌 2'],[384,'backbeat','预副歌 2'],[440,'lift'],
    [448,'jump','间奏 2'],[488,'swing','桥段'],[552,'lift'],
    [592,'swing','末副歌'],[616,'lift'],[624,'fast','',spin],
    [656,'swing','尾奏'],[680,'lift'],[688,'rest']
   ]},
  {page:27,album:'致並跡',duration:221.471927,bpm:183,offset:.893,
   plan:[
    [null,'ready','前奏',{tip:'听吉他入拍，鼓声进来后抬手'}],[56,'swing'],[64,'jump'],
    [69,'jump','跟唱 1',la],[80,'jump'],[88,'swing','主歌 1'],
    [168,'fast','副歌 1',spin],[220,'lift'],
    [229,'swing','跟唱 2',la],[240,'swing'],[248,'swing','主歌 2'],
    [344,'fast','副歌 2',spin],[396,'lift'],[408,'jump','间奏'],
    [432,'swing','桥段'],[496,'lift'],[536,'fast','末副歌',{...launch,...spin}],
    [556,'lift'],[560,'swing'],[616,'lift'],
    [621,'swing','跟唱 3',la],[632,'swing','尾奏'],[640,'lift'],[658,'rest']
   ]},
  {page:28,album:'致並跡',duration:298.167438,bpm:180,offset:1.120,
   tempo:[{beat:420,bpm:175},{beat:544,bpm:180}],
   plan:[
    [null,'ready','前奏'],[0,'backbeat'],[36,'jump'],[72,'swing','主歌 1'],
    [162,'fast','副歌 1',spin],[226,'lift'],[240,'swing','主歌 2'],
    [354,'fast','副歌 2',spin],[418,'lift'],[456,'lift','独白',{tip:'双手保持上举，听独白与鼓声'}],
    [516,'swing','过渡'],[544,'jump','间奏',{alt:'swing',tip:'随吉他欢呼，跟着第 2、4 拍举棒'}],
    [618,'fast','末副歌',spin],[680,'lift'],
    [684,'sway','跟唱 1',{sing:'跟唱',tip:'双手同向，唱出前半句'}],
    [716,'sway','',{tip:'保持左右挥，听主唱回应'}],
    [744,'sway','跟唱 2',{sing:'跟唱',tip:'再唱一遍，留意这次的尾句'}],
    [780,'sway','尾奏'],[850,'rest']
   ]},
  {page:33,album:'致並跡',duration:233.662404,bpm:190,offset:1.200,
   plan:[
    [null,'ready','前奏'],[0,'fast','',jump],[36,'swing','主歌 1'],
    [164,'fast','副歌 1'],[252,'lift'],[260,'fast','间奏',jump],
    [292,'swing','主歌 2'],[388,'fast','副歌 2'],[476,'lift'],
    [492,'lift','桥段'],[524,'jump'],[544,'lift'],
    [584,'fast','末副歌',launch],[652,'lift'],
    [660,'lift','合唱',{alt:'sway',sing:'合唱',tip:'跟着四组 La 合唱，可切换雨刷'}],
    [720,'lift','尾奏'],[728,'rest']
   ]}
];
function piece(spec){
  const {page,bpm,offset,tempo,duration,album,plan}=spec;
  const {seconds}=beatClock(spec);
  const song={id:'p'+page,src:'assets/p'+page+'.mp3',page,title:catalog[page-1].title,artist:'MyGO!!!!!',album,
    duration,bpm,offset,tempo:tempo?.map(p=>({...p})),wave:trackwaves[page],cover:'assets/p'+page+'.jpg',
    cues:plan.map(([n,action,section='',attr])=>({at:n==null?0:+seconds(n).toFixed(4),action,section,...attr})),
    lyrics:linesFor(page),origin:'sample'};
  return song;
}
export const builtIn=id=>Object.hasOwn(hashes,id);
export const freshSong=id=>id==='kokoro'?demo():piece(pieces.find(s=>'p'+s.page===id));
export const collection=()=>[demo(),...pieces.map(piece)];
// Exact bytes are required for automatic deduplication. Different cuts of the
// same title (including live versions) remain separate editable recordings.
export async function identifyFile(file){
  if(file.size>15*1024*1024||!globalThis.crypto?.subtle)return;
  try{
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()));
    const digest=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
    const id=Object.keys(hashes).find(id=>hashes[id]===digest);
    const page=Number(Object.keys(guideHashes).find(p=>guideHashes[p]===digest));
    if(id||page)return {id,page};
  }catch{}
}

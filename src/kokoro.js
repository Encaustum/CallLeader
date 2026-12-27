// The timing here is measured against the user's local stereo master, not the live recording.
import {wave} from './wave.js';
import {linesFor} from './tracklines.js';

const bpm=182, offset=.458;
const sec=n=>+(offset+60*n/bpm).toFixed(4);

const plan=[
  [null,'ready','前奏'],[8,'clap'],[44,'jump'],
  [84,'swing','主歌 1'],[172,'lift'],[182,'ready'],
  [184,'fast','副歌 1','spin'],[216,'hey'],[248,'swing'],[252,'lift'],
  [256,'swing','间奏 1'],[292,'swing','主歌 2'],[348,'lift'],[358,'ready'],
  [360,'fast','副歌 2','spin'],[392,'hey'],[424,'swing'],[429,'lift'],
  [444,'swing','间奏 2'],[480,'lift','桥段'],
  [528,'fast','末副歌','spin'],[544,'hey'],[576,'swing'],[588,'lift'],
  [592,'swing','尾奏'],[633,'rest']
];
export function demo(){
  return {
    id:'kokoro',page:20,src:'assets/kokoro.mp3',title:'孤壊牢',artist:'MyGO!!!!!',album:'跡暖空',duration:215.574,
    bpm,offset,cover:'assets/kokoro.jpg',wave,
    cues:plan.map(([n,action,section,alt])=>({
      at:n===null?0:sec(n),action,section:section||'',alt,
      ...(action==='hey'?{hits:[1,3,5,9,11,17,19].map(k=>sec(n+k)),shout:'Hey!'}:{})
    })),
    lyrics:linesFor(20),
    origin:'sample'
  };
}

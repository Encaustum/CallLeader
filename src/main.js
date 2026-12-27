
import {Stage} from './stage.js';
import {Player} from './player.js';
import {Lesson} from './lesson.js';
import {decorate} from './icons.js';
import {$,click,on,defaults,recall,remember} from './common.js';
import {Guide} from './guide.js';
import {Dialogs} from './dialogs.js';
import {controls} from './controls.js';

decorate();
const options={...defaults,...recall('options',{})};
const stage=new Stage($('stage'),options);
const player=new Player(options);
const lesson=new Lesson(player,stage);
export const app={stage,player,lesson,options};
let previous=performance.now(),idle=0,renderTime=-1,guide=null;
function update(now=performance.now(),force=false){
  if(player.paused)idle+=Math.min((now-previous)*.001,.1);
  else idle=0;
  previous=now;
  force=force||player.dirty;
  player.dirty=false;
  if(guide){guide.draw(now,force);return}
  if(!player.line)return;
  if(!force&&now-renderTime<(player.paused?33:12))return;
  renderTime=now;
  player.checkLoop();
  lesson.draw(player.getFrame(player.time+idle),now,force);
}
function frame(now){update(now);requestAnimationFrame(frame)}
app.refresh=()=>update(performance.now(),true);
app.setGuide=g=>{guide=g;app.refresh()};
app.save=()=>{remember('options',options);player.dirty=true};
// The guide needs a beat clock and a resting pose even before the first import.
app.setSong=(s,data)=>{
  const empty=!s;
  $('app').classList.toggle('empty-library',empty);
  $('edit').disabled=empty;
  player.setSong(s||{id:null,title:'导入歌曲',artist:'',duration:4,bpm:120,offset:0,
    cues:[{at:0,action:'ready'}],lyrics:[],wave:[]},data);
  app.refresh();
};
app.dialogs=new Dialogs();
app.guide=new Guide(app);
controls(app);
app.setSong();
click('startImport',()=>$('files').click());
click('startGuide',()=>app.openGuide('clap'));
click('startCatalog',async()=>{await app.library.open();$('guideTab').click()});
requestAnimationFrame(frame);
click('play',()=>player.toggle());
on('seek','input',()=>{player.seek(+$('seek').value,true);app.refresh()});
click('previousCue',()=>player.moveCue(-1));click('nextCue',()=>player.moveCue(1));
click('back',()=>player.seek(player.time-5,true));click('forward',()=>player.seek(player.time+5,true));
click('zoom',()=>{options.closeup=!options.closeup;app.save()});
click('mirror',()=>{options.mirror=!options.mirror;app.save()});
click('resetView',()=>stage.recenter());
click('practice',()=>player.practiceOn(!player.practice));
click('mute',()=>{player.mute();app.save()});
on('vol','input',()=>{player.setVolume(+$('vol').value);remember('options',options)});
click('clicker',()=>{options.metronome=!options.metronome;player.ticks.wake();player.controls();app.save()});
import {Library} from './library.js';
app.library=new Library(app);
import {Editor} from './editor.js';
app.editor=new Editor(app);
window.addEventListener('beforeunload',e=>{
 if(!window.chrome?.webview&&app.dialogs.type==='editor'&&app.editor.dirty&&!app.editor.committed){
   e.preventDefault();e.returnValue='';
 }
});

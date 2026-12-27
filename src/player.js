import {clamp} from './geometry.js';
import {buildTimeline,frameAt,indexAt,fmt,validate} from './chart.js';
import {$,label,on,pressed,setIcon,setTrack,normalSpeed,toast,esc} from './common.js';

class TickTrack{
  constructor(){
    this.ctx=null;this.nodes=new Set();this.scheduled=new Set();
  }
  wake(){
    try{this.ctx??=new AudioContext({latencyHint:'interactive'});
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    }catch{ /* Playback and the visual pulse work without Web Audio. */ }
  }
  reset(){
    this.scheduled.clear();for(const n of this.nodes){try{n.stop()}catch{}}
    this.nodes.clear();
  }
  tick(id,wait,accent,volume){
    if(!this.ctx||this.scheduled.has(id)||wait<-.045||volume<=0)return;
    const ctx=this.ctx,start=ctx.currentTime+Math.max(0,wait),o=ctx.createOscillator(),g=ctx.createGain();
    const len=accent===2?.108:.048;
    o.frequency.value=[860,1240,1620][accent];
    o.frequency.exponentialRampToValueAtTime(accent===2?830:460,start+len);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(volume*[.21,.31,.39][accent],start+.002);
    g.gain.exponentialRampToValueAtTime(.0001,start+len);
    o.connect(g).connect(ctx.destination);o.start(start);o.stop(start+len+.025);
    this.scheduled.add(id);this.nodes.add(o);o.onended=()=>{o.disconnect();g.disconnect();this.nodes.delete(o)};
  }
  schedule(player){
    const {line,audio,options:o}=player;
    if(!line||audio.paused||audio.muted||audio.seeking||audio.readyState<2||(!o.metronome&&!o.voice))return;
    const t=audio.currentTime,until=Math.min(t+.115*audio.playbackRate,player.loop?.b??line.duration);
    const add=(key,at,which)=>this.tick(key,(at-t)/audio.playbackRate,which,audio.volume);
    if(o.metronome){
      let i=Math.max(0,indexAt(line.beats,t-.043)+1);
      for(;i<line.beats.length&&line.beats[i].at<until;i++){
        const b=line.beats[i];add('b'+i,b.at,b.beat%4===0?1:0);
      }
    }
    if(o.voice){
      const i=indexAt(line.cues,t);
      for(const cue of line.cues.slice(Math.max(0,i),i+2)){
        const calls=cue.action==='jump'&&!cue.sing&&!cue.hits.length?cue.times:cue.hits;
        for(const at of calls)if(at>=t-.045&&at<until)add('c'+at,at,2);
      }
    }
  }
}
export class Player{
  constructor(options){
    this.options=options;this.audio=$('audio');this.ticks=new TickTrack();
    this.seekTarget=null;this.loop=null;this.a=null;this.practice=false;this.errorReported=false;
    this.liveURL=null;
    for(const ev of ['pause','play','ended','ratechange','seeking','seeked','waiting']){
      on('audio',ev,()=>{
        if(ev==='seeked')this.seekTarget=null;
        if(ev==='ended'){
          if(this.loop){
            if(this.practice)this.finishPractice(true);
            this.seek(this.loop.a,false,true);this.play();
          }else if(this.practice)this.finishPractice();
        }
        if(ev!=='play')this.ticks.reset();
        this.controls();
      });
    }
    on('audio','loadedmetadata',()=>{
      if(!this.song)return;
      if(this.seekTarget!=null&&Number.isFinite(this.audio.duration)){
        this.audio.currentTime=clamp(this.seekTarget,0,this.audio.duration);
        this.seekTarget=null;
      }
      this.setRate(this.options.rate);
    });
    on('audio','error',()=>{
      if(!this.audio.src||this.errorReported)return;
      this.errorReported=true;
      toast('音乐文件无法播放，请检查文件或重新导入歌曲',5600);
    });
    setInterval(()=>{if(!this.paused){this.checkLoop();this.ticks.schedule(this)}},30);
    this.setVolume(options.volume,options.muted);
  }
  get paused(){return this.audio.paused||this.audio.ended}
  get time(){return this.seekTarget??this.audio.currentTime??0}
  setSong(song,blob=null){
    validate(song);
    this.audio.pause();
    this.ticks.reset();
    this.setLoop(null);
    this.practice=false;this.resetScore();
    this.song=song;this.seekTarget=null;this.errorReported=false;
    const was=this.liveURL;
    this.liveURL=blob?URL.createObjectURL(blob):null;
    if(this.liveURL)this.audio.src=this.liveURL;
    else this.audio.removeAttribute('src');
    if(was)URL.revokeObjectURL(was);
    this.audio.preservesPitch=true;this.audio.load();this.rebuild();this.controls();
    this.setRate(this.options.rate);
  }
  rebuild(){
    this.line=buildTimeline(this.song,this.options.alt);
    this.ticks.reset();this.frame=null;this.resetScore();
    $('seek').max=this.song.duration;label('duration',fmt(this.song.duration));
    label('title',this.song.title);label('artist',this.song.artist);label('album',this.song.album||'');
    document.title=this.song.title+' · CallLeader';
    $('cover').src=this.song.cover||'assets/icon.svg';
    $('markers').innerHTML=this.line.sections.slice(1).map(s=>`<b style="left:${s.at/this.song.duration*100}%" class="${s.name.includes('副歌')?'drop':''}"></b>`).join('');
    this.dirty=true;
  }
  async play(){
    if(!this.liveURL)return false;
    if(this.options.metronome||this.options.voice)this.ticks.wake();
    if(this.loop&&(this.time<this.loop.a-.02||this.time>=this.loop.b-.006))this.seek(this.loop.a);
    else if(!this.loop&&(this.audio.ended||this.time>=this.song.duration-.015))this.seek(0);
    try{await this.audio.play();return true}catch(e){
      if(e.name!=='AbortError')toast('无法播放，请检查歌曲文件和系统音频设备',5000);
      return false;
    }
  }
  pause(){this.audio.pause();this.ticks.reset()}
  toggle(){if(this.paused)return this.play();this.pause()}
  seek(t,escapeLoop=false,keepScore=false){
    t=clamp(t,0,this.line.duration);
    if(!Number.isFinite(t))return;
    if(this.loop&&(t<this.loop.a||t>=this.loop.b)){
      if(escapeLoop)this.setLoop(null);else t=clamp(t,this.loop.a,this.loop.b-.01);
    }
    if(!this.audio.readyState)this.seekTarget=t;
    else{this.seekTarget=null;this.audio.currentTime=t;}
    this.ticks.reset();this.dirty=true;
    if(this.practice&&!keepScore)this.resetScore();
  }
  moveCue(n){
    const i=indexAt(this.line.cues,this.time+.002);
    const prev=n<0&&this.time>this.line.cues[i].at+.95;
    const j=clamp(i+(prev?0:n),0,this.line.cues.length-1);
    this.seek(this.line.cues[j].at,true);
  }
  getFrame(clock){
    const effective=clamp(this.time+this.options.delay*.001*this.audio.playbackRate,0,this.song.duration);
    return this.frame=frameAt(this.line,effective,{clock,still:this.paused});
  }
  setVolume(value,muted=false){
    this.audio.volume=clamp(value);this.options.volume=this.audio.volume;
    this.audio.muted=muted;this.options.muted=muted;
    $('vol').value=muted?0:value;setTrack($('vol'));
    setIcon('mute',muted||!value?'mute':'volume',21);
    this.ticks.reset();
  }
  mute(){
    if(this.audio.muted||!this.audio.volume)this.setVolume(this.audio.volume||.72,false);
    else this.setVolume(this.audio.volume,true);
  }
  setRate(rate){
    this.options.rate=rate;
    this.audio.playbackRate=rate;this.audio.defaultPlaybackRate=rate;
    label('speed',normalSpeed(rate));this.ticks.reset();
    if(this.song)label('tempo',String(+(rate*60/this.line.clock.stepAt(this.time)).toFixed(1)));
  }
  controls(){
    const playing=!this.paused;
    setIcon('play',playing?'pause':'play',29);
    $('play').ariaLabel=playing?'暂停':'播放';$('play').title=$('play').ariaLabel+'（空格）';
    $('app').classList.toggle('playing',playing);
    pressed('clicker',this.options.metronome);pressed('practice',this.practice);
    $('practice').classList.toggle('active',this.practice);
    if(this.practice&&!this.messageUntil)this.tapPrompt();
    if(this.onControls)this.onControls();
  }
  setLoop(a,b,name='A-B 循环',cueIndex=null){
    if(a!=null&&(!Number.isFinite(b)||b-a<.18||a<0||b>this.line.duration+.001))return false;
    this.loop=a==null?null:{a,b,name,cueIndex};this.a=null;
    $('loop-area').hidden=!this.loop;
    if(this.loop){
      $('loop-area').style.left=a/this.line.duration*100+'%';
      $('loop-area').style.width=(b-a)/this.line.duration*100+'%';
    }
    label('loopLabel',this.loop?name:'A-B 循环');
    $('loop').classList.toggle('active',!!this.loop);
    $('loop').title=this.loop?fmt(a,2)+' – '+fmt(b,2)+' · 点击修改循环':'循环播放';
    this.ticks.reset();
    if(this.practice)this.resetScore();
    return true;
  }
  checkLoop(){
    if(!this.loop||this.paused||this.audio.seeking||this.time<this.loop.b-.003)return;
    if(this.practice)this.finishPractice(true);
    this.seek(this.loop.a,false,true);
  }
  resetScore(){
    this.used=new Set();this.score=[];this.missed=0;this.startTime=this.time;this.lastTap=-1;
    this.targets=this.loop?.cueIndex!=null?this.line.targets.filter(x=>x.idx===this.loop.cueIndex):this.line?.targets||[];
    this.messageUntil=0;this.tapPrompt();
  }
  tapPrompt(){
    const btn=$('stage-message');
    btn.classList.toggle('tap',this.practice);btn.tabIndex=this.practice?0:-1;
    btn.title=this.practice?'跟着动作点击或按 F，按 Esc 查看成绩':'';
    const active=this.line?.cues[this.loop?.cueIndex]?.hits?.length?'喊点亮起时按 F 或点这里':'按 F 或点这里跟拍';
    label('stage-message',this.practice?(this.paused?'点这里继续跟拍':active):'');
  }
  practiceOn(state){
    if(!state&&this.practice){this.finishPractice();return}
    this.practice=state;this.resetScore();this.controls();
    if(state){
      this.showFeedback(this.line.cues[this.loop?.cueIndex]?.hits?.length?'只跟喊点，按 F 或点这里':'跟着动作按 F 或点这里',2400);
      if(this.paused)this.play();
    }
  }
  showFeedback(msg,ms=750){
    label('stage-message',msg);this.messageUntil=performance.now()+ms;
  }
  testTap(){
    if(!this.practice){
      const wasPaused=this.paused;
      this.practiceOn(true);if(wasPaused)return;
    }
    if(this.paused){this.play();return}
    const targets=this.targets,t=this.time+this.options.delay*.001*this.options.rate,step=this.line.clock.stepAt(t);
    if(t-this.lastTap<.088*this.options.rate)return;
    this.lastTap=t;
    const i=indexAt(targets,t);
    const candidates=[targets[i],targets[i+1]].filter(v=>v&&v.at>=this.startTime-.075&&!this.used.has(v)&&(!this.loop||v.at<this.loop.b));
    const nearest=candidates.sort((a,b)=>Math.abs(a.at-t)-Math.abs(b.at-t))[0];
    if(!nearest||Math.abs(nearest.at-t)>Math.min(.24*this.options.rate,step*.62)){
      this.missed++;this.showFeedback('听节拍，等待下一次',420);return;
    }
    const diff=Math.round((t-nearest.at)*1000/this.options.rate);
    this.score.push(diff);this.used.add(nearest);
    this.showFeedback(Math.abs(diff)<=72?'正好！  '+Math.abs(diff)+' ms':(diff<0?'早了 ':'晚了 ')+Math.abs(diff)+' ms',460);
  }
  finishPractice(looped=false){
    const hits=this.score.length;
    const all=this.targets.filter(x=>x.at>=this.startTime-.075&&x.at<(looped?this.loop.b:this.time+.05)).length;
    const err=hits?Math.round(this.score.reduce((a,b)=>a+Math.abs(b),0)/hits):0;
    const msg=hits?`命中 ${hits}/${Math.max(all,hits)}，平均偏差 ${err} ms${this.missed?'，空按 '+this.missed+' 次':''}`:all?`命中 0/${all}，再试一次`:'本段暂无跟拍点';
    this.practice=looped;this.resetScore();this.controls();
    if(looped)this.startTime=this.loop.a;
    this.showFeedback(msg,looped?1800:4400);
  }
}

import {emphasis,riseText,defaultClap,claps,lifts,rhythmNote} from './rhythm.js';
import {actions} from './motion.js';
import {clamp} from './geometry.js';
import {defaultHits} from './chart.js';
import {icon,illustration} from './icons.js';
import {$,$$,click,on,label,normalSpeed,setIcon,pressed} from './common.js';

const steps={
  clap:['合掌','打开','抬到胸前，双掌相对。','在亮起的拍位合掌，连续拍手时缩小开合幅度。','拿着荧光棒时先收好，避免碰到旁人。'],
  backbeat:['挥出','收回','双脚站稳，手肘靠近身体，荧光棒举在胸前。','第 1、3 拍收回，第 2、4 拍向前上方送出。','放松肩膀，膝盖稍微跟拍，双脚留在地面。'],
  jump:['Hai!','收棒','强拍收棒，与里打的起手相同。','在第 2、4 拍向上打出并喊 Hai！可配合轻跳。','落地时屈膝缓冲。现场不方便跳时，可以只举棒。'],
  swing:['挥出','收回','双手抬到额头前方，棒尖朝上。','第 1、3 拍把棒向前送，第 2、4 拍收回来。','拖动右边的角色转到侧面，可以看清挥出的幅度。'],
  lift:['到顶','上举','从胸前起手，沿弧线向前上方缓缓举起。','一轮的最后一拍举到最高点，再收回胸前。','2/8 表示八拍举两次，在第 4、8 拍到顶。'],
  fast:['快挥','快挥','先学会前挥，再把动作缩小。','每拍挥出一次，半拍时收回。','先用半速对齐每一次鼓点，熟悉后再提速。'],
  spin:['左高','右高','双臂举过头顶，棒尖朝内，两根棒横放。','双手一上一下，沿前后方向错开半圈转动，两拍一圈。','拖动角色看侧面，点半拍看双棒一前一后。'],
  hey:['Hey!','快挥','先保持每拍一次的小幅快挥。','在亮起的金色拍位喊 Hey 并轻跳，共三组。','第一组 3 次，空 1 次，第二组 2 次，空 2 次，最后再跳 2 次。'],
  sway:['向右','向左','两支荧光棒举到头顶两侧。','左右各用两拍，双手同向移动。','脚底站稳，重心跟着手臂小幅移动。']
};
const names=Object.keys(steps);
export class Guide{
  constructor(app){
    this.app=app;this.metronome=app.options.metronome;this.active=false;this.playing=false;this.rate=.75;this.t=0;this.last=0;
    app.openGuide=key=>this.open(key);
    click('guide',()=>this.open('clap'));
    click('learn',()=>this.close());
  }
  open(key,mode=null){
    const {player:p,dialogs:d}=this.app;
    if(!this.active){
      this.resume=!p.paused;p.pause();
      if(p.practice)p.practiceOn(false);
      $('stage-message').textContent='';$('heyPop').classList.remove('on');
    }
    p.ticks.reset();if(this.metronome||p.options.voice)p.ticks.wake();
    d.hidePop();this.active=true;this.playing=true;this.last=0;this.t=0;
    this.kind=Object.hasOwn(steps,key)?key:'clap';
    const a=actions[this.kind],text=steps[this.kind].slice();
    if(this.kind==='sway'&&p.options.mirror)text.splice(0,2,'向左','向右');
    if(this.kind==='spin'&&p.options.mirror)text.splice(0,2,'右高','左高');
    if(p.options.quiet&&this.kind==='jump'){
      text[0]='Hai!';text[1]='收棒';
      text[3]='第 1、3 拍准备，第 2、4 拍举棒喊 Hai！';
      text[4]='保持双脚着地，注意肩膀放松。';
    }
    if(p.options.quiet&&this.kind==='hey'){
      text[3]='金色拍位原地举棒并喊 Hey，共三组。';
      text[4]='第一组 3 次，空 1 次，第二组 2 次，空 2 次，最后再举 2 次。';
    }
    this.step=p.line.clock.stepAt(p.time);this.length=this.kind==='hey'?24:8;
    this.cue={at:0,end:this.length*this.step,action:this.kind,hits:this.kind==='hey'?defaultHits(0,60/this.step,999):this.kind==='jump'?[1,3,5,7].map(k=>k*this.step):[]};
    const match=[p.frame?.cue,p.frame?.next,p.frame?.prev].find(c=>c?.action===this.kind);
    let selector='';
    if(this.kind==='clap'||this.kind==='lift'){
      const clap=this.kind==='clap';
      const choices=clap?{...claps}:{8:'1/8 · 八拍一次',4:'2/8 · 四拍一次',2:'4/8 · 两拍一次'};
      if(clap&&match?.clap&&!choices[match.clap])choices[match.clap]='本段自选拍位';
      const selected=clap?(mode||match?.clap||defaultClap):+(mode||match?.lift||4);
      this.cue[this.kind]=selected;
      if(!clap)text[4]=lifts[selected]+' 表示八拍举'+8/selected+'次，点下方数字查看每一拍。';
      selector=`<select aria-label="示范节奏" id="gRhythm">${Object.entries(choices).map(([k,v])=>`<option value="${k}" ${k==selected?'selected':''}>${v}</option>`).join('')}</select>`;
    }
    $('app').classList.add('guiding');
    $('learn').classList.remove('active');$('guide').classList.add('active');
    $('guideContent').hidden=false;$('guidePlayer').hidden=false;$('player').hidden=true;
    document.querySelector('.lesson').hidden=true;
    $('guideContent').innerHTML=`
      <div class="line-between"><h2>动作图鉴</h2><button class="tooltext" id="guideExit">返回跟练 ${icon('chevron',16)}</button></div>
      <div class="chips">${names.map(k=>`<button data-action="${k}" class="chip ${k===this.kind?'selected':''}">${k==='hey'?'Hey 里跳':actions[k].name}</button>`).join('')}</div>
      <div class="lesson-title"><div><h1>${a.name}${selector}</h1><p>${p.options.quiet&&['hey','jump'].includes(this.kind)?'原地跟练 · 双脚着地，举棒代替跳跃':rhythmNote(this.cue)||a.note}</p></div>${illustration(a.icon)}</div>
      <div class="cue-steps">${text.slice(2).map((v,i)=>`<p><b>${i+1}</b>${v}</p>`).join('')}</div>
      <div class="guide-beats"><div class="line-between guide-head"><h4>拍位练习</h4>
        <div class="btn-row"><button id="gHalfBack" class="chip" title="向前半拍（,）">−½ 拍</button>
        <button id="gHalfNext" class="chip" title="向后半拍（.）">＋½ 拍</button>
        <button id="gClicker" class="chip" title="节拍器（T）">${icon('beat',15)}<span id="guideBpm"></span></button></div></div>
      <div id="steps" class="${this.kind==='hey'?'multi':''}">${Array.from({length:this.length},(_,i)=>{
        const on=this.kind==='hey'?this.cue.hits.some(t=>Math.abs(t-i*this.step)<.02):this.kind==='sway'?i%4<2:emphasis(this.cue,a,i);
        return `<button data-beat="${i}" class="${on?'hit':''}"><b>${i%8+1}</b><span>${this.kind==='lift'?riseText(this.cue,i):text[on?0:1]}</span></button>`;
      }).join('')}</div></div>`;
    $('guidePlayer').innerHTML=`<button class="tooltext" id="gPrev">${icon('prevCue',16)}上个动作</button>
      <div class="gtransport"><button class="bare" id="gReset" title="从第一拍开始">${icon('reset',19)}</button>
      <button id="gPlay" class="play-button" aria-label="暂停"></button>
      <div class="chips">${[.5,.75,1].map(r=>`<button class="chip" data-g-rate="${r}">${normalSpeed(r)}</button>`).join('')}</div></div>
      <button class="tooltext" id="gNext">下个动作 ${icon('nextCue',16)}</button>`;
    $$('[data-action]').forEach(e=>e.onclick=()=>this.open(e.dataset.action));
    if(selector)$('gRhythm').onchange=e=>this.open(this.kind,e.target.value);
    this.buttons=$$('[data-beat]');
    this.buttons.forEach(e=>e.onclick=()=>this.gotoBeat(+e.dataset.beat));
    click('gHalfBack',()=>this.key(','));click('gHalfNext',()=>this.key('.'));click('gClicker',()=>this.key('t'));
    click('guideExit',()=>this.close());click('gPlay',()=>this.key(' '));
    click('gPrev',()=>this.key('arrowleft'));click('gNext',()=>this.key('arrowright'));
    click('gReset',()=>{this.t=0;this.last=0;this.controls();this.app.refresh()});
    $$('[data-g-rate]').forEach(e=>e.onclick=()=>{this.rate=+e.dataset.gRate;this.controls()});
    this.controls();this.app.setGuide(this);
  }
  gotoBeat(beat){
    this.playing=false;
    this.t=((beat%this.length)+this.length)%this.length*this.step;
    this.controls();this.app.refresh();
  }
  controls(){
    const p=this.app.player;
    p.ticks.reset();
    if(this.playing&&(this.metronome||p.options.voice))p.ticks.wake();
    pressed('gClicker',this.metronome);
    $('gClicker').classList.toggle('selected',this.metronome);
    setIcon('gPlay',this.playing?'pause':'play',27);
    $('gPlay').ariaLabel=this.playing?'暂停':'播放';
    label('guideBpm',+(60/this.step*this.rate).toFixed(1)+' BPM');
    $$('[data-g-rate]').forEach(e=>e.classList.toggle('selected',+e.dataset.gRate===this.rate));
  }
  draw(now,force){
    if(!this.active)return;
    if(this.playing&&this.last){
      this.t+=clamp(now-this.last,0,100)*.001*this.rate;
      if(this.t>=this.cue.end){this.t%=this.cue.end;this.app.player.ticks.reset()}
    }
    this.last=now;
    const beat=this.t/this.step;
    const {ticks,options:o,audio}=this.app.player;
    if(this.playing&&(this.metronome||o.voice)&&!audio.muted){
      const n=Math.max(0,Math.ceil(beat-.035*this.rate/this.step));
      const target=n*this.step,wait=(target-this.t)/this.rate;
      const chant=o.voice&&this.cue.hits.some(t=>Math.abs(t-target)<.002);
      if(n<this.length&&wait<.085&&(this.metronome||chant))ticks.tick('g'+n,wait,chant?2:n%4===0?1:0,audio.volume);
    }
    if(force&&this.kind==='sway')this.buttons.forEach((e,i)=>{
      e.querySelector('span').textContent=(i%4<2)!==o.mirror?'向右':'向左';
    });
    if(force&&this.kind==='spin')this.buttons.forEach((e,i)=>{
      e.querySelector('span').textContent=(i%2===0)!==o.mirror?'左高':'右高';
    });
    const frame={time:this.t,beat,step:this.step,cue:this.cue,clock:this.t,still:!this.playing};
    this.buttons.forEach((e,i)=>e.classList.toggle('focus',Math.floor(beat+.0001)===i));
    $('heyPop').classList.toggle('on',this.cue.hits.some(at=>this.t>=at-.003&&this.t-at<.229));
    label('heyPop',this.kind==='jump'?'Hai!':'Hey!');$('heyPop').classList.remove('custom');
    if(force){
      const o=this.app.options;pressed('mirror',o.mirror);pressed('zoom',o.closeup);
      setIcon('zoom',o.closeup?'shrink':'expand',19);
    }
    this.app.stage.draw(frame,now,force);
  }
  key(key){
    if(key===' '){this.playing=!this.playing;this.controls()}
    else if(key==='escape')this.close();
    else if(key==='t'){this.metronome=!this.metronome;this.controls()}
    else if(key==='.'||key===','){
      const beat=this.t/this.step;
      this.gotoBeat(key==='.'?(Math.floor(beat*2+.0001)+1)/2:(Math.ceil(beat*2-.0001)-1)/2);
    }
    else this.open(names[(names.indexOf(this.kind)+(key==='arrowright'?1:-1)+names.length)%names.length]);
  }
  close(resume=this.resume){
    if(!this.active)return;
    this.app.player.ticks.reset();
    this.active=false;this.playing=false;
    $('app').classList.remove('guiding');
    $('learn').classList.add('active');$('guide').classList.remove('active');
    $('guideContent').hidden=true;$('guidePlayer').hidden=true;$('player').hidden=false;
    $('guideContent').replaceChildren();$('guidePlayer').replaceChildren();
    document.querySelector('.lesson').hidden=false;
    this.app.setGuide(null);
    if(resume)this.app.player.play();
  }
}

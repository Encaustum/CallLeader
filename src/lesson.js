import {emphasis,wrap} from './rhythm.js';
import {illustration} from './icons.js';
import {clamp} from './geometry.js';
import {fmt} from './chart.js';
import {$,label,esc,pressed,setIcon} from './common.js';

function cueNote(c,o){
  if(c.tip)return c.tip;
  if(c.launch)return (o.quiet?'先原地举棒，再':'第一拍起跳，再')+c.a.name;
  if(c.action==='jump'&&o.quiet)return '第 2、4 拍原地举棒喊 Hai！';
  if(c.action==='hey'){
    const groups=c.hits.length===7?' · 3＋2＋2':'';
    const rhythm=c.hits.length===7&&c.hits.every((h,j)=>Math.abs(h-c.hits[0]-[0,2,4,8,10,16,18][j]*c.beatSeconds)<.05);
    return (o.quiet?'喊点时原地举棒':'喊点时轻跳举棒')+(rhythm?groups:'');
  }
  return c.a.note;
}
function actionNode(id,item){
  const e=$(id);let title=item?.a.name||'练习结束';
  if(item?.sing)title+='＋'+item.sing;
  if(item?.shout&&!item.hits?.length&&item.action!=='hey')title=item.shout;
  const img=item?.a.icon||'rest';
  if(e.dataset.title!==title+'-'+img){
    e.innerHTML=`<strong class="${title.length>4?'long':''}">${esc(title)}</strong>${illustration(img)}`;
    e.dataset.title=title+'-'+img;
  }
}
function drawWave(canvas,song,t,fx){
  const {clientWidth:w,clientHeight:h}=canvas;
  if(w<2||h<2)return;
  const den=window.devicePixelRatio||1;
  if(canvas.width!==Math.round(w*den)||canvas.height!==Math.round(h*den)){
    canvas.width=Math.round(w*den);canvas.height=Math.round(h*den);
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(den,0,0,den,0,0);ctx.clearRect(0,0,w,h);
  const n=Math.round(w/5.2),gap=w/n,arr=song.wave||[],from=Math.max(-2,Math.min(t-1.2,song.duration-13));
  for(let i=0;i<n;i++){
    const x=gap*(i+.5),q=from+i/n*13,p=q/song.duration*(arr.length-1),j=Math.floor(p);
    const amp=((arr[j]??0)*(1-p+j)+(arr[j+1]??0)*(p-j))/255;
    const sig=.72+.28*Math.sin(i*213.14+t*5.8);
    const v=clamp((.045+amp*sig*(.96+.19*Math.sin(i*.38))) * (1+.062*Math.sin(fx*4+i*.25)),.032,.998);
    const l=Math.max(2,v*h*.92);
    ctx.fillStyle=q<=t?'#83fff2':`rgba(${Math.round(88-i/n*12)},${Math.round(228-i/n*65)},255,${.49+v*.5})`;
    ctx.beginPath();ctx.roundRect(x-gap*.27,(h-l)/2,gap*.55,l,3);ctx.fill();
  }
}

export class Lesson{
  constructor(player,stage){
    this.player=player;this.stage=stage;this.lyricIndex=-2;this.cueIndex=-1;this.lastWave=-999;
    this.dots=[...$('pulses').children];
    this.ro=new ResizeObserver(()=>{this.fit();this.lastWave=-999});this.ro.observe($('lyrics'));
  }
  fit(){
    const el=$('lyricText');if(!el.textContent)return;
    el.style.fontSize='';
    const w=$('lyrics').clientWidth,fs=parseFloat(getComputedStyle(el).fontSize);
    if(w&&el.scrollWidth>w)el.style.fontSize=Math.max(13,fs*w/el.scrollWidth*.982)+'px';
    el.style.overflow='hidden';el.style.textOverflow='ellipsis';
    for(const id of ['reading','translation']){
      const e=$(id);e.style.fontSize='';
      if(e.scrollWidth>w&&w)e.style.fontSize=Math.max(11,parseFloat(getComputedStyle(e).fontSize)*w/e.scrollWidth*.984)+'px';
    }
  }
  draw(f,now,force=false){
    const {song,options:o,practice,audio}=this.player;
    const {cue,next,beat,step,lyric:l,time,lyricIndex,lyricEnd,nextLyric,section,i,still}=f;
    const t=this.player.time;
    if(this.player.messageUntil&&now>this.player.messageUntil){
      this.player.messageUntil=0;this.player.tapPrompt();
    }
    const changed=force||this.cueIndex!==i;
    if(changed){
      this.cueIndex=i;label('section-name',section.name);
      actionNode('currentAction',cue);actionNode('nextAction',next);
      label('tip',cueNote(cue,o));label('nextTip',next?cueNote(next,o):'放松一下，再来一遍');
      this.rhythmic=['clap','lift'].includes(cue.action);
      const len=this.rhythmic?8:clamp(cue.times.length,1,16);
      $('meter').classList.toggle('rhythmic',this.rhythmic);
      $('meter').innerHTML=Array.from({length:len},(_,k)=>this.rhythmic?`<b class="${emphasis(cue,cue.a,cue.base+k)?'note':''}">${k+1}</b>`:'<b></b>').join('');this.barCount=-2;
      $('current').classList.toggle('shout',cue.hits.length>0||!!cue.sing);
      label('nowLabel',cue.sing?'一起唱':cue.launch&&!o.quiet?'起跳接动作':'当前动作');
      $('lyrics').classList.toggle('singing',!!cue.sing);
      $('current').setAttribute('aria-label','查看动作要领 '+cue.a.name);
      $('current').title=(cue.tip||cueNote(cue,o))+' · 点击查看动作要领';
      if(next)$('next').setAttribute('aria-label','跳到下个动作 '+next.a.name);
      $('next').title=next?'跳到下一个动作':'回到开头';
    }
    const dt=cue.end-time;
    const count=cue.times.length-cue.times.filter(e=>e>time+(cue.hits.length?.023:.003)).length;
    const frac=clamp((time-cue.at)/(cue.end-cue.at));
    const rest=cue.action==='rest';
    const countKey=cue.action==='ready'?Math.max(0,Math.ceil(dt/step-.0001)):count;
    if(force||countKey!==this.count||this.lastItem!==cue){
      this.count=countKey;this.lastItem=cue;
      $('count').innerHTML=rest?'':cue.action==='ready'?`倒数 <b>${Math.min(countKey,cue.times.length||countKey)}</b> 拍`:`<b>${count}</b> / ${cue.times.length} ${cue.a.unit}`;
    }
    const ui=$('meter'),n=ui.children.length;
    const lit=this.rhythmic?(beat<cue.base-.001?-1:wrap(Math.floor(beat+.001)-cue.base,8)):cue.times.length>0?(cue.times.length>16?Math.ceil(n*count/cue.times.length):count):Math.round(frac*n);
    if(lit!==this.barCount){this.barCount=lit;Array.from(ui.children).forEach((e,k)=>e.classList.toggle('hot',this.rhythmic?k===lit:k<lit))}
    label('until',next?Math.max(0,dt/o.rate).toFixed(1)+' 秒后':'');
    $('miniProgress').firstElementChild.style.transform='scaleX('+frac+')';
    const hey=cue.hits.length&&time<=cue.hits.at(-1)+.36?cue:next?.hits.length&&dt<=step*5?next:null;
    if(hey!==this.hey||changed){
      this.hey=hey;$('heyStrip').hidden=!hey;document.querySelector('.pair').classList.toggle('chant',!!hey);
      if(hey){
        const n=hey.hits.length,small=n>10;
        $('heyStrip').innerHTML=hey.hits.slice(0,small?1:n).map((at,j)=>`<span class="${j&&(at-hey.hits[j-1])>step*2.55?'gap':''}">${small?'':j+1}</span>`).join('');
        actionNode('nextAction',{a:{name:hey.shout||'Hey!',icon:'jump'},action:'hey'});
        $('nextLabel').textContent='喊点预告';
        $('next').ariaLabel='跳到下个喊点';$('next').title='跳到下个喊点';
      }else{
        actionNode('nextAction',next);
        $('nextLabel').textContent=next?.sing?'跟唱预告':next?.launch&&!o.quiet?'起跳预告':'下个动作';$('next').title=next?'跳到下一个动作':'回到开头';$('next').ariaLabel=$('next').title;
      }
    }
    let on=false;
    if(hey){
      const hits=hey.hits,n=hits.length,d=hits.filter(a=>a<=time+.023).length;
      on=d>0&&time-hits[d-1]<.216;
      if(n<=10)Array.from($('heyStrip').children).forEach((e,k)=>{
        e.classList.toggle('done',k<d);e.classList.toggle('now',on&&k===d-1)
      });
      else label('heyStrip',d+' / '+n);
      label('until',on?'现在！':d<n?Math.max(0,(hits[d]-time)/o.rate).toFixed(1)+' 秒后':'完成');
      label('heyPop',hey.shout||'Hey!');
      $('heyPop').classList.toggle('custom',/[^\x00-\x7F]/.test(hey.shout||'')||(hey.shout?.length??0)>5);

    }
    if(!hey&&cue.action==='jump'&&!cue.sing&&!cue.hits.length){
      on=cue.times.some(at=>time>=at-.015&&time-at<Math.min(.215,step*.68));
      label('heyPop','Hai!');$('heyPop').classList.remove('custom');
    }
    $('heyPop').classList.toggle('on',on);
    if(force||lyricIndex!==this.lyricIndex||this.hasText!==!!l?.text){
      this.lyricIndex=lyricIndex;this.hasText=!!l?.text;
      $('lyrics').classList.toggle('inst',!l?.text);
      label('lyricText',l?.text||'');
      label('reading',o.reading?l?.reading||'':'');label('translation',o.translation?l?.translation||'':'');
      label('nextLyric',nextLyric?.text||'');$('upcoming').style.visibility=nextLyric?'visible':'hidden';
      this.fit();
    }
    if(l?.text){
      const duration=Math.min(lyricEnd-l.at,step*17);
      const pr=clamp((time-l.at)/(duration*.92))*100;
      $('lyricText').style.setProperty('--fill',pr.toFixed(2)+'%');
    }else if(force||now-this.lastWave>48&&(!still||this.lastWave<0||this.lastWaveT!==time)){
      drawWave($('wave'),song,time,o.effects?f.clock:0);this.lastWave=now;this.lastWaveT=time;
    }
    if(f.bar!==this.bar||force){
      this.bar=f.bar;this.dots.forEach((e,k)=>e.classList.toggle('hit',k===f.bar));
    }
    if(!this.scrubbing)$('seek').value=t;
    $('timeline').style.setProperty('--progress',clamp(t/song.duration)*100+'%');
    label('elapsed',fmt(t));
    if(force||step!==this.step){this.step=step;label('tempo',String(+(o.rate*60/step).toFixed(1)))}
    if(force){
      pressed('mirror',o.mirror);pressed('zoom',o.closeup);
      setIcon('zoom',o.closeup?'shrink':'expand',19);
      const txt=o.closeup?'切换全身':'切换近景';$('zoom').title=txt+'（Z）';$('zoom').ariaLabel=txt;
    }
    this.stage.draw(f,now,force);
  }
}

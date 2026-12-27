import {$,$$,click,on,label,esc,pressed,setIcon,normalSpeed,optionNames,speeds,defaults,setTrack,toast,remember} from './common.js';
import {icon} from './icons.js';
import {fmt,indexAt} from './chart.js';
import {clamp} from './geometry.js';
import {guideUrl,catalog} from './catalog.js';

export function controls(app){
  const {player:p,options:o,lesson,stage,dialogs:d}=app;
  function playRate(rate){
    p.setRate(rate);app.save();d.hidePop();
  }
  function cycleRate(dir){
    const at=speeds.indexOf(o.rate);
    playRate(speeds[clamp(at+dir,0,speeds.length-1)]);
    toast('播放速度  '+normalSpeed(o.rate));
  }
  function rates(){
    if(!d.menu($('speed'),'speeds',`<h4>播放速度 · 保持音高</h4>
    <div class="speed-grid">${speeds.map(r=>`<button class="${r===o.rate?'active':''}" data-rate="${r}">${normalSpeed(r)}</button>`).join('')}</div>`))return;
    $$('[data-rate]',d.pop).forEach(e=>e.onclick=()=>playRate(+e.dataset.rate));
  }
  function chooseA(){
    const t=p.time;
    if(p.song.duration-t<.18)return toast('起点离结束太近了');
    p.setLoop(null);p.a=t;
    label('loopLabel','A  '+fmt(t,1));$('loop').classList.add('active');
    toast('已标记 A 点，可拖动进度条后按 B');
  }
  function chooseB(){
    const a=p.a??p.loop?.a;
    if(a==null)return toast('先按 A 标记循环起点');
    if(!p.setLoop(a,p.time))return toast('B 点需比 A 点晚至少 0.18 秒');
    p.seek(a);toast('已开启 A-B 循环');
  }
  function clearLoop(){p.setLoop(null);d.hidePop();toast('已关闭循环')}
  function loopMenu(){
    const f=p.frame,s=f.section,c=f.cue,loop=p.loop;
    if(!d.menu($('loop'),'loops',`<h4>循环播放</h4>
      <button data-loop="cue"><span>当前动作　${esc(c.a.name)}</span>${icon('loop',16)}</button>
      <button data-loop="section"><span>当前段落　${esc(s.name)}</span>${icon('loop',16)}</button>
      <button data-loop="all"><span>整首歌</span>${icon('loop',16)}</button>
      <div class="line-between"><button class="btn" data-loop="a">A　${loop||p.a!=null?fmt(p.a??loop.a,1):'设起点'}</button>
      <button class="btn" data-loop="b">B　${loop?fmt(loop.b,1):'设终点'}</button></div>
      <p class="minor">可在播放时按 A 和 B 标记，按 C 清除。</p>
      ${loop||p.a!=null?'<button class="active" data-loop="off">清除循环 '+icon('close',16)+'</button>':''}`))return;
    $$('[data-loop]',d.pop).forEach(e=>e.onclick=()=>{
      const key=e.dataset.loop;d.hidePop();
      if(key==='off')return clearLoop();
      if(key==='a')return chooseA();
      if(key==='b')return chooseB();
      const a=key==='all'?0:key==='section'?s.at:c.at;
      const b=key==='all'?p.song.duration:key==='section'?s.end:c.end;
      if(!p.setLoop(a,b,{cue:'动作循环',section:'段落循环',all:'单曲循环'}[key]))return toast('这一段太短，不适合循环');
      p.seek(a);p.play();
    });
  }
  function sections(first='sections'){
    const timeline=p.line;
    const hey=timeline.cues.filter(c=>c.hits.length);
    const sing=timeline.cues.filter(c=>c.sing);
    const leaps=timeline.cues.filter(c=>c.action==='jump'||c.launch);
    const specials=sing.length?sing:leaps;
    const tabName=sing.length?'跟唱专练':'起跳专练';
    d.show('分段练习','chapters',`<div class="dock">
    <div class="chips"><button class="chip" data-tab="sections">歌曲段落</button><button class="chip" data-tab="cues">全部动作</button>
    ${hey.length?'<button class="chip" data-tab="hey">'+esc(hey.every(c=>c.shout==='Hey!')?'Hey 专练':'喊点专练')+'</button>':''}
    ${specials.length?'<button class="chip" data-tab="special">'+tabName+'</button>':''}</div>
    <p id="chapterDesc" class="muted"></p></div><div id="chapterList"></div>`);
    function tab(key){
      $$('[data-tab]',d.content).forEach(e=>e.classList.toggle('selected',e.dataset.tab===key));
      const items=key==='sections'?timeline.sections:key==='hey'?hey:key==='special'?specials:timeline.cues;
      label('chapterDesc',key==='special'?'提前四拍开始，点右侧循环键反复练习。':key==='hey'?'从第一声前四拍开始。点右侧循环键反复练习，跟拍测试只统计喊点。':'点击播放，点右侧循环键只练这一段。');
      $('chapterList').innerHTML=items.map((it,i)=>{
        const sel=it.at<=p.time+.001&&it.end>p.time;
        const n=key==='sections'?it.name:key==='hey'?(it.shout||'Hey!')+'  ·  第 '+(i+1)+' 段':(it.sing?it.sing+' · ':it.launch?'起跳 · ':'')+it.a.name+(key==='special'?'  '+(i+1):'');
        const what=key==='sections'?fmt(it.end-it.at):key==='hey'?it.hits.length+' 次':it.times.length?it.times.length+' '+it.a.unit:'';
        return `<div class="list-item ${sel?'selected':''}">
        <button class="row-btn" data-jump="${i}">${icon(sel?'follow':'play',16)}<time>${fmt(key==='hey'?it.hits[0]:it.at,1)}</time><span>${esc(n)}</span><span class="minor end">${esc(what)}</span></button>
        <button class="bare" data-repeat="${i}" title="循环此段" aria-label="循环${esc(n)}">${icon('loop',18)}</button></div>`;
      }).join('');
      $$('[data-jump],[data-repeat]',d.content).forEach(e=>e.onclick=()=>{
        const repeat=e.hasAttribute('data-repeat'),item=items[Number(e.dataset.jump??e.dataset.repeat)];
        const pre=key==='special'||key==='hey';
        const start=key==='hey'?item.hits[0]:item.at;
        const at=pre?Math.max(0,timeline.clock.seconds(timeline.clock.position(start)-4)):start;
        const end=key==='hey'?Math.min(timeline.duration,timeline.clock.seconds(timeline.clock.position(item.hits.at(-1))+4)):item.end;
        if(repeat&&!p.setLoop(at,end,key==='hey'?'喊点循环':key==='special'?tabName:'段落循环',pre?item.i:null))return toast('这一段太短，不适合循环');
        if(!repeat)p.setLoop(null);
        d.close();p.seek(at);p.play();
      });
      d.content.scrollTop=0;
      const sel=$('chapterList').querySelector('.selected');
      if(sel&&sel.offsetTop>d.content.clientHeight-60)d.content.scrollTop=sel.offsetTop-d.content.clientHeight/2;
    }
    $$('[data-tab]',d.content).forEach(e=>e.onclick=()=>tab(e.dataset.tab));
    tab(first);
  }
  function setOption(key,val){
    o[key]=val;
    if(key==='voice'||key==='metronome'){p.ticks.reset();if(val)p.ticks.wake()}
    if(key==='alt')p.rebuild();
    p.controls();app.save();
  }
  const describe={
    quiet:'里跳改为原地举棒，保留喊点和出手节奏。',
    alt:'切换本曲提供的第二种动作，如快挥换风火轮、上举换雨刷。',
    voice:'弱拍 Hai、Hey 或自定义喊点各响一声短音。',
    effects:'舞台星光、荧光棒拖影和节拍光晕。'
  };
  function settings(){
    const row=k=>`<label class="option"><div>${optionNames[k]}${describe[k]?'<p class="minor">'+describe[k]+'</p>':''}</div>
    <input class="switch" data-opt="${k}" type="checkbox" ${o[k]?'checked':''}></label>`;
    d.show('偏好设置','options',`
    <h4>角色与动作</h4>
    <div class="option"><span>荧光棒颜色</span><div class="btn-row">
      ${Object.entries({'水蓝':'#55eaff','浅粉':'#ff8ebb','紫罗兰':'#ad90ff','橙黄':'#ffc852','荧光绿':'#6eff88','白色':'#ffffff'}).map(([n,col])=>
        `<button class="swatch ${o.color===col?'active':''}" data-pen="${col}" style="--swatch:${col}" aria-label="${n}" title="${n}"></button>`).join('')}
    </div></div>
    ${['quiet','alt','effects'].map(row).join('')}
    <h4>歌词和声音</h4>
    ${['reading','translation','metronome','voice'].map(row).join('')}
    <h4>画面同步</h4>
    <div class="delayBox"><div class="line-between"><span>相对音乐</span><output id="delayValue"></output></div>
    <input id="delay" class="slider" type="range" min="-600" max="600" value="${o.delay}" step="5" aria-label="画面偏移">
    <p class="minor">用蓝牙耳机时，若画面比声音快，向左调让画面延后。</p></div>
    <div class="line-between"><button class="btn small" id="resetPrefs">恢复默认设置</button><button class="btn primary" id="prefDone">完成</button></div>`);
    const delay=()=>{
      const v=+$('delay').value;label('delayValue',v?(v<0?'延后 ':'提前 ')+Math.abs(v)+' ms':'同步  0 ms');
      setTrack($('delay'));
    };
    delay();on('delay','input',()=>{delay();setOption('delay',+$('delay').value)});
    $$('[data-opt]',d.content).forEach(e=>e.onchange=()=>setOption(e.dataset.opt,e.checked));
    $$('[data-pen]',d.content).forEach(e=>e.onclick=()=>{
      setOption('color',e.dataset.pen);
      $$('[data-pen]',d.content).forEach(b=>b.classList.toggle('active',b===e));
    });
    click('resetPrefs',()=>{
      Object.assign(o,defaults);p.setVolume(o.volume,false);p.setRate(o.rate);
      p.rebuild();p.controls();stage.recenter();app.save();settings();
    });
    click('prefDone',()=>d.close());
  }
  function help(){
    const keys=[['播放 / 暂停','空格'],['全屏','Enter'],['前后 5 秒','← / →'],['切换动作','Shift + ← / →'],['降低 / 提高速度','[ / ]'],['音量','↓ / ↑'],['循环起点 / 终点','A / B'],['清除循环','C'],['分段练习','L'],['切换近景','Z'],['镜像','M'],['视角回正','R'],['节拍器','T'],['静音','V'],['开始 / 记录跟拍','F'],['结束跟拍','Esc']];
    d.show('练习说明与快捷键','help',`
      <h4>怎样跟练</h4>
      <p class="muted">数字圈亮起时就是当前拍。左卡显示正在练的动作，右卡会提前提示切换。点击左卡可以单练动作。图鉴里点拍位可定格，按逗号或句号前后移动半拍，按 T 开关节拍器。3D 模式下拖动角色可以旋转视角，双击回正。</p>
      <h4>跟拍测试</h4>
      <p class="muted">按 F 进入测试，做动作时再按 F 或点角色下方的提示条。拍手按亮起的数字，里打和里跳按第 2、4 拍，前挥按第 1、3 拍，快挥每拍一次，上举在到顶时按。在 Hey 段只按喊点。测试只统计按键和点击，不调用摄像头或麦克风。</p>
      <h4>快捷键</h4><dl>${keys.map(([n,k])=>`<div class="shortcut">${n}<kbd>${k}</kbd></div>`).join('')}</dl>
      <div class="callout">${icon('info',17)}<span>${p.liveURL?'《'+esc(p.song.title)+'》':''}${p.song.page?'对应':'可以参考'} <a href="${guideUrl(p.song.page)}" target="_blank" rel="noreferrer">MyGO!!!!! 全曲目应援指南${p.song.page?' P'+catalog[p.song.page-1].page:''}</a>。${p.song.origin==='auto'?'当前为自动生成的节拍草稿，请对照指南调整动作。':p.song.origin==='guide'?'动作取自指南。请在「编辑 Call 本 → 对齐开头」检查版本差异。':''}请遵守现场规则，有空间限制时可在设置里开启原地跟练。<br>角色声明　示范简模为非官方参考建模，未指定为任何原作角色，仅供非商业学习与交流。原作相关权利归各自权利人。</span></div>`);
  }
  const native=!!window.chrome?.webview&&location.hostname==='callleader.local';
  async function toggleFull(){
    try{
      if(native)window.chrome.webview.postMessage('toggle-fullscreen');
      else if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{toast('当前窗口不支持全屏')}
  }
  let isFull=false;
  function setFull(v){
    isFull=v;$('full').title=(v?'退出全屏':'全屏')+'（Enter）';setIcon('full',v?'exitFull':'full',20);$('full').ariaLabel=v?'退出全屏':'全屏';
  }
  document.addEventListener('fullscreenchange',()=>setFull(!!document.fullscreenElement));
  if(native)window.chrome.webview.addEventListener('message',e=>{
    if(e.data==='fullscreen'||e.data==='windowed')setFull(e.data==='fullscreen');
  });
  click('full',toggleFull);click('settings',settings);click('help',help);
  click('speed',rates);click('loop',loopMenu);click('section',()=>sections());click('chapters',()=>sections());
  click('next',()=>{
    const f=p.frame;
    const next=lesson.hey?.hits.find(x=>x>f.time+.045)??f.next?.at;
    p.seek(next==null?0:next-o.delay*.001*p.audio.playbackRate,true);
  });
  click('current',()=>{
    const f=p.frame;app.openGuide(f.cue.action==='ready'?f.next?.action:f.cue.action==='rest'?f.prev?.action:f.cue.action);
  });
  click('stage-message',()=>{if(p.practice)p.testTap()});
  const seek=$('seek'),tip=$('hover-time');
  const showHover=e=>{
    const rect=seek.getBoundingClientRect(),r=clamp((e.clientX-rect.left)/rect.width);
    const t=r*p.song.duration,cue=p.line.cues[Math.max(0,indexAt(p.line.cues,t))];
    tip.textContent=fmt(t,1)+'  ·  '+cue.a.name;tip.hidden=false;
    tip.style.left=clamp(rect.width*r,tip.offsetWidth*.5,rect.width-tip.offsetWidth*.5)+'px';
  };
  seek.addEventListener('pointermove',showHover);
  seek.addEventListener('pointerleave',()=>{tip.hidden=true});
  seek.addEventListener('pointerup',()=>{tip.hidden=true});
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||d.el.open||$('question').open)return;
    const key=e.key.toLowerCase();
    if(key==='escape'&&!d.pop.hidden){d.hidePop();e.preventDefault();return}
    if(e.target.matches('select,textarea,input:not([type="range"])'))return;
    if(e.target.matches('button:focus-visible')&&(key===' '||key==='enter'))return;
    if(e.target.matches('#vol:focus-visible')&&key.startsWith('arrow'))return;
    if(e.repeat&&!key.startsWith('arrow'))return;
    if(app.guide.active){
      if([' ','arrowright','arrowleft','escape','t',',','.'].includes(key)){
        e.preventDefault();app.guide.key(key);return;
      }
      if(!['z','r','m','enter','?'].includes(key))return;
    }
    if(!d.pop.hidden&&key!=='tab')d.hidePop();
    if(!p.liveURL&&!app.guide.active){
      if(key===' '){e.preventDefault();$('startImport').click();return}
      if(!['z','r','m','enter','?','escape','v'].includes(key))return;
    }
    const cmd={
      ' ':()=>p.toggle(),'enter':toggleFull,'?':help,
      arrowleft:()=>e.shiftKey?p.moveCue(-1):p.seek(p.time-5,true),
      arrowright:()=>e.shiftKey?p.moveCue(1):p.seek(p.time+5,true),
      arrowup:()=>{p.setVolume(o.volume+.05);app.save()},
      arrowdown:()=>{p.setVolume(o.volume-.05);app.save()},
      '[':()=>cycleRate(-1),']':()=>cycleRate(1),
      m:()=>$('mirror').click(),z:()=>$('zoom').click(),r:()=>stage.recenter(),
      l:()=>sections(),a:chooseA,b:chooseB,c:clearLoop,
      v:()=>$('mute').click(),t:()=>$('clicker').click(),f:()=>p.testTap(),
      escape:()=>{if(p.practice)p.practiceOn(false);else if(isFull)toggleFull()}
    }[key];
    if(cmd){e.preventDefault();cmd()}
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('input,textarea,select')&&document.activeElement?.matches('input[type="range"]'))document.activeElement.blur();
  });
  app.sections=sections;
}

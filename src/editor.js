import {$,$$,click,on,esc,toast,label,setIcon,setTrack,secs,confirmAction,download} from './common.js';
import {bindAlignment} from './align.js';
import {actions} from './motion.js';
import {icon} from './icons.js';
import {fmt,parseTime,defaultHits,validate,unpackChart,indexAt,chartData,parseLrc,readChartText} from './chart.js';
import {basicChart} from './detect.js';
import {freshSong,builtIn} from './repertoire.js';
import {cutCue,bindWave} from './cut.js';
import {rhythmEditor,writeRhythm} from './rhythmUI.js';
import {clapName,lifts} from './rhythm.js';
import {beatClock} from './timing.js';
import {clamp} from './geometry.js';

const field=(id,labelName,body,size=0)=>`<label class="edField ${size?'span2':''}" for="${id}"><span>${labelName}</span>${body}</label>`;
function input(id,name,value,max=42,ph='',extra=''){
  return field(id,name,`<input id="${id}" type="text" value="${esc(value)}" maxlength="${max}" placeholder="${esc(ph)}" ${extra}>`);
}
const abc=(a,b)=>a.at-b.at;
const ms=t=>fmt(t+.0005,3);
function timesToString(hits){return (hits||[]).map(ms).join('，')}
const copy=value=>structuredClone(value);
export class Editor{
  constructor(app){
    this.app=app;this.dialogs=app.dialogs;this.p=app.player;this.saving=false;
    click('edit',()=>this.open());
  }
  get items(){return this.draft[this.tab]}
  get cur(){return this.items[this.index]}
  get end(){return this.items[this.index+1]?.at??this.draft.duration}
  async open(){
    await this.app.library.ready;
    if(this.app.library.busy)return;
    this.app.guide.close(false);
    const p=this.p;
    this.resume=!p.paused;p.pause();this.originalTime=p.time;
    if(p.practice)p.practiceOn(false);
    this.oldLoop=p.loop;this.oldA=p.a;p.setLoop(null);this.oldRate=p.options.rate;this.auditioning=false;
    this.original=p.song;this.draft=copy(p.song);this.stack=[];this.dirty=false;this.saving=false;this.committed=false;
    this.tab='cues';this.index=Math.max(0,indexAt(this.items,p.time));this.taps=[];
    this.dialogs.show('编辑 Call 本','editor',`
      <div id="ed-top">
       <div class="ed-meta">
        ${input('edTitle','歌名',this.draft.title,120)}${input('edArtist','艺人',this.draft.artist,120)}
        ${field('edBpm','BPM','<input type="number" min="35" max="320" step=".01" id="edBpm">')}
        <button class="btn" id="edTap" title="跟着音乐连敲至少四次">敲击测速</button>
        ${field('edOffset','首拍（秒）','<input type="number" min="-3600" step=".001" id="edOffset" title="整套动作需要移动时，请用下方对齐开头。负数代表首拍在音频开始之前。">')}
        <button class="btn" id="edFirst" title="将首拍设为当前时刻">设为首拍</button>
       </div>
       <div class="ed-line">
        <span class="ed-preview-badge" hidden id="edPreviewState">草稿预览</span>
        <button class="bare" id="edBack" title="上一拍">${icon('prevCue',17)}</button>
        <button class="play-button" id="edPlay" aria-label="播放或暂停"></button>
        <button class="bare" id="edNext" title="下一拍">${icon('nextCue',17)}</button>
        <time id="edTime"></time><input type="range" class="slider" id="edSeek" min="0" max="${p.song.duration}" step=".001" aria-label="定位音乐">
        <time>${fmt(p.song.duration,1)}</time>
        <select id="edSpeed" aria-label="编辑时的播放速度">${[.5,.6,.7,.75,.8,.85,.9,.95,1,1.1,1.25,1.5].map(n=>`<option value="${n}" ${n===p.options.rate?'selected':''}>${n}×</option>`).join('')}</select>
        <button class="btn primary small" id="edReturn" title="返回编辑 Call 本（Esc）" hidden>返回编辑</button>
       </div>
       <div class="ed-cutter">
        <div class="ed-rail"><canvas id="edWave" aria-label="歌曲波形与分段，点击或拖动定位"></canvas><i id="edHead"></i></div>
        <label class="ed-snap" title="切段和添加动作时就近对齐节拍"><input id="edSnap" type="checkbox">吸附节拍</label>
        <button id="edAlign" class="btn small" aria-controls="alignment" aria-expanded="false">对齐开头</button>
        <button id="edSplit" class="btn small" title="在播放头切分，保留原有动作（S）"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l13 13M8 16 21 3"/></svg>在这里切段</button>
       </div>
      </div>
      <div id="alignment" hidden></div>
      <div class="ed-area">
        <div class="ed-left">
          <div class="ed-toolbar">
            <div class="chips"><button class="chip" data-edtab="cues">动作</button><button class="chip" data-edtab="lyrics">歌词</button></div>
            <button id="edAdd" class="btn small">${icon('plus',15)}在此添加</button>
          </div>
          <div id="edList"></div>
        </div>
        <div id="edRight">
          <div class="line-between"><h3 id="edHeading"></h3>
            <div class="btn-row">
              <button id="edTry" title="从本条记录前两拍预览角色和歌词（P）" class="btn small">预览跟练</button>
              <button id="edListen" class="btn small">${icon('play',14)}从这里听</button>
              <button id="edRemove" class="bare" title="删除这条记录" aria-label="删除这条记录">${icon('delete',17)}</button>
            </div>
          </div>
          <div id="edFields"></div>
          <div id="edError" role="alert" hidden></div>
        </div>
      </div>
      <div class="ed-bottom">
        <input type="file" id="edInput" accept=".json,.lrc,.txt" hidden>
        <div class="btn-row">
         <button id="edImport" class="btn small" title="导入 Call 本 JSON 或 LRC 歌词">${icon('upload',15)}导入 JSON / LRC</button>
         <button id="edExport" class="btn small">${icon('download',15)}导出 JSON</button>
         <button id="edBlank" class="btn small" title="保留音频与歌词，从头编排">从零编排</button>
         <button id="edReset" class="btn small">${builtIn(p.song.id)?'恢复原版':'重排基础练习'}</button>
        </div>
        <div class="btn-row">
         <button id="edUndo" class="bare" title="撤销修改" aria-label="撤销修改">${icon('undo',18)}</button>
         <button id="edCancel" class="btn">取消</button><button id="edSave" class="btn primary">${icon('save',17)}保存</button>
        </div>
      </div>`,{onDismiss:()=>this.finish(),onClosing:()=>this.canClose()});
    this.bind();bindWave(this);bindAlignment(this);this.showMeta();this.render();this.preview();
    this.timer=setInterval(()=>this.updateTransport(),55);this.updateTransport();
  }
  canClose(){
    if(this.saving)return false;
    if($('alignment')&&!$('alignment').hidden){this.closeAlignment();return false}
    if(this.auditioning){this.audition(false);return false}
    if(!this.dirty)return true;
    return confirmAction('放弃未保存的修改？','之前保存的 Call 本会保留。','放弃修改',true);
  }
  finish(){
    clearInterval(this.timer);this.stopWave?.();this.unhook?.();window.chrome?.webview?.postMessage('clean');
    const p=this.p;p.pause();p.setRate(this.oldRate);
    if(!this.committed){
      p.song=this.original;
      p.rebuild();p.seek(this.originalTime,true);
      if(this.oldLoop)p.setLoop(this.oldLoop.a,this.oldLoop.b,this.oldLoop.name,this.oldLoop.cueIndex);
      else if(this.oldA!=null){p.a=this.oldA;label('loopLabel','A  '+fmt(p.a,1));$('loop').classList.add('active')}
    }
    this.app.refresh();
    if(this.resume)p.play();
  }
  mark(pending=true){
    this.pending=pending;this.dirty=true;window.chrome?.webview?.postMessage('dirty');label('modal-title','编辑 Call 本 · 未保存');$('edUndo').disabled=false;
  }
  snapshot(){
    this.stack.push({chart:copy({...chartData(this.draft),page:this.draft.page,origin:this.draft.origin}),tab:this.tab,index:this.index});
    if(this.stack.length>45)this.stack.shift();this.mark(false);
  }
  problem(msg){
    label('edError',msg);$('edError').hidden=!msg;
    if(msg)$('edError').scrollIntoView({block:'nearest'});
    return false;
  }
  showMeta(){
    const s=this.draft;
    $('edBpm').value=s.bpm;$('edOffset').value=s.offset;$('edTitle').value=s.title;$('edArtist').value=s.artist;
  }
  syncMeta(){
    const bpm=Number($('edBpm').value),offset=Number($('edOffset').value);
    if(!Number.isFinite(bpm)||bpm<35||bpm>320)return this.problem('BPM 需要在 35 到 320 之间');
    if(!$('edOffset').value||!Number.isFinite(offset)||offset< -3600||offset>=this.draft.duration)return this.problem('请检查首拍时间');
    if(!$('edTitle').value.trim())return this.problem('请输入歌名');
    const data={bpm,offset,title:$('edTitle').value.trim(),artist:$('edArtist').value.trim()};
    if(Object.keys(data).some(k=>this.draft[k]!==data[k])){this.snapshot();Object.assign(this.draft,data)}
    return true;
  }
  commit(){
    if(!this.syncMeta())return false;
    this.problem('');
    if(!this.cur||!$('edAt'))return true;
    const fieldTime=$('edAt').value;
    const at=ms(this.cur.at)===fieldTime?this.cur.at:parseTime(fieldTime),end=this.end;
    if(!Number.isFinite(at)||at<0||at>=this.draft.duration)return this.problem('输入歌曲内的时间，例如 01:10.500 或 70.5');
    const minGap=this.tab==='cues'?.03:.001;
    if(this.index>0&&at-this.items[this.index-1].at<minGap-.00001||end-at<minGap-.00001)
      return this.problem('时间应在相邻两条记录之间');
    let entry;
    if(this.tab==='lyrics'){
      entry={at,text:$('edText').value.trim(),reading:$('edReading').value.trim(),translation:$('edTranslation').value.trim()};
    }else{
      const action=$('edAction').value;
      entry={at,action,section:$('edSection').value.trim()};
      if($('edAlt').value&&$('edAlt').value!==action)entry.alt=$('edAlt').value;
      writeRhythm(entry,this.cur);
      if($('edSing').value)entry.sing=$('edSing').value;
      if($('edLaunch').checked)entry.launch=true;
      if($('edHold').checked&&[entry.action,entry.alt].includes('lift'))entry.hold=true;
      if($('edFist').checked)entry.fist=true;
      const tip=$('edTip').value.trim(),shout=$('edShout').value.trim();
      if(tip)entry.tip=tip;
      if(shout)entry.shout=shout;
      const hits=$('edHits').value.split(/[\s,，;；、]+/).filter(Boolean).map(parseTime);
      for(let j=0;j<hits.length;j++){
        if(this.cur.hits?.[j]!=null&&ms(hits[j])===ms(this.cur.hits[j]))hits[j]=this.cur.hits[j];
      }
      if(this.index&&this.items[this.index-1].hits?.at(-1)>=at)return this.problem('起点会截断上一个动作的喊点，请先调整上一个动作。');
      if(action==='hey'&&!hits.length)return this.problem('请为快挥＋里跳设置喊点，可点「3＋2＋2」');
      if(hits.length>128||hits.some((x,i)=>!Number.isFinite(x)||x<at-.00001||x>=end||i&&x-hits[i-1]<.075))
        return this.problem('喊点需按时间排列，并在本动作起止时间内。');
      if(hits.length)entry.hits=hits;
    }
    if(JSON.stringify(entry)!==JSON.stringify(this.cur)){
      const same=Object.keys({...this.cur,...entry}).every(k=>{
        if(k==='hits')return timesToString(entry[k])===timesToString(this.cur[k]);
        return k==='at'?Math.abs(entry.at-this.cur.at)<.000001:(entry[k]??'')===(this.cur[k]??'');
      });
      if(!same){
        this.snapshot();this.items[this.index]=entry;
      }
    }
    return true;
  }
  preview(){
    // Audition on the draft while keeping the original song and position for Cancel.
    this.p.song=this.draft;this.p.rebuild();this.paintWave();
    this.lastActive=-1;this.updateTransport();
  }
  audition(active){
    if(active){
      if(!this.commit())return;
      try{validate(this.draft)}catch(e){this.problem(e.message);return}
      this.p.pause();this.preview();
      this.p.seek(this.cur?Math.max(0,this.cur.at-2*this.p.line.clock.stepAt(this.cur.at)):this.p.time);
    }else this.p.pause();
    this.auditioning=active;
    this.dialogs.el.classList.toggle('audition',active);
    $('app').classList.toggle('previewing',active);
    $('edReturn').hidden=$('edPreviewState').hidden=!active;
    if(active){
      this.app.refresh();$('edReturn').focus({preventScroll:true});this.p.play();
    }else{
      this.render(false);this.updateTransport();this.lastActive=-1;
      $('edTry').focus({preventScroll:true});
    }
  }
  updateTransport(){
    if(this.dialogs.type!=='editor')return;
    const p=this.p,t=p.time;this.moveHead(t);
    setIcon('edPlay',p.paused?'play':'pause',21);
    label('edTime',fmt(t,2));
    if(!this.scrub){$('edSeek').value=t;setTrack($('edSeek'))}
    const n=indexAt(this.items,t);
    if(n!==this.lastActive){
      $('edList').querySelector('.playing')?.classList.remove('playing');
      $('edList').querySelector('[data-row="'+n+'"]')?.classList.add('playing');
      this.lastActive=n;
    }
  }
  render(scroll=true){
    this.pending=false;
    const a=this.tab==='cues',s=this.draft,list=$('edList'),item=this.cur;
    $$('[data-edtab]').forEach(e=>e.classList.toggle('selected',e.dataset.edtab===this.tab));
    $('edSplit').disabled=!a;$('edSnap').disabled=!a;
    label('edAdd',a?'＋ 添加动作':'＋ 在此添加歌词');
    $('edUndo').disabled=!this.stack.length;
    $('edListen').disabled=!item;$('edRemove').disabled=!item||a&&this.index===0;
    this.problem('');
    list.innerHTML=this.items.length?this.items.map((v,i)=>`<button class="ed-row ${i===this.index?'selected':''}" data-row="${i}">
      <time>${fmt(v.at+.000001,2)}</time><span>${esc(a?actions[v.action].name:v.text||'演奏')}</span>
      ${a?`<small>${esc([v.section,v.action==='clap'?clapName(v):v.action==='lift'?lifts[v.lift||4]:''].filter(Boolean).join(' · '))}${v.hits?.length?(v.section?' · ':'')+v.hits.length+' 次喊点':''}</small>`:''}</button>`).join(''):'<p class="muted empty">还没有歌词。可以在播放时逐句添加，或从下方导入 LRC 文件。</p>';
    this.lastActive=-1;
    if(scroll)list.querySelector('.selected')?.scrollIntoView({block:'nearest'});
    const box=$('edFields');
    label('edHeading',item?(a?'动作 ':'歌词 ')+(this.index+1)+' / '+this.items.length:'歌词');
    if(!item){box.innerHTML='<p class="callout">LRC 每行写作 [00:12.34]原文 | 中文释义 | 罗马音，后两项可以省略。</p>';return}
    const frozen=a&&this.index===0;
    const timeFields=`<div class="ed-times">
      ${input('edAt','起点 · 分:秒',ms(item.at),16,'',frozen?'disabled':'')}
      <button class="btn small" id="edNow" ${frozen?'disabled':''}>用当前时间</button>
      <div class="ed-end"><span>至</span><time>${ms(this.end)}</time></div>
    </div>`;
    if(a){
      box.innerHTML=timeFields+`<div class="ed-split">
        ${field('edAction','示范动作',`<select id="edAction">${Object.entries(actions).map(([k,v])=>`<option value="${k}" ${item.action===k?'selected':''}>${v.name}</option>`).join('')}</select>`)}
        ${input('edSection','段落名（可空）',item.section||'',24,'如 副歌 1')}
        </div>
        <div id="edRhythm" hidden></div>
        ${input('edTip','动作提示',item.tip||'',64,actions[item.action].note)}
        <div class="btn-row">
          <label class="ed-jump"><input type="checkbox" id="edHold" ${item.hold?'checked':''}>上举时悬停</label>
          <label class="ed-jump"><input type="checkbox" id="edFist" ${item.fist?'checked':''}>握拳（3D）</label>
        </div>
        <div class="ed-mode">
          ${field('edAlt','备选动作',`<select id="edAlt"><option value="">无</option>${Object.entries(actions).filter(([k])=>k!=='hey').map(([k,a])=>`<option value="${k}" ${item.alt===k?'selected':''}>${a.name}</option>`).join('')}</select>`)}
          ${field('edSing','唱法',`<select id="edSing"><option value="">无</option><option ${item.sing==='跟唱'?'selected':''}>跟唱</option><option ${item.sing==='合唱'?'selected':''}>合唱</option></select>`)}
          <label class="ed-jump"><input id="edLaunch" type="checkbox" ${item.launch?'checked':''}>起跳</label>
        </div>
        <div class="ed-split chant-fields">${input('edShout','喊词',item.shout||'',14,'Hey!')}
        <div class="btn-row">
        <button id="edPattern" class="btn small" title="填入 3＋2＋2 喊点">3＋2＋2</button>
        <button id="edRecord" class="btn small" title="将当前时间加入喊点">${icon('plus',15)}记喊点</button>
        </div></div>
        ${field('edHits','喊点时间 · 从曲首计算，用逗号分隔',`<textarea id="edHits" rows="2" placeholder="例：01:12.000，01:12.660">${esc(timesToString(item.hits))}</textarea>`)}
        <p class="minor">拖动波形定位，S 切段，N 添加动作，H 记喊点，P 预览。命名的段落可在「分段练习」中循环。</p>`;
      rhythmEditor(item,()=>this.mark());
      click('edPattern',()=>this.pattern());
      click('edRecord',()=>this.record());
      on('edAction','change',()=>{
        const k=$('edAction').value;$('edTip').placeholder=actions[k].note;
        const row=$('edList').querySelector('.selected span');
        if(row)row.textContent=actions[k].name;
        if(k!==item.action&&item.tip&&$('edTip').value===item.tip)$('edTip').value='';
        if(k==='hey'&&!$('edHits').value.trim())this.pattern();
      });
    }else{
      box.innerHTML=timeFields+
       input('edText','歌词原文',item.text,256,'留空时显示演奏波形')+
       input('edReading','读音（可空）',item.reading||'',256,'罗马音或假名')+
       input('edTranslation','释义（可空）',item.translation||'',256,'中文翻译');
    }
    click('edNow',()=>{$('edAt').value=ms(this.p.time);this.mark()});
    $('edRight').scrollTop=0;
  }
  pattern(){
    const t=parseTime($('edAt').value),bpm=+$('edBpm').value;
    if(!Number.isFinite(t)||!bpm)return this.problem('先确认起点和 BPM');
    const hits=defaultHits(t,bpm,this.end);
    if(!hits.length)return this.problem('当前动作不足一拍，请延长这一段');
    $('edHits').value=timesToString(hits);$('edShout').value||='Hey!';
    this.mark();this.problem(hits.length<7?'段落较短，仅填入前 '+hits.length+' 个喊点。':'');
  }
  record(){
    if(!$('edHits'))return;
    const t=secs(this.p.time),start=parseTime($('edAt').value);
    if(t<start||t>=this.end)return this.problem('请将播放头移到本段范围内，再点记喊点');
    const hits=$('edHits').value.split(/[\s,，;；、]+/).filter(Boolean).map(parseTime);
    if(hits.some(x=>!Number.isFinite(x)||Math.abs(t-x)<.075))return this.problem('喊点太近或已有时间格式无效');
    hits.push(t);hits.sort((a,b)=>a-b);$('edHits').value=timesToString(hits);$('edShout').value||='Hey!';
    this.mark();this.problem('');
  }

  add(split=false){
    let at=secs(this.p.time);
    if(!this.commit())return;
    const a=this.tab==='cues',items=this.items,gap=a?.031:.003;
    if(a&&$('edSnap').checked){
      const clock=beatClock(this.draft);
      at=+clock.seconds(Math.max(0,Math.round(clock.position(at)))).toFixed(4);
    }
    if(this.draft.duration-at<gap)return this.problem('离曲尾太近，请稍微向前移。');
    const existing=items.findIndex(c=>Math.abs(c.at-at)<gap);
    if(existing>=0){
      if(!a)return this.problem('这个时间已有歌词，请移动播放头。');
      this.index=existing;this.render();this.preview();
      if(split){$('edSection').focus();$('edSection').select()}
      else $('edAction').focus();
      toast('已定位到现有起点，可直接修改');return;
    }
    this.snapshot();
    if(a){
      let n=1;
      if(split){
        const taken=new Set(items.map(c=>c.section));
        while(taken.has('段落 '+n))n++;
      }
      const item=cutCue(items,at,split?'段落 '+n:'');
      this.index=items.indexOf(item);
      if(this.p.paused)this.p.seek(at);
    }else{
      const item={at,text:'',reading:'',translation:''};
      items.push(item);items.sort(abc);this.index=items.indexOf(item);
    }
    this.render();this.preview();
    if(!a)$('edText').focus();
    else if(split&&this.p.paused){$('edSection').focus();$('edSection').select()}
    else if(!split&&this.p.paused)$('edAction').focus();
  }
  async blank(){
    if(!this.commit())return;
    if(!await confirmAction('从零编排这首歌？','草稿将只保留一段「准备」，音乐、歌词和节拍不变。保存前可以撤销。','开始编排'))return;
    this.snapshot();this.p.pause();this.p.seek(0);
    this.draft.cues=[{at:0,action:'ready',section:'前奏'}];
    this.tab='cues';this.index=0;this.render();this.preview();
  }
  drop(){
    if(this.tab==='cues'&&this.index===0||!this.cur)return;
    this.snapshot();this.items.splice(this.index,1);this.index=Math.max(0,Math.min(this.index,this.items.length-1));
    this.render();this.preview();
  }
  undo(){
    if(this.pending){
      this.pending=false;this.showMeta();this.render(false);this.preview();return;
    }
    const old=this.stack.pop();if(!old)return;
    Object.assign(this.draft,old.chart);this.tab=old.tab;this.index=old.index;
    this.dirty=true;this.showMeta();this.render();this.preview();
  }
  tap(){
    const t=performance.now();
    if(this.taps.length&&t-this.taps.at(-1)>1900)this.taps=[];
    if(this.taps.length&&t-this.taps.at(-1)<125)return;
    this.taps.push(t);if(this.taps.length>12)this.taps.shift();
    const n=this.taps.length;
    if(n<4){toast('跟着拍子再敲 '+(4-n)+' 次',1000);return}
    const bpm=Math.round((n-1)*60000/(t-this.taps[0])/(this.p.paused?1:this.p.options.rate));
    if(bpm<35||bpm>320){this.taps=[];return toast('超出测速范围，请重新敲击')}
    $('edBpm').value=bpm;this.mark();toast(bpm+' BPM · 已敲击 '+n+' 次',1000);
  }
  async importFile(file){
    if(!file)return;
    try{
      if(file.size>12*1024*1024)throw new Error('文件过大，请导入 LRC 或 Call 本 JSON');
      if(!this.commit())return;
      const active=this.draft;
      const text=await readChartText(file);
      if(this.draft!==active||this.dialogs.type!=='editor')return;
      const lyricOnly=!/\.json$/i.test(file.name);
      const next=lyricOnly?{...this.draft,lyrics:parseLrc(text,this.draft.duration)}:unpackChart(this.draft,JSON.parse(text));
      validate(next);
      const msg=lyricOnly?'导入 '+next.lyrics.length+' 行歌词并替换当前草稿中的歌词。':'使用新 Call 本的节拍、动作和歌词。音乐文件不变。';
      if(!await confirmAction('导入到当前歌曲？',msg,'导入'))return;
      this.snapshot();this.draft=next;this.tab=lyricOnly?'lyrics':'cues';this.index=0;
      this.showMeta();this.render();this.preview();toast('已导入草稿，保存后生效');
    }catch(e){this.problem(e instanceof SyntaxError?'JSON 格式无效，请检查文件':e.message)}
  }
  exportFile(){
    if(!this.commit())return;
    try{
      const song=validate(this.draft);
      download(JSON.stringify(chartData(song),null,2),song.title+'.call.json');
    }catch(e){this.problem(e.message)}
  }
  async reset(){
    const builtin=builtIn(this.draft.id);
    if(!this.syncMeta())return;
    if(!await confirmAction(builtin?'恢复随附 Call 本？':'重新生成基础动作？',builtin?'恢复歌曲信息、动作和歌词的初始版本，可在保存前撤销。':'用当前 BPM 和首拍重排动作，保留歌词。','继续'))return;
    this.snapshot();
    if(builtin)this.draft=freshSong(this.draft.id);
    else{
      const {duration,bpm,offset,wave}=this.draft;
      this.draft.tempo=[];this.draft.cues=basicChart(duration,bpm,offset,wave);
    }
    this.tab='cues';this.index=0;this.showMeta();this.render();this.preview();
  }
  async save(){
    if(this.saving||!this.commit())return;
    this.saving=true;$('edSave').disabled=true;
    try{
      validate(this.draft);
      if(this.dirty)this.draft.origin='edited';
      const ok=await this.app.library.put(this.draft);
      if(!ok&&!await confirmAction('本次无法写入本地存储','可以先导出 JSON 备份。关掉应用后，未备份的修改可能丢失。','仅本次使用'))return;
      if(!ok)this.app.library.replace(this.draft);
      this.committed=true;this.p.song=this.draft;this.p.rebuild();
      await this.dialogs.close(true);
      toast(ok?'Call 本已保存':'更改仅在本次使用中生效');
    }catch(e){this.problem(e.message)}
    finally{this.saving=false;if($('edSave'))$('edSave').disabled=false}
  }
  bind(){
    const p=this.p;
    $$('[data-edtab]').forEach(e=>e.onclick=()=>{
      if(!this.commit())return;
      this.tab=e.dataset.edtab;this.index=Math.max(0,indexAt(this.items,p.time));this.render();this.preview();
    });
    on('edList','click',e=>{
      const row=e.target.closest('[data-row]');if(!row)return;
      if(!this.commit())return;
      this.index=Number(row.dataset.row);p.seek(this.cur.at);this.render(false);this.preview();
    });
    on('edFields','input',()=>this.mark());
    for(const name of ['edBpm','edTitle','edOffset','edArtist'])on(name,'input',()=>this.mark());
    click('edAdd',()=>this.add());click('edSplit',()=>this.add(true));click('edBlank',()=>this.blank());
    click('edFirst',()=>{$('edOffset').value=secs(p.time);this.mark()});
    click('edTap',()=>this.tap());
    click('edPlay',()=>{
      if(p.paused){if(this.commit()){this.preview();p.play()}}else p.pause();
    });
    const moveBeat=n=>{
      const clock=beatClock(this.draft);
      p.seek(clock.seconds(clock.position(p.time)+n));
    };
    click('edBack',()=>moveBeat(-1));click('edNext',()=>moveBeat(1));
    click('edTry',()=>this.audition(true));click('edReturn',()=>this.audition(false));
    click('edListen',()=>{if(!this.commit()||!this.cur)return;this.preview();p.seek(this.cur.at);p.play()});
    on('edSeek','input',()=>{p.seek(+$('edSeek').value);setTrack($('edSeek'));this.updateTransport()});
    on('edSpeed','change',()=>p.setRate(+$('edSpeed').value));
    click('edRemove',()=>this.drop());click('edUndo',()=>this.undo());
    click('edImport',()=>$('edInput').click());click('edExport',()=>this.exportFile());
    on('edInput','change',e=>{this.importFile(e.target.files[0]);e.target.value=''});
    click('edReset',()=>this.reset());click('edSave',()=>this.save());click('edCancel',()=>this.dialogs.close());
    const keys=e=>{
      if($('question').open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.matches('input:not([type="range"]),textarea,select'))return;
      if(!$('alignment').hidden&&e.code!=='Space')return;
      if(e.code==='KeyP'){e.preventDefault();this.audition(!this.auditioning);return}
      if(e.code==='Space'&&(this.auditioning||!e.target.matches('button:focus-visible'))){e.preventDefault();$('edPlay').click()}
      if(this.auditioning)return;
      if(e.code==='KeyS'&&this.tab==='cues'){e.preventDefault();this.add(true)}
      if(e.code==='KeyN'){e.preventDefault();this.add()}
      if(e.code==='KeyH'){e.preventDefault();this.record()}
    };
    document.addEventListener('keydown',keys);this.unhook=()=>document.removeEventListener('keydown',keys);
  }
}

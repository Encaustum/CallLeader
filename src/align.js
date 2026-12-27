import {$,label,esc,confirmAction,toast} from './common.js';
import {actions} from './motion.js';
import {fmt,indexAt,parseTime} from './chart.js';
import {catalog} from './catalog.js';
import {hasTemplate,templateFor,translateChart} from './templates.js';

const stamp=t=>t<0?t.toFixed(4):fmt(t+.0005,3);
export function bindAlignment(editor){
  const panel=$('alignment'),button=$('edAlign'),p=editor.p;
  const hide=()=>{
    panel.hidden=true;editor.dialogs.el.classList.remove('aligning');
    button.textContent='对齐开头';button.setAttribute('aria-expanded','false');
    $('edSplit').disabled=editor.tab!=='cues';
    for(const id of ['edTitle','edArtist','edOffset','edBpm','edTap','edFirst'])$(id).disabled=false;
    panel.replaceChildren();editor.paintWave();
  };
  editor.closeAlignment=hide;
  button.onclick=()=>{
    if(!panel.hidden)return hide();
    if(!editor.commit())return;
    p.pause();editor.preview();
    const draft=editor.draft;
    panel.hidden=false;editor.dialogs.el.classList.add('aligning');
    for(const id of ['edTitle','edArtist','edOffset','edBpm','edTap','edFirst','edSplit'])$(id).disabled=true;
    button.textContent='返回编排';button.setAttribute('aria-expanded','true');
    panel.innerHTML=`<div class="align-inner">
      <div class="line-between"><h3>对齐开头</h3><span class="minor">只平移，不改变动作间隔</span></div>
      <p class="minor">选一个容易听清的动作或喊点，在上方播放音乐，听到对应位置时点「用当前时间」。</p>
      <div class="align-grid">
      <label class="edField"><span>Call 本</span><select id="alignSource"><option value="">当前编排${draft.page?' · P'+draft.page:''}</option>
        ${catalog.filter(c=>hasTemplate(c.page)).map(c=>`<option value="${c.page}">P${c.page} · ${esc(c.title)}${c.status?'（'+c.status+'）':''}</option>`).join('')}</select></label>
      <label class="edField"><span>要对齐的点</span><select id="alignAnchor"></select></label>
      </div>
      <div class="align-grid">
      <label class="edField"><span>音乐中的位置（分:秒 或 秒）</span><input type="text" id="alignTime" maxlength="16"></label>
      <div class="btn-row"><button class="btn" id="alignNow">用当前时间</button><button class="btn small" id="alignEarlier">−0.05 秒</button><button class="btn small" id="alignLater">＋0.05 秒</button></div>
      </div>
      <div class="align-summary" role="status"><strong id="alignDelta"></strong><span id="alignInfo"></span></div>
      <div class="btn-row"><button class="btn" id="alignBack">取消</button><button class="btn primary" id="alignApply">应用到草稿</button></div>
    </div>`;
    const anchor=$('alignAnchor'),choice=$('alignSource'),target=$('alignTime');
    let source;
    const position=()=>parseTime(target.value);
    function calculate(){
      const t=position(),delta=+(t-Number(anchor.value)).toFixed(4);
      const valid=target.value.trim()&&Number.isFinite(t)&&t>=0&&t<draft.duration;
      const count=source.cues.filter(c=>c.at+delta<0&&c.action!=='ready'||c.at+delta>draft.duration-.03).length;
      const hits=source.cues.flatMap(c=>c.hits||[]).filter(h=>h+delta<0||h+delta>=draft.duration).length;
      label('alignDelta',valid?(delta===0?'原位':(delta<0?'提前 ':'延后 ')+Math.abs(delta).toFixed(3)+' 秒'):'请填写歌曲范围内的时间');
      label('alignInfo',valid?((count||hits)?'超出音频的 '+count+' 个动作起点、'+hits+' 个喊点会被裁切。':'节拍、动作和喊点一起移动。')+'歌词不变，保存前可撤销。':'');
      $('alignApply').disabled=!valid;
      return {delta,t,count,hits};
    }
    function reset(){
      const page=Number(choice.value);
      // Unedited imports may have a shorter outro than the video. Recover any
      // not-yet-visible events before translating, even on initial alignment.
      source=page?templateFor(draft,page):!editor.dirty&&draft.origin==='guide'?templateFor(draft,draft.page):draft;
      const options=[];
      function point(t,name){options.push(`<option value="${t}">${stamp(t)}　${esc(name)}</option>`)}
      if(source.offset>=0)point(source.offset,'首拍');
      for(const c of source.cues){
        point(c.at,[c.section,actions[c.action].name].filter(Boolean).join(' · '));
        for(const h of c.hits||[])point(h,c.shout||'喊点');
      }
      anchor.innerHTML=options.join('');
      if(!page&&editor.tab==='cues'&&editor.index>0&&[...anchor.options].some(o=>+o.value===editor.cur.at))anchor.value=String(editor.cur.at);
      anchor.onchange=()=>{target.value=String(+anchor.value);calculate()};
      anchor.onchange();
    }
    choice.onchange=reset;reset();
    target.oninput=calculate;
    function setTime(v){target.value=stamp(Math.max(0,v));calculate()}
    $('alignNow').onclick=()=>{const t=p.time;p.pause();setTime(t)};
    $('alignEarlier').onclick=()=>setTime((position()||0)-.05);
    $('alignLater').onclick=()=>setTime((position()||0)+.05);
    $('alignBack').onclick=hide;
    $('alignApply').onclick=async()=>{
      const {delta,t,count,hits}=calculate();
      if(!choice.value&&!delta)return hide();
      try{
        const next=translateChart(source,delta);
        if((choice.value||count||hits)&&!await confirmAction('应用到草稿？',
          (choice.value?'用 P'+choice.value+' 的节拍与动作替换当前编排。':'')+$('alignInfo').textContent,'应用'))return;
        p.pause();editor.snapshot();editor.draft=next;
        editor.tab='cues';editor.index=Math.max(0,indexAt(next.cues,t));
        hide();editor.showMeta();editor.render();editor.preview();p.seek(t);
        toast('已对齐，可预览跟练或撤销。保存后生效。');
      }catch(e){label('alignDelta',e.message);label('alignInfo','')}
    };
  };
}

import {claps,lifts,defaultClap} from './rhythm.js';
import {$,$$,label} from './common.js';
const pressed=(button,state)=>button.setAttribute('aria-pressed',String(state));

export function rhythmEditor(item,mark){
  let mask=item.clap||defaultClap,period=item.lift||4;
  const root=$('edRhythm');
  function draw(){
    const action=$('edAction').value,alt=$('edAlt').value;
    const clap=action==='clap'||alt==='clap',lift=action==='lift'||alt==='lift';
    root.hidden=!clap&&!lift;
    root.innerHTML=(clap?`<div class="r-block">
      <div class="line-between"><strong>拍手节奏</strong><span id="clapSummary"></span></div>
      <div class="rhythm-picks">${[defaultClap,'11111111','10101010','10001000'].map(m=>`<button data-clap="${m}">${claps[m]}</button>`).join('')}</div>
      <div class="rhythm-grid">${Array.from({length:8},(_,j)=>`<button data-pad="${j}" aria-label="第 ${j+1} 拍"><b>${j+1}</b><span></span></button>`).join('')}</div>
      <p class="minor">点击数字可自选。按本段所在小节的第 1 拍起算，每八拍重复。</p></div>`:'')+
      (lift?`<div class="r-block"><div class="line-between"><strong>上举节奏</strong><span>八拍内上举次数</span></div>
        <div class="rhythm-picks">${[8,4,2].map(n=>`<button data-lift="${n}">${lifts[n]} · ${n} 拍一次</button>`).join('')}</div>
        <p class="minor">从本段第一拍缓慢举起，每轮最后一拍到顶。</p></div>`:'');
    $$('[data-clap]',root).forEach(b=>b.onclick=()=>{mask=b.dataset.clap;mark();update()});
    $$('[data-pad]',root).forEach(b=>b.onclick=()=>{
      const i=+b.dataset.pad;
      const next=mask.slice(0,i)+(mask[i]==='1'?'0':'1')+mask.slice(i+1);
      if(!next.includes('1')){label('clapSummary','至少保留一拍');return}
      mask=next;mark();update();
    });
    $$('[data-lift]',root).forEach(b=>b.onclick=()=>{period=+b.dataset.lift;mark();update()});
    update();
  }
  function update(){
    const action=$('edAction').value;
    const row=document.querySelector('.ed-row.selected small');
    if(row&&(action==='clap'||action==='lift')){
      const text=action==='clap'?(claps[mask]||'自选拍位'):lifts[period];
      row.textContent=[$('edSection').value,text].filter(Boolean).join(' · ');
    }
    root.dataset.clapMask=mask;root.dataset.liftPeriod=period;
    $$('[data-pad]',root).forEach((b,i)=>{
      const on=mask[i]==='1';b.querySelector('span').textContent=on?'拍':'空';pressed(b,on);
    });
    $$('[data-clap]',root).forEach(b=>pressed(b,b.dataset.clap===mask));
    $$('[data-lift]',root).forEach(b=>pressed(b,+b.dataset.lift===period));
    label('clapSummary',(claps[mask]||'自选')+' · 八拍 '+[...mask].filter(x=>x==='1').length+' 次');
  }
  for(const id of ['edAction','edAlt'])$(id).addEventListener('change',draw);
  draw();
}
export function writeRhythm(entry,current){
  const keys=[entry.action,entry.alt],{clapMask,liftPeriod}=$('edRhythm').dataset;
  if(keys.includes('clap')&&(current.clap||clapMask!==defaultClap))entry.clap=clapMask;
  if(keys.includes('lift')&&(current.lift||+liftPeriod!==4))entry.lift=+liftPeriod;
}

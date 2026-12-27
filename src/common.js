import {icon} from './icons.js';
export const $=id=>document.getElementById(id);
export const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
export function on(id,name,fn){$(id).addEventListener(name,fn)}
export function click(id,fn){on(id,'click',fn)}
export const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
export function label(id,txt){const e=$(id);if(e&&e.textContent!==txt)e.textContent=txt}
export function setIcon(id,name,size=20){
  const e=$(id);if(!e||e.dataset.image===name)return;
  e.dataset.image=name;const i=e.querySelector('i')||e;i.innerHTML=icon(name,size);
}
export function pressed(id,value){
  if($(id))$(id).setAttribute('aria-pressed',String(value));
}
let notification;
export function toast(s,stay=2300){
  const t=$('toast'),modal=$('modal');
  const parent=modal.open?modal:$('app');
  if(t.parentElement!==parent)parent.append(t);
  clearTimeout(notification);t.textContent=s;t.hidden=false;
  notification=setTimeout(()=>{t.hidden=true},stay);
}
export const secs=v=>Math.round(v*10000)/10000;
export function setTrack(el){
  el.style.setProperty('--value',((+el.value-Number(el.min))/(Number(el.max)-Number(el.min))*100)+'%');
}
export const two=n=>String(n).padStart(2,'0');
export const normalSpeed=n=>n.toFixed(2).replace(/(\.\d)0$/,'$1')+'×';
export function download(data,name,type='application/json'){
  const a=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type}));
  a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'_');document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function remember(key,value){
  try{localStorage.setItem('callleader1-'+key,JSON.stringify(value));return true}catch{return false}
}
export function recall(key,otherwise){
  try{return JSON.parse(localStorage.getItem('callleader1-'+key)??'null')??otherwise}catch{return otherwise}
}
export function confirmAction(title,details,ok='确认',danger=false){
  const dialog=$('question');
  return new Promise(resolve=>{
    dialog.innerHTML=`<form method="dialog"><h3>${esc(title)}</h3><p>${esc(details)}</p><div class="btn-row"><button value="cancel" class="btn">取消</button><button value="ok" class="btn ${danger?'danger':'primary'}">${esc(ok)}</button></div></form>`;
    dialog.returnValue='';dialog.onclose=()=>resolve(dialog.returnValue==='ok');dialog.showModal();
  });
}
export const defaults={
  color:'#55eaff',effects:true,mirror:false,closeup:false,quiet:false,alt:false,reading:true,translation:true,
  metronome:false,voice:false,volume:.72,muted:false,rate:1,delay:0,early:0,spatial:false
};
export const speeds=[.5,.6,.7,.75,.8,.85,.9,.95,1,1.1,1.25,1.5];
export const optionNames={reading:'罗马音',translation:'中文释义',quiet:'原地跟练',alt:'优先备选动作',effects:'舞台光效',voice:'喊点提示音',metronome:'节拍器',mirror:'镜像示范',closeup:'近景示范'};

import {$,click,on,toast,esc,label} from './common.js';
export class Dialogs{
  constructor(){
    this.el=$('modal');this.pop=$('pop');this.content=$('modal-body');this.type=null;this.anchor=null;
    click('dismiss',()=>this.close());
    on('modal','cancel',e=>{e.preventDefault();this.close()});
    on('modal','click',e=>{
      if(e.target!==this.el)return;
      const r=this.el.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.close();
    });
    document.addEventListener('pointerdown',e=>{
      if(!this.pop.hidden&&!this.pop.contains(e.target)&&!this.anchor?.contains(e.target))this.hidePop();
    });
    window.addEventListener('resize',()=>{if(this.anchor)this.placePop()});
  }
  show(title,type,html,config={}){
    this.hidePop();this.onDismiss=config.onDismiss;this.onClosing=config.onClosing;
    this.type=type;this.el.className=type;
    label('modal-title',title);
    this.content.innerHTML=html;this.content.scrollTop=0;
    $('toast').hidden=true;
    if(!this.el.open)this.el.showModal();
    this.el.setAttribute('aria-labelledby','modal-title');
    $('dismiss').focus({preventScroll:true});
  }
  async close(force=false){
    if(!this.el.open||$('question').open)return;
    if(!force&&this.onClosing&&!await this.onClosing())return;
    if(this.el.contains($('toast')))$('app').append($('toast'));
    const cb=this.onDismiss;this.type=null;this.el.close();this.content.replaceChildren();
    this.onDismiss=this.onClosing=null;
    cb?.();
  }
  hidePop(){
    if(this.anchor)this.anchor.setAttribute('aria-expanded','false');
    this.anchor=null;this.pop.hidden=true;this.pop.innerHTML='';
  }
  placePop(){
    const pos=this.anchor.getBoundingClientRect(),p=this.pop;
    let x=pos.left+pos.width*.5-p.offsetWidth*.5;
    const y=pos.top-p.offsetHeight-14;
    const bound=$('app').getBoundingClientRect();
    p.style.left=Math.max(12,Math.min(innerWidth-p.offsetWidth-12,x))+'px';
    p.style.top=(y>10?y:Math.min(innerHeight-p.offsetHeight-10,pos.bottom+10))-bound.top+'px';
  }
  menu(anchor,cls,html,force=false){
    if(this.anchor===anchor&&!force){this.hidePop();return false}
    this.hidePop();this.anchor=anchor;anchor.setAttribute('aria-expanded','true');
    this.pop.className='popup '+cls;this.pop.innerHTML=html;this.pop.hidden=false;this.placePop();return true;
  }
}

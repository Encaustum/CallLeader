import {icon} from './icons.js';
import {$,$$,label,click,on,esc,toast,remember,recall,confirmAction} from './common.js';
import {parseLrc,chartData,validate,fmt,unpackChart,readChartText} from './chart.js';
import {collection,builtIn,freshSong,identifyFile} from './repertoire.js';
import {catalog,matchGuide,guideUrl} from './catalog.js';
import {autoGuide,statusOf,localTiming} from './templates.js';
import {analyseFile,basicChart} from './detect.js';

function openDb(){
  return new Promise((resolve,reject)=>{
    const q=indexedDB.open('CallLeaderLibrary',1);
    q.onupgradeneeded=()=>{
      const db=q.result;db.createObjectStore('songs',{keyPath:'id'});db.createObjectStore('audio');
    };
    q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
    q.onblocked=()=>reject(new Error('数据库打开失败'));
  });
}
function query(db,names,mode,body){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(names,mode);
    const op=body(name=>tx.objectStore(name));
    tx.oncomplete=()=>resolve(op?.result);tx.onabort=tx.onerror=()=>reject(tx.error);
  });
}
function durationOf(file){
  return new Promise((resolve,reject)=>{
    const a=new Audio(),src=URL.createObjectURL(file);
    function done(ok){
      const v=a.duration;
      clearTimeout(timer);a.removeAttribute('src');a.load();URL.revokeObjectURL(src);
      if(ok&&Number.isFinite(v)&&v>.03)resolve(v);else reject(new Error('不支持或文件损坏'));
    }
    const timer=setTimeout(()=>done(false),18000);
    a.addEventListener('loadedmetadata',()=>done(true),{once:true});
    a.addEventListener('error',()=>done(false),{once:true});
    a.preload='metadata';a.src=src;
  });
}
const rawText=(arr,enc='latin1')=>new TextDecoder(enc).decode(arr);
const dataUrl=blob=>new Promise((resolve,reject)=>{
  const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=()=>reject(f.error);f.readAsDataURL(blob);
});
function readText(v){
  const key=v[0],arr=v.subarray(1);
  const enc=key===1&&arr[0]===254?'utf-16be':['windows-1252','utf-16le','utf-16be','utf-8'][key]||'utf-8';
  return rawText(arr,enc).replace(/\0.*$/s,'').trim().slice(0,150);
}
// ID3v2.3/4 metadata is optional. Audio with no tags can still be edited from its filename.
export async function tags(file){
  const result={title:file.name.replace(/\.[^.]+$/,''),artist:'本地音乐',album:''};
  try{
    const h=new Uint8Array(await file.slice(0,10).arrayBuffer());
    if(rawText(h.subarray(0,3))!=='ID3'||![3,4].includes(h[3]))return result;
    const num=(b,off,sync=true)=>Array.from(b.subarray(off,off+4)).reduce((a,v)=>a*(sync?128:256)+(sync?v&127:v),0);
    const n=Math.min(num(h,6)+10,1024*1024*10);
    const a=new Uint8Array(await file.slice(0,n).arrayBuffer());
    let i=10;
    if(h[5]&64)i+=num(a,10,h[3]===4)+(h[3]===3?4:0);
    while(i+10<a.length){
      const id=rawText(a.subarray(i,i+4)),size=num(a,i+4,h[3]===4);
      if(!/^[A-Z0-9]{4}$/.test(id)||size<1||i+10+size>a.length)break;
      const body=a.subarray(i+10,i+10+size);i+=size+10;
      const k={TIT2:'title',TPE1:'artist',TALB:'album'}[id];
      if(k)result[k]=readText(body)||result[k];
      if(id==='APIC'&&size<5500000&&!result.cover){
        const j=body.indexOf(0,1);if(j<1||j>70)continue;
        const mime=rawText(body.subarray(1,j)).toLowerCase();
        if(!/^image\/(png|jpeg|jpg|webp)$/.test(mime))continue;
        let r=j+2;
        if(body[0]===1||body[0]===2){while(r+1<size&&(body[r]||body[r+1]))r+=2;r+=2}
        else {r=body.indexOf(0,r)+1;if(!r)continue}
        if(r<size)result.cover=await dataUrl(new Blob([body.subarray(r)],{type:mime}));
      }
    }
  }catch{}
  return result;
}
const byFile=file=>file.name.toLowerCase().replace(/(?:\.call)?\.[^.]+$/,'');
export class Library{
  constructor(app){
    this.app=app;this.list=collection();this.showPages=false;this.ram=new Map();this.db=null;this.busy=false;
    this.ready=this.init();
    click('library',()=>this.open());
    on('files','change',async e=>{
      const files=Array.from(e.target.files||[]);e.target.value='';if(files.length)await this.addFiles(files);
    });
    for(const type of ['dragenter','dragover','dragleave','drop']){
      document.addEventListener(type,e=>{
        if(!e.dataTransfer?.types.includes('Files'))return;
        e.preventDefault();
        const usable=!this.busy&&!$('question').open&&(!app.dialogs.el.open||app.dialogs.type==='library');
        if(type==='dragleave'&&!e.relatedTarget)$('drop').hidden=true;
        else if(type==='dragenter'||type==='dragover')$('drop').hidden=!usable||app.dialogs.el.open;
        if(type==='drop'){
          $('drop').hidden=true;
          if(usable)this.addFiles([...e.dataTransfer.files]);
        }
      });
    }
  }
  async init(){
    const {player:p}=this.app;
    try{
      this.db=await openDb();
      const saved=await query(this.db,['songs'],'readonly',s=>s('songs').getAll());
      for(const item of saved){
        try{
          const song=validate(item);
          if(builtIn(song.id)){
            if(song.origin!=='edited')continue;
            const master=freshSong(song.id);
            this.replace({...master,...song,page:song.page??master.page,src:master.src,cover:master.cover,wave:master.wave});
          }else{
            song.page??=matchGuide(song.title,song.fingerprint?.split('~')[0])?.page;
            try{this.replace(autoGuide(song))}catch{this.replace(song)}
          }
        }catch{}
      }
      this.list.sort((a,b)=>a.id==='kokoro'?-1:b.id==='kokoro'?1:(b.created||0)-(a.created||0));
      const last=recall('song','kokoro');
      if(!p.paused||p.time>0||this.app.dialogs.el.open)return;
      const song=this.list.find(s=>s.id===last)||this.list[0];
      if(song.id!=='kokoro'||song.origin==='edited')await this.load(song,false);
    }catch{
      this.db=null;
      for(const master of this.list){
        const saved=recall(master.id==='kokoro'?'backup':'backup-'+master.id,null);
        if(saved)try{this.replace(validate({...master,...saved,origin:'edited'}))}catch{}
      }
      const current=this.list.find(s=>s.id===recall('song','kokoro'));
      if(current&&p.paused&&!p.time&&!this.app.dialogs.el.open)await this.load(current,false);
    }
  }
  replace(song){
    const i=this.list.findIndex(s=>s.id===song.id);
    if(i>=0)this.list[i]=song;else this.list.splice(1,0,song);
  }
  async put(song,blob){
    validate(song);
    let persisted=false;
    if(this.db)try{
      await query(this.db,['songs','audio'],'readwrite',s=>{
        if(blob)s('audio').put(blob,song.id);
        return s('songs').put(song);
      });persisted=true;
    }catch{}
    if(!persisted){
      if(blob)this.ram.set(song.id,blob);
      if(builtIn(song.id)&&!this.db)persisted=remember(song.id==='kokoro'?'backup':'backup-'+song.id,chartData(song));
    }
    if(persisted||blob)this.replace(song);
    return persisted;
  }
  async load(song,close=true){
    const {player:p}=this.app;
    try{
      const blob=this.ram.get(song.id)||(!builtIn(song.id)&&this.db?await query(this.db,['audio'],'readonly',s=>s('audio').get(song.id)):null);
      if(!builtIn(song.id)&&!blob)throw new Error('本地音频已失效，请重新导入');
      this.app.guide.close(false);
      this.app.setSong(song,blob);
      remember('song',song.id);
      if(close)this.app.dialogs.close();
      return true;
    }catch(e){toast(e.message,4500);return false}
  }
  async open(){
    await this.ready;
    this.showPages=false;
    this.app.dialogs.show('我的曲库','library',`
      <div class="line-between lib-top"><div><h3>本地歌曲 <span class="muted" id="totalSongs"></span></h3><p class="minor">MP3、M4A、WAV、FLAC、OGG 等本机可播放的音频</p></div>
      <button class="btn primary" id="importMusic">${icon('plus',17)}添加歌曲</button></div>
      <div class="library-tabs"><div class="chips"><button class="chip selected" id="localTab">我的歌曲</button><button class="chip" id="guideTab">应援指南 · 39 P</button></div>
        <input type="search" id="findSong" aria-label="搜索歌名或分 P" placeholder="歌名或分 P" maxlength="128"></div>
      <div id="importStatus" role="status" hidden></div>
      <button id="arrangeImport" class="btn" hidden>给刚导入的歌切段、编动作</button>
      <div id="songs" class="stack"></div>
      <div class="callout">${icon('info',17)}<span>${this.db?'歌曲保存在本机。':'当前存储不可用，新歌仅在本次会话中有效。'}38 份离线 Call 本按歌名自动套用。版本开头有出入时，点铅笔 →「对齐开头」。添加音频时可一并选中同名 .call.json 和 .lrc。</span></div>`,
      {onClosing:()=>!this.busy});
    click('importMusic',()=>{if(!this.busy)$('files').click()});
    click('arrangeImport',()=>this.app.editor.open());
    click('guideTab',()=>{this.showPages=true;this.renderList()});
    click('localTab',()=>{this.showPages=false;this.renderList()});
    on('findSong','input',()=>this.renderList());
    this.renderList();
  }
  renderList(){
    if(this.app.dialogs.type!=='library')return;
    label('totalSongs','· '+this.list.length);
    const {player:p}=this.app;
    const search=$('findSong').value.trim().normalize('NFKC').toLowerCase();
    const inSearch=s=>!search||s.title.normalize('NFKC').toLowerCase().includes(search)||
      (s.page&&('p'+s.page).includes(search))||s.artist?.toLowerCase().includes(search);
    const ref=page=>catalog[page-1]?`<a class="page-link" href="${guideUrl(page)}" aria-label="打开应援指南第 ${page} P" title="在浏览器中查看应援指南 P${page}" target="_blank" rel="noreferrer">P${page}${icon('external',12)}</a>`:'';
    $('localTab').classList.toggle('selected',!this.showPages);
    $('guideTab').classList.toggle('selected',this.showPages);
    const rows=this.showPages?catalog.map(row=>{
      if(!inSearch(row))return '';
      const i=this.list.findIndex(s=>s.page===row.page);
      const item=this.list[i],active=p.song.id===item?.id;
      return `<div class="list-item page-row ${active?'selected':''}">
        <button class="row-btn" ${item?'data-song="'+i+'"':'data-add="'+row.page+'"'} ${this.busy?'disabled':''}>
        ${icon(item?active?'follow':'play':'plus',17)}<span class="page-title">${esc(row.title)}</span>
        <span class="minor">${item?statusOf(item):row.status||(localTiming(row.page)?'已编排 · 本地对拍':'已编排 · 添加音乐')}</span></button>${ref(row.page)}</div>`;
    }):this.list.map((s,i)=>{
      if(!inSearch(s))return '';
      const selected=p.song.id===s.id;
      return `<div class="list-item ${selected?'selected':''}">
        <button class="row-btn" data-song="${i}" ${this.busy?'disabled':''}>
        <img src="${esc(s.cover||'assets/icon.svg')}" alt=""><div class="lib-title"><strong>${esc(s.title)}</strong>
        <span class="minor">${esc(s.artist)} · ${s.bpm} BPM · ${fmt(s.duration)}</span></div>
        <span class="badge ${statusOf(s)==='已校准'?'verified':''}">${statusOf(s)}</span>
        ${icon(selected?'follow':'play',18)}</button>${ref(s.page)}
        <button class="bare" data-songedit="${i}" title="编辑 Call 本" aria-label="编辑${esc(s.title)}" ${this.busy?'disabled':''}>${icon('edit',17)}</button>
        ${!builtIn(s.id)?`<button class="bare" data-remove="${i}" title="从曲库移除" aria-label="从曲库移除" ${this.busy?'disabled':''}>${icon('delete',17)}</button>`:'<span class="spacer"></span>'}
      </div>`;
    });
    $('songs').innerHTML=rows.join('')||'<p class="muted empty">没有匹配的歌曲</p>';
    $$('[data-add]').forEach(b=>b.onclick=()=>{if(!this.busy)$('files').click()});
    $$('[data-song]').forEach(b=>b.onclick=async()=>{
      const row=this.list[Number(b.dataset.song)];if(this.busy)return;
      if(p.song.id!==row.id){if(!await this.load(row))return}
      else{this.app.dialogs.close();this.app.guide.close(false)}
      p.play();
    });
    $$('[data-songedit]').forEach(b=>b.onclick=async()=>{
      const row=this.list[Number(b.dataset.songedit)];
      if(p.song.id!==row.id&&!await this.load(row,false))return;
      this.app.editor.open();
    });
    $$('[data-remove]').forEach(b=>b.onclick=()=>this.remove(this.list[+b.dataset.remove]));
    $('importMusic').disabled=this.busy;$('dismiss').disabled=this.busy;
  }
  async remove(song){
    if(this.busy||builtIn(song.id))return;
    if(!await confirmAction('从曲库移除？','将移除《'+song.title+'》和已编辑的 Call 本，电脑上的原始音乐文件会保留。','移除',true))return;
    try{
      if(this.db)await query(this.db,['audio','songs'],'readwrite',s=>{s('audio').delete(song.id);s('songs').delete(song.id)});
      this.ram.delete(song.id);
      this.list=this.list.filter(s=>s.id!==song.id);
      if(this.app.player.song.id===song.id)await this.load(this.list[0],false);
      this.renderList();toast('已移出曲库');
    }catch{toast('移除失败，请重试')}
  }
  async addFiles(files){
    if(this.busy||!files.length)return;
    const tracks=files.filter(f=>/^audio\//i.test(f.type)||/\.(mp3|wav|aac|m4a|ogg|opus|flac|weba|webm)$/i.test(f.name));
    if(!tracks.length)return toast('请同时添加音频文件。已有歌曲可从「编辑 Call 本」导入 JSON 或歌词。',4000);
    await this.ready;
    if(this.app.dialogs.type!=='library')await this.open();
    this.showPages=false;$('findSong').value='';this.busy=true;this.renderList();
    const messages=[],imported=[];let lasting=true;
    $('importStatus').hidden=false;$('arrangeImport').hidden=true;
    const p=this.app.player;p.pause();
    for(const [index,file]of tracks.entries()){
      label('importStatus',`${index+1} / ${tracks.length}　正在分析节拍 · ${file.name}`);
      try{
        const fingerprint=file.name+'~'+file.size+'~'+file.lastModified;
        const old=this.list.find(s=>s.fingerprint===fingerprint);
        if(old){imported.push(old);messages.push('已在曲库中，保留已有编辑');continue}
        const [duration,meta]=await Promise.all([durationOf(file),tags(file)]);
        const chart=files.find(f=>/\.json$/i.test(f.name)&&byFile(f)===byFile(file));
        const lrc=files.find(f=>/\.lrc$/i.test(f.name)&&byFile(f)===byFile(file));
        const recording=await identifyFile(file),match=recording?.id;
        if(match&&!chart&&!lrc){
          const existing=this.list.find(s=>s.id===match);
          imported.push(existing);messages.push('《'+existing.title+'》已在曲库，保留现有 Call 本');continue;
        }
        const guide=catalog[recording?.page-1]||matchGuide(meta.title,file.name);
        const analysis=match?freshSong(match):await analyseFile(file,duration);
        const {bpm=120,offset=0,wave=[],confidence=0}=analysis||{};
        let song={...meta,page:guide?.page,id:crypto.randomUUID?.()||'local-'+Date.now()+'-'+index,
          fingerprint,created:Date.now(),duration,bpm,offset,wave,confidence,
          lyrics:[],origin:'auto',cues:basicChart(duration,bpm,offset,wave)};
        if(match){
          const {cues,lyrics,tempo,page}=analysis;
          Object.assign(song,{cues,lyrics,tempo,page,origin:'sample'});
        }
        if(!match&&guide)try{song=autoGuide(song,!!recording?.page)}catch{messages.push('未能套用编排，请从对齐开头里手动选择')}
        if(song.page)messages.push('《'+song.title+'》匹配 P'+song.page+' · '+(song.origin==='auto'?
          (song.page===23?'原指南占位，保留节拍草稿':'时长差异较大，可在「对齐开头」手动套用'):
          '已套用 Call 本 · '+statusOf(song)));
        if(chart)try{
          const json=JSON.parse(await readChartText(chart));
          song=unpackChart(song,json);
          messages.push('已配对 '+chart.name);
        }catch(e){messages.push(chart.name+' 无法配对，保留原有动作。'+(e instanceof SyntaxError?'JSON 格式有误':e.message))}
        if(lrc)try{
          const lines=parseLrc(await readChartText(lrc),duration);
          validate({...song,lyrics:lines});song.lyrics=lines;
          messages.push('已配对 '+lrc.name);
        }catch(e){messages.push(lrc.name+' 未导入。'+e.message)}
        const didSave=await this.put(song,file);lasting=lasting&&didSave;
        if(song.origin==='auto'&&confidence<.12)messages.push('《'+song.title+'》节拍不明确，请在编辑器里校准');
        imported.push(song);
      }catch(e){messages.push(file.name+' · '+(e.message||'音频无法读取'))}
    }
    this.busy=false;this.renderList();
    if(imported.length&&await this.load(imported[0],false)){
      $('arrangeImport').hidden=false;
      label('arrangeImport','编排《'+imported[0].title+'》 · 切段与动作');
    }
    this.renderList();
    if(!lasting)messages.push('存储空间不足或被禁用，本次导入仅在本窗口内生效');
    label('importStatus',[(imported.length?'已载入 '+imported.length+' 首，点击歌曲开始跟练。':''),...messages].filter(Boolean).join('　'));
  }
}

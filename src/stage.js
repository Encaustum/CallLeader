import * as T from 'three';
import {makeCharacter} from './costume.js';
import {animateCharacter} from './motion.js';
import {createCache,blit} from './poses.js';
import {vec,clamp,smooth,lerp,pi,tau} from './geometry.js';

const tallActions=new Set(['lift','sway','jump','hey','spin','swing','fast','backbeat']);
const makeRand=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const rgba=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
function halo(c,x,y,rx,ry,rgb,alpha){
  c.save();c.translate(x,y);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  for(const [stop,a] of [[0,1],[.3,.54],[.6,.18],[1,0]])g.addColorStop(stop,rgba(rgb,a*alpha));
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function star(c,x,y,r,op,cold=true){
  c.save();c.translate(x,y);c.scale(r,r);
  c.fillStyle=rgba(cold?'191,243,255':'255,233,209',op);
  c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(.08,-.12,.68,0);
  c.quadraticCurveTo(.08,.12,0,1);c.quadraticCurveTo(-.08,.12,-.68,0);
  c.quadraticCurveTo(-.08,-.12,0,-1);c.fill();c.restore();
}

function sizeCanvas(el,w,h,dpr){
  el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
  const ctx=el.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);return ctx;
}
function setSky(el,w,h,dpr){
  const c=sizeCanvas(el,w,h,dpr);
  const rnd=makeRand(93);
  const fan=(x,tilt,width,s,op,rgb)=>{
    c.save();c.translate(w*x,-.26*h);c.rotate(tilt);
    const length=h*1.6;
    const g=c.createLinearGradient(0,0,0,length);
    g.addColorStop(0,rgba(rgb,op));g.addColorStop(.56,rgba(rgb,op*.38));g.addColorStop(1,rgba(rgb,0));
    c.fillStyle=g;c.beginPath();c.moveTo(-s,0);c.lineTo(s,0);
    c.lineTo(width*length,length);c.lineTo(-width*length,length);c.closePath();c.fill();c.restore();
  };
  c.globalCompositeOperation='lighter';
  for(const [x,tilt,width,op,sp] of [[.50,-.33,.115,.09,.026],[.59,-.35,.064,.063,.013],[.98,.4,.126,.135,.042],[.91,.39,.035,.053,.009],[.76,.04,.126,.09,.043]]){
    fan(x,tilt,width,w*sp,op,'66,163,244');
    for(let i=0;i<15;i++)fan(x+(rnd()-.5)*sp*2,tilt+(rnd()-.5)*width*1.65,rnd()*.028,w*rnd()*.006,op*.24,'52,147,242');
  }
  for(let i=0;i<560;i++){
    const x=w*(.33+rnd()*.76),y=h*rnd(),r=rnd()**5*1.45+.32;
    const opacity=rnd()*.58*smooth(.41,.71,x/w)*smooth(.98,.8,y/h);
    c.fillStyle=rgba('190,229,255',opacity);c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    if(r>1.1)halo(c,x,y,r*4,r*4,'59,181,255',opacity*.53);
  }
  // A low band of out-of-focus house lights.
  for(let i=0;i<180;i++){
    const x=(.44+.6*rnd())*w,y=(.806+Math.sin((x/w-.75)*5.68)*.018+.064*rnd())*h;
    const r=(.32+rnd()**3*3.6)*w/1180,k=smooth(.48,.69,x/w)*(.04+rnd()*.37);
    const colour=rnd()>.75?'122,129,255':'113,227,255';
    halo(c,x,y,r*3.7,r*3.7,colour,k*.51);
    halo(c,x,y,r,r*1.6,colour,k);
  }
}

function floor(c,w,h,y,light,fx,t){
  const x=w*.5,k=Math.min(w*.418,h*.384),v=k*.132;
  c.save();c.globalCompositeOperation='lighter';
  halo(c,x,y,k*1.42,v*2.48,'62,151,255',.42+.12*light);
  halo(c,x,y,k*1.05,v*.91,'75,195,246',.47);
  c.lineCap='round';
  for(const [size,alpha,weight] of [[1.11,.17,.65],[1,.73,1.12],[.973,.32,.76],[.89,.19,.66]]){
    const g=c.createLinearGradient(0,y-v,0,y+v);
    g.addColorStop(0,rgba('97,182,255',.37*alpha));g.addColorStop(.55,rgba('133,246,255',alpha));
    g.addColorStop(.87,rgba('105,202,255',.63*alpha));g.addColorStop(1,rgba('156,225,255',alpha));
    c.strokeStyle=g;c.lineWidth=weight;
    c.beginPath();c.ellipse(x,y,k*size,v*size,0,0,tau);c.stroke();
  }
  if(fx){
    for(let i=0;i<3;i++){
      const start=i*tau/3+t*.13;
      c.lineWidth=1.62;c.strokeStyle='rgba(119,228,255,.88)';
      c.beginPath();c.ellipse(x,y,k,v,0,start,start+.32);c.stroke();
      const xx=x+k*Math.cos(start+.32),yy=y+v*Math.sin(start+.32);
      halo(c,xx,yy,24,6,'130,221,255',.62);star(c,xx,yy,4,.93);
    }
  }
  c.restore();
}

const tmp=vec();
export class Stage{
  constructor(container,options){
    this.el=container;
    this.options=options;
    this.scene=new T.Scene();
    this.cam=new T.OrthographicCamera(-120,120,180,-10,1,730);
    this.canvas=container.querySelector('.model');
    this.ground=container.querySelector('.ground');
    this.light=container.querySelector('.light');
    this.sky=document.getElementById('sky');
    this.angle=this.targetAngle=0;
    this.zoom=0;this.lifted=0;this.last=0;this.lastPaint=-1;this.trail=[[],[]];
    this.prng=makeRand(151);this.sparks=Array.from({length:37},()=>[this.prng(),this.prng(),this.prng(),this.prng()]);
    this.rig=makeCharacter();
    this.scene.add(this.rig.actor);
    try{
      this.renderer=new T.WebGLRenderer({canvas:this.canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      this.renderer.setClearColor(0x000000,0);
    }catch(e){
      console.warn('3D acceleration unavailable',e.message);
      this.compatibility(true);
    }
    this.resize();
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);
    if(this.sky)this.observer.observe(this.sky);
    const el=this.el;
    let drag=null;
    el.addEventListener('pointerdown',e=>{
      if(this.offline||e.button!==0||e.target.closest('button,input,a'))return;
      drag=[e.clientX,this.targetAngle];el.setPointerCapture(e.pointerId);el.classList.add('dragging');
    });
    el.addEventListener('pointermove',e=>{
      if(drag){this.targetAngle=drag[1]+(e.clientX-drag[0])/this.w*5.65;this.lastPaint=-1}
    });
    el.addEventListener('lostpointercapture',()=>{drag=null;el.classList.remove('dragging')});
    el.addEventListener('dblclick',e=>{if(!e.target.closest('button'))this.recenter()});
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.compatibility(true)});
    this.canvas.addEventListener('webglcontextrestored',()=>{this.compatibility(false)});
  }
  compatibility(active){
    this.offline=active?createCache():null;
    this.el.classList.toggle('offline',active);
    this.el.setAttribute('aria-label',active?'角色动作示范，兼容模式':'3D 动作示范，拖动旋转，双击回正');
    this.angle=this.targetAngle=0;
    this.lastPaint=-1;
  }
  recenter(){this.targetAngle=0;this.angle%=tau;if(Math.abs(this.angle)>pi)this.angle-=Math.sign(this.angle)*tau;}
  resize(){
    const w=this.w=this.el.clientWidth||500,h=this.h=this.el.clientHeight||600;
    const d=this.dpr=Math.min(2,Math.max(1.25,window.devicePixelRatio||1));
    this.renderer?.setPixelRatio(d);this.renderer?.setSize(w,h,false);
    this.bg=sizeCanvas(this.ground,w,h,d);this.fg=sizeCanvas(this.light,w,h,d);
    if(this.sky)setSky(this.sky,this.sky.clientWidth,this.sky.clientHeight,Math.min(d,1.55));
    this.lastPaint=-1;
  }
  point(o,x=0,y=0,z=0){
    const a=tmp.set(x,y,z).applyMatrix4(o.matrixWorld).project(this.cam);
    return [(a.x+1)*this.w/2,(1-a.y)*this.h/2,a.z];
  }
  draw(frame,now,force=false){
    const {w,h,options:o,rig,cam}=this,{time,beat,step,cue,next,prev,still}=frame;
    const dt=Math.max(0,Math.min((now-this.last)/1000,.1));
    const fx=o.effects;
    let tall=+tallActions.has(cue.action);
    if(!tall&&next&&tallActions.has(next.action))tall=smooth(next.at-.67,next.at-.08,time);
    if(!tall&&prev&&tallActions.has(prev.action))tall=1-smooth(cue.at,cue.at+.56,time);
    const z=+o.closeup;
    const rotating=Math.abs(this.targetAngle-this.angle)>.0002;
    const changing=rotating||Math.abs(this.zoom-z)>.001||Math.abs(this.lifted-tall)>.001;
    if(!force&&this.lastPaint>=0&&!changing&&now-this.lastPaint<(still?1000/26:1000/69))return;
    this.last=this.lastPaint=now;
    const blend=force||!dt?1:1-Math.exp(-dt*13.2);
    this.angle=lerp(this.angle,this.targetAngle,blend);
    this.zoom=lerp(this.zoom,z,blend);this.lifted=lerp(this.lifted,tall,blend);
    this.canvas.style.transform=this.light.style.transform=o.mirror?'scaleX(-1)':'';
    rig.actor.rotation.y=this.angle;
    const renderPose=this.offline?.(frame,o.quiet);
    const state=this.state=animateCharacter(rig,renderPose?.pose??{...frame,keepSticks:true,quiet:o.quiet});
    let view=lerp(193+this.lifted*28,104+this.lifted*32,this.zoom);
    view=Math.max(view,130*h/w);
    const centre=lerp(view*.421,172+23*this.lifted-view*.5,this.zoom);
    cam.left=-.5*view*w/h;cam.right=-cam.left;
    cam.top=view/2;cam.bottom=-cam.top;
    cam.position.set(0,centre+21.4,344);cam.lookAt(0,centre,0);cam.updateProjectionMatrix();
    const pen=o.color||'#55eaff';
    if(this.offline){
      cam.updateMatrixWorld(true);rig.actor.updateWorldMatrix(true,true);
    }else{
      if(this.lastPen!==pen){
        for(const a of rig.arms)a.tube.material.color.set(pen).lerp(new T.Color('white'),.53);
        this.lastPen=pen;
      }
      this.renderer.render(this.scene,cam);
    }
    const t=fx?frame.clock:0,glow=fx?Math.exp(-7*(beat-Math.floor(beat))):0;
    const g=this.bg;
    g.clearRect(0,0,w,h);
    if(fx)for(const [u,v,k,p]of this.sparks){
      const y=((v-t*(.002+.008*k)+104)%1)*h;
      const x=(u+.011*Math.sin(t*.54+p*10))*w;
      const amp=(.4+.45*Math.sin(t*(.7+p)+v*17))*(.36+k*.57)*smooth(.98,.77,y/h)*smooth(0,.12,y/h);
      if(amp>0){
        if(k>.67)star(g,x,y,3+k*w*.008,amp);
        halo(g,x,y,w*.012*k+3,w*.014*k+3,'127,220,255',amp*.64);
      }
    }
    const ground=this.point(rig.actor,0,0,0)[1];
    if(ground<h*1.17){
      floor(g,w,h,ground,glow,fx,t);
      const s=h/view;
      halo(g,w/2,ground+2,28*s,4.23*s,'4,13,39',.58-state.lift*.022);
      for(const leg of rig.legs){
        const [x,y]=this.point(leg.foot,0,-8.55,4.9);
        halo(g,x,ground+(y-ground)*(state.lift?.1:.8),s*9.2,s*2.46,'4,11,23',.9-state.lift*.066);
      }
    }
    const c=this.fg;c.clearRect(0,0,w,h);
    if(this.offline){if(!renderPose)return;blit(c,renderPose,w,h,view,centre)}
    const rgb=[1,3,5].map(i=>parseInt(pen.slice(i,i+2),16)).join(',');
    const thick=h/view*3.52;
    c.save();c.lineCap='round';
    rig.arms.forEach(({stick,open},i)=>{
      const a=this.point(stick,0,5.89),b=this.point(stick,0,23.93);
      const history=this.trail[i];
      if(force||Math.abs(time-(history.at(-1)?.[0]??time))>.13||still||!fx)history.length=0;
      while(history.length&&time-history[0][0]>.103)history.shift();
      if(Math.cos(this.angle)<-.12&&Math.abs(b[0]-w*.5)<19*h/view){history.length=0;return;}
      const line=(p,q,size,col)=>{
        c.lineWidth=size;c.strokeStyle=col;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();
      };
      if(fx&&!still&&!open.visible){
        for(const [tm,x,y] of history){
          line(x,y,thick,rgba(rgb,.076*clamp(1-(time-tm)/.11)));
        }
        history.push([time,a,b]);
        if(history.length>10)history.shift();
      }
      c.globalCompositeOperation='lighter';
      for(let j=5;j>=1;j--){
        line(a,b,thick*(1+j*.55),rgba(rgb,(.171/(j+.43))*(fx?1:.4)));
      }
      c.globalCompositeOperation='source-over';
      line(a,b,thick*.85,rgba(rgb,.73));
      line(a,b,thick*.52,'#edffff');
      if(fx){
        halo(c,b[0],b[1],thick*2.8,thick*2.8,rgb,.29+.22*glow);
        if(glow>.13)star(c,b[0],b[1],thick*1.02,glow*.92);
      }
    });
    c.restore();
  }
}

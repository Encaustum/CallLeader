import {clapPhase,liftPhase} from './rhythm.js';
import {vec, clamp, lerp, smooth, pi, tau} from './geometry.js';
import {femur, shin, ankle, upper, lower} from './costume.js';

export const actions={
  ready:{name:'准备',icon:'sticks',note:'双手放松，跟着节拍倒数',unit:'拍',step:1},
  clap:{name:'拍手',icon:'clap',note:'跟着亮起的拍位在胸前合掌',unit:'次',step:2,off:1},
  backbeat:{name:'里打',icon:'backbeat',note:'站稳不跳，第 2、4 拍向斜上方挥出',unit:'次',step:2,off:1},
  jump:{name:'里跳',icon:'jump',note:'弱拍向上打，喊 Hai！可配合轻跳',unit:'次',step:2,off:1},
  swing:{name:'前挥',icon:'forward',note:'第 1、3 拍向前挥，弱拍收至额前',unit:'次',step:2},
  lift:{name:'上举',icon:'lift',note:'缓慢举到最高点，收回后再举',unit:'次',step:1},
  fast:{name:'快挥',icon:'fast',note:'每拍前挥一次，手腕放松',unit:'次',step:1},
  spin:{name:'风火轮',icon:'spin',note:'双棒横在头顶，前后交错绕圈',unit:'圈',step:2},
  hey:{name:'快挥＋里跳',icon:'jump',note:'喊到标记处时轻跳举棒',unit:'次',step:2},
  sway:{name:'雨刷',icon:'sway',note:'双手同向，左右各两拍',unit:'次',step:2},
  rest:{name:'收势',icon:'rest',note:'双手放低，跟着余音放松',unit:'拍',step:1}
};
export const DOWN=vec(0,-1);
const cos=Math.cos,sin=Math.sin;
const pulse=(v)=>.5+.5*cos(v*tau);
const mix=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,lerp(a[k],b[k],t)]));

function limb(start,end,pole,l1,l2,j1,j2){
  const d=end.clone().sub(start);
  const len=clamp(d.length(),Math.abs(l1-l2)+.04,l1+l2-.005);
  d.normalize();
  const h=(l1*l1-l2*l2+len*len)/(2*len);
  const w=Math.sqrt(Math.max(0,l1*l1-h*h));
  const mid=start.clone().addScaledVector(d,h)
    .addScaledVector(pole.addScaledVector(d,-pole.dot(d)).normalize(),w);
  const tip=start.clone().addScaledVector(d,len);
  j1.position.copy(start);j2.position.copy(mid);
  j1.quaternion.setFromUnitVectors(DOWN,mid.clone().sub(start).normalize());
  j2.quaternion.setFromUnitVectors(DOWN,tip.clone().sub(mid).normalize());
  return tip;
}

// Take-off and landing are calculated from music time. The contact frame is independent of rendering fps.
function jumpCurve(delta,step,height){
  const half=Math.min(.176,step*.256);
  const p=delta/half;
  const air=clamp(1-p*p);
  const recoil=Math.max(0,1-Math.abs((Math.abs(p)-1.54)/.72));
  const bend=.5-.5*cos(pi*recoil);
  return {air:air*height,bend:bend*5.4,raise:Math.sqrt(clamp(1-(p*.62)**2)),toe:clamp(1-((Math.abs(p)-1)*2.05)**2)};
}

function poseOf(cue,s,beat,hitTime,step,still,quiet){
  const key=cue.action;
  const cycle=sin(beat*pi/2),sway=sin(beat*pi/4+.5);
  const each=pulse(beat),slow=pulse(beat*.5);
  let x=17.4,y=37.8,z=21.8,rx=.19,rz=-.11*s,lean=.014,roll=0,
      open=0,twist=0,tilt=.02,smile=0,shift=0,bob=.62*slow,air=0,toe=0,bend=0,cheer=0,spin=0;
  if(key==='ready'){
    x=15.95+s*1.12; y=36.65+s*1.34+slow*1.29; z=21;
    rz=-s*.095;lean=-.026;tilt=-.052;roll=.021;bob=.35*slow;
  }else if(key==='clap'){
    const d=clapPhase(cue,beat);
    const wide=smooth(.055,.92,d);
    x=1.345+18.2*wide;y=36.1+1.4*wide;z=27.19-wide*3.42;
    rz=-s*.29*wide;rx=.10;open=1;lean=.06-.045*wide;bob=.93*wide;
    tilt=-.04;smile=.23*(1-wide);
  }else if(key==='backbeat'||key==='jump'){
    // The hands travel from the chest upwards on 2 and 4. The jump shares
    // this same arm path whether or not both feet leave the floor.
    const rise=1-slow,arc=sin(beat*pi);
    x=16.8+rise*5.2+arc*.84;
    y=32+rise*34+arc*1.9;
    z=24.3+rise*9.8+arc*3.3;
    rx=.13+rise*.36+arc*.21;rz=-s*(.095+.084*rise);
    tilt=.032*cycle;roll=-.021*cycle;lean=.041-.084*rise;
    shift=1.49*cycle;bob=rise*1.22;bend=1.5*slow;smile=.27*rise;
    if(key==='jump'){
      const j=jumpCurve((beat-1-2*Math.round((beat-1)/2))*step,step*2,9.37);
      air=quiet?0:j.air;toe=quiet?0:j.toe;
      bend+=j.bend*(quiet?.25:1);cheer=j.raise;
      smile=rise;bob*=1-j.raise;
    }
  }else if(key==='swing'||key==='fast'||key==='hey'){
    // Begin high with an upright penlight. At the beat, reach out in
    // front with the tip still pointing up, then recoil along a smaller arc.
    const rate=key==='swing'?.5:1;
    const wave=pulse(beat*rate),arc=sin(beat*rate*tau);
    const span=rate===1?.79:1;
    x=19.7+wave*2+arc*1.17;
    y=68+span*(7.6-14*wave-2.1*arc);
    z=29+span*(-11.6+22.2*wave-1.4*arc);
    rx=.035+.44*wave+.06*arc;rz=-s*(.1+.042*arc);
    roll=-.026*cycle;lean=-.024+wave*.095;
    tilt=-.032*cycle;shift=1.04*cycle;bob=1.28*(1-wave);
    if(key==='hey'){
      const j=jumpCurve(hitTime,step*2,12.1),h=j.raise;cheer=h;
      air=quiet?0:j.air;bend=j.bend*(quiet?.32:1);toe=quiet?0:j.toe;
      x=lerp(x,22.5,h);y=lerp(y,71.55,h);z=lerp(z,17.62,h);
      rx=lerp(rx,.09,h);rz=lerp(rz,-s*.18,h);
      lean-=h*.065;smile=h;tilt*=1-h;roll*=1-h;bob*=1-h;
    }
  }else if(key==='lift'){
    const rise=smooth(0,1,liftPhase(cue,beat));
    x=17+rise*4.48;y=31.4+rise*47.7;
    z=25.6+15.2*sin(pi*rise)-rise*6.3;
    rx=.21+.64*sin(pi*rise)+.11*rise;rz=-s*(.17-.055*rise);
    lean=.045-.095*rise;shift=1.22*sway;bob=.22+rise*1.06;
    tilt=.021*sway;smile=.28*rise;
  }else if(key==='sway'){
    const sl=17*cycle;
    x=18.6+sl*s;y=74.23+slow*1.5-s*sl*.19;z=12.4+1.6*slow;
    rx=.05;rz=-s*.132-sl*.024;
    lean=-.042;roll=-sl*.0061;tilt=sl*.004;shift=.24*sl;bob=slow*1.18;
  }else if(key==='spin'){
    // Facing the audience, both penlights lie along the shoulder line.
    // Seen end-on, their handles trace opposite points on a single wheel.
    const phi=pi*beat+(s===1?pi:0);
    x=17.7+.62*sin(phi);y=87.9+5.45*cos(phi);z=3.8+7.65*sin(phi);
    rx=.023*sin(phi);rz=s*pi*.5;
    lean=-.019;roll=0;twist=.019*cycle;tilt=.021*cycle;
    shift=.71*cycle;bob=.55*each;smile=.28;spin=1;
  }else if(key==='rest'){
    x=20.08; y=.38+slow; z=10.85;rx=1.23;rz=-s*.37;
    lean=.042;tilt=.056;bob=.36*slow;
  }
  if(still)bob*=.2;
  return {x,y,z,rx,rz,lean,roll,twist,tilt,shift,bob,open,air,bend,smile,toe,cheer,spin};
}
function hitDistance(hits,time){
  let near=5;
  if(hits)for(let h of hits){const d=time-h;if(Math.abs(d)<Math.abs(near))near=d}
  return near;
}
export function sampleMotion(frame){
  const {time,beat,step,cue,prev,next,quiet=false,still=false}=frame;
  const at=(which,s)=>poseOf(which,s,beat,hitDistance(which.hits,time),step,still,quiet);
  return [-1,1].map(s=>{
    let p=at(cue,s);
    const lead=clamp(step*.68,.145,.35);
    if(prev&&time<cue.at+lead*.36)p=mix(at(prev,s),p,smooth(cue.at-lead,cue.at+lead*.36,time));
    if(next&&time>next.at-lead)p=mix(p,at(next,s),smooth(next.at-lead,next.at+lead*.36,time));
    const event=next?.launch&&next.at-time<step*1.4?next:cue.launch?cue:null;
    if(event){
      const j=jumpCurve(time-event.at,step*2,11.1),h=j.raise;
      p.air=Math.max(p.air,quiet?0:j.air);p.toe=Math.max(p.toe,quiet?0:j.toe);
      p.bend=Math.max(p.bend,quiet?.32*j.bend:j.bend);
      p.cheer=Math.max(p.cheer,h);p.smile=Math.max(p.smile,h);
      p.x=lerp(p.x,23,h);p.y=lerp(p.y,71.3,h);p.z=lerp(p.z,17,h);
      p.rz=lerp(p.rz,-s*.2,h);p.rx=lerp(p.rx,.08,h);p.lean*=1-h;
    }
    if(p.spin>0&&p.spin<1){
      // Travel around the face, with the handles outside the temples. This
      // also gives the launch pose room to straighten before the first turn.
      const arc=4*p.spin*(1-p.spin);
      p.z+=10.2*arc;p.x+=3.3*arc;
      p.y+=6.8*arc;
    }
    return p;
  });
}
export function animateCharacter(rig,frame){
  const {time,beat,step,cue,clock=time,still=false}=frame;
  const {actor,torso,hip,neck,face,legs,arms}=rig;
  const poses=sampleMotion(frame),p=poses[0];
  const breath=.22*sin(clock*2.42),sway=.4*sin(clock*1.78);
  const lift=p.air, height=81.34+p.bob*.86+lift-p.bend+p.toe*1.68;
  const base=vec(p.shift+sway,height,-1.94-p.bend*.63);
  hip.position.copy(base);hip.rotation.set(p.lean*.85+p.bend*.019,p.twist*.76+.018*sin(clock*1.3),p.roll*.85-.006*sway);
  torso.position.copy(base);torso.position.y+=breath;
  torso.rotation.set(p.lean+p.bend*.023+breath*.017,p.twist+.018*sin(clock*1.3),p.roll-.006*sway,'ZXY');
  const turn=Math.sin(clock*1.62);
  neck.rotation.set(-p.lean*.74-p.bend*.015+.034*sin(beat*pi-.44)+.008*turn,-p.twist*.77+.046*sin(clock*1.31),p.tilt-p.roll*.37+.015*turn,'XYZ');
  face.cap.rotation.x=.009*sin(beat*pi+.81)+p.bend*.002;
  face.locks.forEach((o,i)=>{
    o.rotation.x=.017*sin(beat*pi-.45)+p.bend*.0035;
    o.rotation.z=(i*2-1)*(.011*sin(beat*pi-.35)+.019*p.cheer)+.13*p.roll;
  });
  let blink=0;
  for(const period of [3.07,6.9,7.26,11.43,16.9]){
    const d=Math.abs((clock+17.81)%17.81-period);
    blink=Math.max(blink,1-smooth(.019,.105,d));
  }
  const distance=hitDistance(cue.hits,time);
  const hai=cue.action==='jump'&&!cue.sing&&!cue.hits?.length;
  const call=hai?Math.abs(beat-1-2*Math.round((beat-1)/2))<.33:distance>-.079&&distance<.248;
  const mouth=call&&hai?.91:call?.8+.18*cos((distance-.045)*16):cue.sing?.39+.28*pulse(beat*.5)+.105*cos(time*13):cue.action==='ready'?.26:.03+.56*p.smile;
  face.expression(call?0:blink,mouth,call?'call':cue.sing||p.smile>.12||cue.action==='clap'?'soft':'calm');
  for(const leg of legs){
    const {s,thigh,calf,foot}=leg;
    const start=vec(7.44*s,0,0).applyQuaternion(hip.quaternion).add(hip.position);
    const footLift=lift*(1+s*.14)+p.toe*2.27;
    const goal=vec(s*(8.92+lift*.091),ankle+footLift,.64-s*.61-lift*(.39-s*.21));
    const pole=vec(-s*.21,0,1);
    const tip=limb(start,goal,pole,femur,shin,thigh,calf);
    foot.position.copy(tip);foot.rotation.set(.152*p.toe+lift*.024,s*.141,s*.014*lift);
  }
  arms.forEach(({s,sleeve,fore,hand,fist,open,stick},i)=>{
    const v=poses[i];
    const shoulder=vec(12.31*s,41.78+.69*v.cheer+3.45*v.spin,0).applyQuaternion(torso.quaternion).add(torso.position);
    const target=vec(s*v.x,v.y,v.z).applyQuaternion(torso.quaternion).add(torso.position);
    const raised=smooth(41,73,v.y);
    const pole=vec(s*(.64+.63*raised),-1,-.4-.1*raised).applyQuaternion(torso.quaternion);
    const tip=limb(shoulder,target,pole,upper,lower+3.04,sleeve,fore);
    hand.position.copy(tip);hand.rotation.set(v.rx,0,v.rz,'ZXY');
    hand.quaternion.premultiply(torso.quaternion);
    open.visible=v.open>.5;fist.visible=!open.visible;stick.visible=fist.visible&&!cue.fist;
    // The handles hang clear of the palm while clapping.
    if(open.visible&&frame.keepSticks){
      stick.visible=true;stick.position.set(1.91*s,-5.24,-3.97);
      stick.rotation.set(.28,0,s*(pi+.23));stick.scale.setScalar(.91);
    } else {
      stick.position.set(0,0,.33);stick.rotation.set(0,0,0);stick.scale.setScalar(1);
    }
  });
  return {lift,cheer:p.cheer,call,blink,mouth,height};
}

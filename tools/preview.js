import * as T from 'three';
import {makeCharacter} from '../src/costume.js';
import {animateCharacter} from '../src/motion.js';
const stage=new T.Scene(),camera=new T.OrthographicCamera(-95,95,95,-95,1,550);
const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
r.setSize(800,800);document.body.append(r.domElement);
const model=makeCharacter(); stage.add(model.actor);
window.model=model;
camera.position.set(0,89,270);
window.turn=(ang=0,action='ready',beat=0,zoom=false)=>{
  model.actor.rotation.y=ang;
  const step=60/182,time=beat*step;
  const state=animateCharacter(model,{beat,step,time,cue:{action,hits:[1,3,5,9,11,17,19].map(v=>step*v)},keepSticks:true});
  const raise=action==='lift'||action==='hey'||action==='jump'||action==='sway';
  camera.zoom=zoom?1.86:raise?.892:1.085;
  camera.position.y=zoom?121:raise?100:83;
  if(zoom===2){
    const c=new T.Vector3();
    model.actor.updateWorldMatrix(true,true);model.face.head.getWorldPosition(c);
    camera.position.y=c.y;camera.position.x=c.x;camera.zoom=5.04;
  }else camera.position.x=0;
  camera.updateProjectionMatrix();
  r.render(stage,camera);
  return [r.info.render.calls,r.info.render.triangles,state.lift,model.legs.map(l=>+l.foot.position.y.toFixed(3))];
};
window.showPortrait=(count=3)=>{
 const parts=count===2?[[0,'ready',.3],[0,'hey',1]]:[[.59,'rest',.42],[-.02,'ready',.3],[-.13,'hey',1]];
 r.setSize(440*parts.length,510);
 document.body.style.background='linear-gradient(165deg,#132a50,#1f5886 62%,#12375b)';
 r.setScissorTest(true);
 parts.forEach(([angle,act,b],idx)=>{
   r.setViewport(440*idx,0,440,510);r.setScissor(440*idx,0,440,510);
   model.actor.rotation.y=angle;animateCharacter(model,{beat:b,step:60/182,time:b*60/182,cue:{action:act,hits:[60/182]}});
   model.actor.updateWorldMatrix(true,true);
   const v=new T.Vector3();model.face.head.getWorldPosition(v);
   camera.position.set(v.x,v.y-4.6,270);camera.zoom=1;
   camera.left=-18.7;camera.right=18.7;camera.top=21.675;camera.bottom=-21.675;camera.updateProjectionMatrix();
   r.render(stage,camera);
 });
};
window.turn()

import * as T from 'three';
import {GLTFExporter} from '../.work/packages/three/examples/jsm/exporters/GLTFExporter.js';
import {GLTFLoader} from '../.work/packages/three/examples/jsm/loaders/GLTFLoader.js';
import {mergeGeometries} from '../.work/packages/three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeCharacter} from '../src/costume.js';
import {animateCharacter,actions} from '../src/motion.js';
import {clamp,smooth,tau} from '../src/geometry.js';

const step=60/182,keys=['ready','clap','jump','swing','lift','fast','spin','hey','sway','backbeat','rest','hey-still','jump-still'];
const stops=[1,3,5,9,11,17,19].map(n=>n*step);
const colour=new T.Color(),normal=new T.Vector3(),light=new T.Vector3(-.35,.68,.72).normalize();
const one=new T.MeshBasicMaterial({vertexColors:true,name:'Paint'}),two=one.clone();
two.side=T.DoubleSide;two.name='Paint_double';
const ink=new T.MeshBasicMaterial({color:'#302840',name:'Outline'});
function fixNormals(g){
  const n=g.attributes.normal;
  for(let j=0;j<n.count;j++){
    normal.fromBufferAttribute(n,j);
    if(normal.lengthSq()<.00001)normal.set(0,1,0);
    else normal.normalize();
    n.setXYZ(j,normal.x,normal.y,normal.z);
  }
}
// Light the base colours once for viewers without the live toon shader.
function surface(o){
  const g=o.geometry.clone(),n=g.attributes.normal,c=g.attributes.color;
  const rot=new T.Matrix3().getNormalMatrix(o.matrixWorld);
  g.deleteAttribute('uv');fixNormals(g);
  for(let i=0;i<n.count;i++){
    normal.fromBufferAttribute(n,i).applyMatrix3(rot).normalize();
    const x=normal.dot(light),q=smooth(-.21,.055,x),k=smooth(.38,1,x);
    colour.fromBufferAttribute(c,i);
    c.setXYZ(i,clamp(colour.r*(.64+.30*q+.11*k)),clamp(colour.g*(.61+.32*q+.095*k)),clamp(colour.b*(.73+.24*q+.085*k)));
  }
  return g;
}
// Conventionally wound, slightly expanded, front-culled geometry travels with each part.
function lines(o){
  const g=o.geometry.clone(),p=g.attributes.position,n=g.attributes.normal;
  const r=Number(o.material.customProgramCacheKey());
  g.deleteAttribute('color');g.deleteAttribute('uv');fixNormals(g);
  for(let j=0;j<n.count;j++){
    normal.fromBufferAttribute(n,j);
    if(Number.isFinite(r)){
      p.setXYZ(j,p.getX(j)+normal.x*r,p.getY(j)+normal.y*r,p.getZ(j)+normal.z*r);
    }else p.setXYZ(j,p.getX(j)*1.009,p.getY(j)*1.009,p.getZ(j)*1.009);
    n.setXYZ(j,-normal.x,-normal.y,-normal.z);
  }
  const a=g.index.array;
  for(let j=0;j<a.length;j+=3)[a[j],a[j+1]]=[a[j+1],a[j]];
  return g;
}
function mergePaint(groups){
  for(const o of groups){
    const list=[[],[],[]];
    for(const m of o.children.slice()){
      if(!m.isMesh)continue;
      if(m.material.userData.ink)list[2].push(lines(m));
      else if(m.material.userData.paint)list[m.material.side===T.DoubleSide?1:0].push(surface(m));
      else continue;
      m.removeFromParent();
    }
    list.forEach((a,k)=>{
      if(!a.length)return;
      const mat=[one,two,ink][k],mesh=new T.Mesh(mergeGeometries(a,false),mat);
      mesh.name=o.name+'_'+mat.name;o.add(mesh);
    });
  }
}

function characters(){
  const model=makeCharacter();
  const root=new T.Scene(),actor=model.actor;
  root.name='CallLeader';root.add(actor);actor.scale.setScalar(.01);
  const face=model.face.head.getObjectByName('Face'),expression=model.face.expression;
  const poses=[
    ['Calm',0,0,'calm'],['Prepare',0,.25,'calm'],['Smile',0,.13,'soft'],
    ['Hey',0,.88,'call'],['Blink',1,0,'calm']
  ].map(([label,blink,mouth,kind])=>{
    expression(blink,mouth,kind);
    const canvas=document.createElement('canvas'),src=face.material.map.image;
    canvas.width=src.width;canvas.height=src.height;canvas.getContext('2d').drawImage(src,0,0);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.name='Expression_'+label;
    const out=new T.Mesh(face.geometry,new T.MeshBasicMaterial({map,name:'Face_'+label}));
    out.name='Expression_'+label;face.parent.add(out);return out;
  });
  face.removeFromParent();model.face.expression=()=>{};
  const groups=[];actor.traverse(o=>{if(o.isGroup&&o!==actor)groups.push(o)});
  const devices=[...poses,...model.arms.flatMap(a=>[a.open,a.fist])];
  const shot=(key,phase)=>{
    const [action,variant]=key.split('-'),n=action==='hey'?24:8;
    const beat=n*phase,time=beat*step;
    const clock=1.34+1.30*Math.sin(tau*phase*n/8);
    const values=animateCharacter(model,{time,step,beat,clock,cue:{action,hits:action==='hey'?stops:[]},keepSticks:true,quiet:!!variant});
    for(const {fist,open}of model.arms){
      for(const o of [fist,open]){o.scale.setScalar(o.visible?1:.00001);o.visible=true}
    }
    const closed=phase>.66&&phase<.71;
    const expr=values.call?3:closed?4:action==='ready'?1:values.cheer>.1||action==='clap'?2:0;
    poses.forEach((o,j)=>o.scale.setScalar(expr===j?1:.00001));
  };
  shot('ready',0);root.updateMatrixWorld(true);
  mergePaint([actor,...groups]);
  const animated=[...groups,...poses],animations=[];
  for(const key of keys){
    const duration=step*(key.startsWith('hey')?24:8),frames=Math.round(duration/step)*12;
    const tracks=[],time=Array.from({length:frames+1},(_,i)=>duration*i/frames);
    const channels=animated.flatMap(o=>['position','quaternion','scale'].map(t=>({o,t,data:[]})));
    for(let j=0;j<=frames;j++){
      shot(key,j===frames?0:j/frames);
      for(const {o,t,data}of channels){
        const v=o[t].toArray();
        if(t==='quaternion'&&data.length&&v.reduce((a,x,i)=>a+x*data[data.length-4+i],0)<0)
          for(let k=0;k<4;k++)v[k]*=-1;
        data.push(...v);
      }
    }
    // Constant shape switches are intentional. The bind pose holds two light sticks.
    shot('ready',0);
    for(const {o,t,data}of channels){
      const ref=o[t].toArray(),w=ref.length,stable=data.every((x,i)=>Math.abs(x-data[i%w])<.000001);
      if(stable&&ref.every((x,i)=>Math.abs(x-data[i])<.000001))continue;
      const C=t==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
      const values=stable?[...data.slice(0,w),...data.slice(0,w)]:data;
      const switchMode=t==='scale'&&devices.includes(o);
      const track=new C(o.uuid+'.'+t,stable?[0,duration]:time,values,switchMode?T.InterpolateDiscrete:T.InterpolateLinear);
      tracks.push(track.optimize());
    }
    animations.push(new T.AnimationClip(key,duration,tracks));
  }
  shot('ready',0);
  root.updateMatrixWorld(true);return {root,animations};
}

window.exportModel=async()=>{
  const {root,animations}=characters();
  const bits=await new GLTFExporter().parseAsync(root,{binary:true,animations,onlyVisible:false,trs:true});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([bits],{type:'model/gltf-binary'}));
  a.download='Tomori_CallLeader.glb';document.body.append(a);a.click();a.remove();
  return bits.byteLength;
};
window.loadBack=async()=>{
  const bytes=await document.querySelector('input').files[0].arrayBuffer();
  const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'');
  let meshCount=0,triangles=0;
  scene.traverse(o=>{
    if(o.isMesh){
      meshCount++;triangles+=o.geometry.index.count/3;
      for(const a of Object.values(o.geometry.attributes))if(!a.array.every(Number.isFinite))throw Error('Invalid geometry');
    }
  });
  const rig=scene.getObjectByName('Tomori');
  const checks=[];
  const mix=new T.AnimationMixer(scene);
  for(const clip of animations){
    let worst=0;
    for(const tr of clip.tracks){
      const data=tr.values,w=tr.getValueSize(),a=data.slice(0,w),b=data.slice(-w);
      let dot=0;for(let j=0;j<w;j++)dot+=a[j]*b[j];
      if(tr.name.endsWith('.quaternion')&&dot<0)for(let j=0;j<w;j++)b[j]*=-1;
      for(let j=0;j<w;j++)worst=Math.max(worst,Math.abs(a[j]-b[j]));
      if(!Number.isFinite(worst)||!data.every(Number.isFinite))throw Error('Broken channel');
    }
    const take=mix.clipAction(clip);take.play();mix.setTime(step);
    const jump=scene.getObjectByName('Hips').position.y;
    const mouth=scene.getObjectByName('Expression_Hey').scale.x;
    const palms=scene.getObjectByName('Palm1').scale.x;
    if(worst>.001)throw Error('Loop mismatch '+clip.name);
    if(clip.name==='hey'&&(mouth<.99||jump<88))throw Error('Missing cheer');
    if(clip.name==='clap'&&palms<.99)throw Error('Missing open hands');
    checks.push([clip.name,clip.tracks.length,+clip.duration.toFixed(3),+worst.toFixed(5),+jump.toFixed(2)]);
    take.stop();
  }
  if(keys.length!==checks.length)throw Error('Missing clips');
  const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  r.setSize(1500,660);r.setScissorTest(true);document.body.append(r.domElement);
  const cam=new T.OrthographicCamera(-.585,.585,1.031,-1.031,.1,15);
  cam.position.set(0,.895,4);cam.lookAt(0,.895,0);
  const stages=[['ready',0,0],['rest',Math.PI,.6],['clap',-.47,1],['hey',-.12,1]];
  stages.forEach(([type,ang,b],i)=>{
    const take=mix.clipAction(animations.find(c=>c.name===type));take.play();mix.setTime(step*b);
    rig.rotation.y=ang;r.setViewport(i*375,0,375,660);r.setScissor(i*375,0,375,660);r.render(scene,cam);take.stop();
  });
  return {meshCount,triangles,checks};
};

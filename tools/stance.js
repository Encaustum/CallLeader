import * as T from 'three';
import {makeCharacter} from '../src/costume.js';
import {animateCharacter} from '../src/motion.js';
const scene=new T.Scene(),model=makeCharacter(),renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(480,600);scene.add(model.actor);
const cam=new T.OrthographicCamera(-84,84,105,-105,1,800);
cam.position.set(0,98,360);const canvas=document.createElement('canvas');
canvas.width=1100;canvas.height=1708;document.body.append(canvas);
const c=canvas.getContext('2d');c.fillStyle='#0b162b';c.fillRect(0,0,1100,1708);
const samples=[
 ['里打','backbeat',[0,.5,1,1.5],['收','上打','打出','收回']],
 ['里跳','jump',[0,.5,1,1.5],['收','起跳','Hai!','落地']],
 ['前挥','swing',[1,1.5,2,2.5],['收','向前','挥出','回收']],
 ['快挥','fast',[.5,.75,1,1.25],['收','向前','挥出','回收']],
 ['上举','lift',[0,1,2,3],['收棒','抬手','上举','到顶']],
 ['风火轮','spin',[0,.5,1,1.5],['左高','左前','右高','右前']],
 ['拍手','clap',[0,.5,1,1.5],['开','合','拍','分开']]
];
for(const [i,[name,action,beats,tips]]of samples.entries()){
 const y=i*244;
 c.fillStyle=i%2===0?'#0e2039':'#0d1b31';c.fillRect(0,y,1100,244);
 c.font='bold 25px Microsoft YaHei';c.fillStyle='#8dfff0';c.fillText(name,28,y+107);
 c.font='15px Microsoft YaHei';c.fillStyle='#b4c8dc';c.fillText(['弱拍向上','弱拍发声','强拍向前','每拍向前','四拍一次','头顶横转','隔拍示例'][i],28,y+137);
 for(const [j,b] of beats.entries()){
   for(const [k,angle] of [-1.43,-.1].entries()){
    model.actor.rotation.y=angle;
    const step=60/182;
    animateCharacter(model,{step,beat:b,time:b*step,cue:{action,hits:[]},keepSticks:true});
    renderer.render(scene,cam);
    c.drawImage(renderer.domElement,88+j*239+102*k,y+1,168,210);
   }
   c.textAlign='center';c.fillStyle='#d6edff';c.font='15px Microsoft YaHei';
   c.fillText('第 '+(b+1)+' 拍  ·  '+tips[j],222+j*239,y+229);c.textAlign='start';
 }
}
// Sample one full turn for clearance between the light sleeves and the hair.
let low=Infinity,apart=Infinity,tilt=0;
for(let j=0;j<96;j++){
  const beat=j/48,step=60/182;
  model.actor.rotation.y=0;
  animateCharacter(model,{beat,time:beat*step,step,cue:{action:'spin',hits:[]}});
  model.actor.updateMatrixWorld(true);
  const top=new T.Box3().setFromObject(model.face.head,true).max.y;
  const samples=model.arms.map(({stick})=>{
    const ends=[5,24.5].map(y=>new T.Vector3(0,y,0).applyMatrix4(stick.matrixWorld));
    low=Math.min(low,Math.min(...ends.map(x=>x.y))-2-top);
    tilt=Math.max(tilt,Math.abs(ends[0].y-ends[1].y));
    return Array.from({length:24},(_,k)=>ends[0].clone().lerp(ends[1],k/23));
  });
  for(const u of samples[0])for(const v of samples[1])apart=Math.min(apart,u.distanceTo(v)-4);
}
console.log('Windmill 96 phases',JSON.stringify({low,apart,tilt}));
window.checkSpin={low,apart,tilt};

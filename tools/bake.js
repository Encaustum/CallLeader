import * as T from 'three';
import {makeCharacter} from '../src/costume.js';
import {animateCharacter} from '../src/motion.js';
import {frames,columns,width,height,units,center,banks,sample} from '../src/poses.js';
const scene=new T.Scene(),model=makeCharacter(),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
scene.add(model.actor);r.setSize(width,height);
const dx=units*.5*width/height;
const cam=new T.OrthographicCamera(-dx,dx,units/2,-units/2,1,730);
cam.position.set(0,center+21.4,344);cam.lookAt(0,center,0);cam.updateProjectionMatrix();
const sheet=document.createElement('canvas');sheet.width=columns*width;sheet.height=frames*height/columns;
const ctx=sheet.getContext('2d',{willReadFrequently:true});
window.banks=banks;
window.bake=key=>{
 ctx.clearRect(0,0,sheet.width,sheet.height);
 for(let i=0;i<frames;i++){
   animateCharacter(model,sample(key,i));r.render(scene,cam);
   ctx.drawImage(r.domElement,i%columns*width,Math.floor(i/columns)*height);
 }
 const pixels=ctx.getImageData(0,0,sheet.width,sheet.height).data;
 let count=0,clipped=0;
 for(let i=3;i<pixels.length;i+=4){
   if(pixels[i]<90)continue;
   count++;
   const k=i>>2,x=k%width,y=Math.floor(k/sheet.width)%height;
   if(x<1||x>=width-1||y<1||y>=height-1)clipped++;
 }
 return {src:sheet.toDataURL('image/webp',.93).split(',')[1],count,clipped};
};

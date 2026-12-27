import * as T from 'three';
import {group,Sculpt,grid,skinDepth,ringShape,clamp,smooth,lerp,tau} from './geometry.js';

const skin='#ffebe2';
const headRows=[
 [-14.74,.01,.03,0,6.9,0,1],[-14.56,.76,1.15,0,6.33,0,.94],
 [-14.04,2.09,4.13,0,3.64,0,.89],[-13.35,3.64,6.12,0,2.18,0,.9],
 [-12.31,5.43,7.78,0,1.39,0,.93],[-11.1,7.15,8.63,0,1.1,0,.88],
 [-9.73,8.42,9.85,0,.39,0,.87],[-8.34,9.17,10.47,0,.25,0,.84],
 [-6.76,9.83,10.92,0,.12,0,.82],[-4.5,10.53,11.07,0,.02,0,.79],
 [-1.88,10.8,11.1,0,.07,0,.82],[.24,11.17,11.13,0,.11,0,.89],
 [3.81,11.51,11.13,0,.1,0,.93],[6.95,11.02,10.49,0,0,0,.95],
 [9.52,9.34,8.76,0,0,0,1],[11.78,6.09,6.53,0,0,0,1],[13.54,.1,.1,0,0,0,1]
];

// Portrait features are drawn into the UVs of the head, with a separate expression for the short shouts.
function drawFace(canvas,blink,mouth,mood){
  const c=canvas.getContext('2d'),d=canvas.width/32;
  c.setTransform(d*.164,0,0,d*.164,canvas.width*.5,canvas.height*.5);
  c.fillStyle=skin;c.fillRect(-105,-105,210,210);
  function shape(path,col){c.fillStyle=col;c.fill(new Path2D(path))}
  function stroke(path,col,l=1){
    c.strokeStyle=col;c.lineWidth=l;c.lineJoin=c.lineCap='round';c.stroke(new Path2D(path));
  }
  function dot(x,y,w,h,col,angle=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
  }
  const determined=mood==='call',warm=mood==='soft';
  const fade=c.createLinearGradient(0,-27,0,21);
  fade.addColorStop(0,'#d493918c');fade.addColorStop(.48,'#efa69332');fade.addColorStop(1,'#ffd2c400');
  c.fillStyle=fade;c.fillRect(-70,-29,140,54);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    c.save();c.translate(38.3,38.2);c.scale(1,.62);c.rotate(.035);
    const blush=c.createRadialGradient(0,0,4,0,0,21);
    blush.addColorStop(0,determined?'#f4888776':'#fc938d52');
    blush.addColorStop(.65,'#ffada244');blush.addColorStop(1,'#ef957800');
    dot(0,0,21,21,blush);c.restore();
    for(let k=0;k<5;k++)stroke(`M${30.3+3.28*k} ${39.6+1.7*Math.sin(k*.8)} l2.9 -5.2`,'#e6898364',.76);
    dot(44.5,34.8,1.8,.89,'#fff7e9aa',-.12);
    // Convey concentration through the brow angle instead of closing the eyes on every beat.
    if(determined){
      shape('M9 -9 C18 -8 30 -16 42 -14 Q33 -14 19 -8 Q10 -4 9 -9Z','#61434a');
    }else{
      shape(warm?'M10 -14 Q24 -20 43 -10 Q29 -16.6 12 -11.3Z':
       'M10 -19 C16 -18 20 -17 31 -15 Q38 -14.5 45 -11 Q31 -14.5 21 -14 Q10 -15 10 -19Z','#6e4f56');
    }
    c.save();c.translate(0,2.25);
    if(blink>.8){
      shape(warm?'M12 23 Q27 4 47 19 L51 15 L50 21 L54 22 Q34 14 12 23Z':'M12 19 Q26 28 48 17 L51 14 L50 18 L55 18 Q39 31 20 24Z','#463244');
      stroke('M42 23l5 3M45 22l6 2','#582d41',.93);
    }else{
      c.translate(0,19.8*blink);c.scale(1,1-blink*.84);
      if(determined){c.translate(1,-1.15);c.rotate(-.028)}
      const sclera='M12 18.6 C17 6.6 26.7 1.1 38.7 6.3 Q45.2 8.1 49.1 15.4 Q47.8 21.9 41.3 26.6 C34 29.9 22 29.9 16.6 25.3 Q13.2 22.2 12 18.6Z';
      shape(sclera,'#fffefc');c.save();c.clip(new Path2D(sclera));
      const ix=29.56-sign*.39,iy=17.58;
      dot(ix,iy,12.18,12.33,'#5f384a');
      const iris=c.createLinearGradient(0,5,0,30);
      iris.addColorStop(0,'#4c3448');iris.addColorStop(.23,'#775362');
      iris.addColorStop(.5,'#c98279');iris.addColorStop(.72,'#eaa58e');iris.addColorStop(1,'#ffebc6');
      dot(ix,iy,11.47,11.83,iris);
      dot(ix,iy-1.18,4.8,7.28,'#733e4a');
      dot(ix,iy-1.62,3.86,5.73,'#582e3d');
      dot(ix,iy+3.33,1.9,1.69,'#b26161');
      stroke(`M${ix-9.6} 20.3q1.1 6.3 6.2 7.1m7-.4q4.6-1.8 5.1-6`,'#ffe1a9',1.16);
      for(const a of [-1,1]){
        dot(ix+7*a,iy+4.13,1.57,2.4,'#ffc180',.53*a);
        dot(ix+3.3*a,iy+7,.64,1.6,'#ffedc4',.25*a);
      }
      shape('M9 2H51V16Q27 8 10 19Z','#78597642');
      dot(ix-4.2*sign,iy-5.92,3.14,3.42,'#fff',.4);
      dot(ix-7.6*sign,iy-2.28,1.35,1.25,'#fff');
      dot(ix+6.49*sign,iy+1.6,1.66,1.52,'#fffce9');
      dot(ix+1.48*sign,iy+7.65,3.19,1.66,'#fffbdc',-.21*sign);
      c.restore();
      shape('M11.1 19.3 C13.1 10.1 20.1 3.5 28.42 2.33 Q35.6 1.35 41.7 4.62 L43.5 2.35 L44.18 6.1 L50.44 5.4 L48.69 9.14 L53.5 9.99 L50.7 12.6 Q51.4 19 45.2 23.4 Q47.3 17.84 44.95 13.49 C39.3 3.68 20.1 2.26 11.1 19.3Z','#3f2d42');
      stroke('M14.3 8.08 Q25.3 -4.4 40.3 1.97','#9b6c6b',1.04);
      stroke('M40.8 6.56 Q47.2 7.5 50.3 1.53 M45.8 9.2Q52 10 53.9 6.4','#433041',1.2);
      stroke('M15.9 24.7q2.4 3.2 9.1 3.64m9.63-.08q5.8-.25 8.62-3.35','#9c5a5f',.96);
      stroke('M42.8 25.6l2.31 1m-5.75.69 1.1 1.41','#603940',.85);
    }
    c.restore();c.restore();
  }
  dot(-.03,34.95,1.31,1.97,'#dea19390');dot(-.43,33.62,1.08,1.38,'#fff8ec');
  stroke('M-.72 36.3l.91 1.48','#9a635f',.92);
  if(mouth<.084){
    stroke(warm?'M-6.8 60.3Q0 63.9 6.94 60.3':'M-5.4 61.48Q-1 60.16 1.1 60.88M2.35 61.03l2.24 .19','#8a5559',1.1);
  }else{
    c.save();c.translate(0,61.4);c.scale(.72+mouth*.29,mouth*.88+.17);
    const path=determined?'M-8.32 1.4Q-8.34-7.52-2.7-8.16L2.2-8.16Q7.68-7.8 8.01 .83Q8.3 8.44 0 8.44Q-7.6 8.64-8.32 1.4Z':
      'M-7.24 .88Q-7.24-4.64-1-4.72Q6.82-4.91 6.82 .08Q6.82 5.2 .06 5.2Q-7.24 5.2-7.24 .88Z';
    shape(path,'#8b424f');stroke(path,'#62394a',1.26);
    c.clip(new Path2D(path));
    dot(0,7.81,8.76,8.86,'#ed9192');dot(.07,6.24,4.27,2.39,'#ffa9a0');
    if(determined)shape('M-6.6-8Q0-9.69 6.62-8L6.37-6.34Q0-7-6.58-6.34Z','#fffcef');
    c.restore();
  }
}

function face(parent){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=896;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;map.generateMipmaps=true;
  const geo=ringShape(headRows,64);
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    uv.setXY(i,.5+x/32,.5+y/32);
    if(z>5)position.setZ(i,z+.31*Math.exp(-(x*x*.76+(y+7.43)**2*.58)));
  }
  const mat=new T.MeshBasicMaterial({map});
  mat.onBeforeCompile=s=>{
    s.vertexShader="varying vec3 vN;\n"+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvN=normalMatrix*normal;');
    s.fragmentShader="varying vec3 vN;\n"+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=normalize(vN);
      float l=smoothstep(-.33,.12,n.z*.7+n.y*.77-n.x*.32);
      outgoingLight*=mix(vec3(.85,.63,.67),vec3(1.),l);
      #include <opaque_fragment>`);
  };
  const face=new T.Mesh(geo,mat);face.name='Face';parent.add(face);
  const outline=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#4c3043',side:T.BackSide}));
  outline.scale.setScalar(1.009);outline.name='line';outline.material.userData.ink=true;parent.add(outline);
  let cache='';
  return (blink=0,mouth=0,smile="calm")=>{
    const val=[Math.round(blink*4)/4,Math.round(mouth*8)/8,smile];
    if(cache===val.join())return;
    cache=val.join();drawFace(canvas,...val);map.needsUpdate=true;
  };
}

const hair='#766e91',hairDeep='#4e486d',hairDark='#534971',hairLit='#867da0';
const hairRows=[
  [-12.76,5.18,7.76,0,-2.1,1.44,1],[-10.26,9.93,10.95,0,-1.65,1.44,.99],
  [-7.8,12.58,12.93,0,-1.56,1.32,.97],[-4.5,13.56,13.7,0,-1.1,1.21,.95],
  [-1.3,13.72,13.76,0,-.62,1.01,.94],[1.02,13.52,13.31,0,-.43,.89,.93],
  [3,13.15,12.95,0,-.34,.56,.94],[4.5,13.01,12.7,0,-.25,.37,.96],
  [5.98,12.74,12.54,0,-.29,.08,.98],[7.46,12.26,11.93,0,-.31,0,.99],
  [8.9,11.58,11.3,0,-.37,0,1],[10.67,10.41,10.22,0,-.43,0,1],
  [12.54,8.63,8.64,0,-.46,0,1],[14.12,6.36,6.58,0,-.47,0,1],
  [15.04,4.2,4.16,0,-.48,0,1],[15.58,2.21,2.34,0,-.48,0,1],[15.69,.008,.008,0,-.44,0,1]
];
const cat=(a,b,c,d,t)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
function curve(rows,t){
  const k=clamp(t)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(k));
  const v=(ii,l)=>rows[clamp(ii,0,rows.length-1)][l]||0;
  return Array.from({length:6},(_,j)=>cat(v(i-1,j),v(i,j),v(i+1,j),v(i+2,j),k-i));
}
function lock(b,rows,col,stroke=.062,details=0){
  const res=(rows.length-1)*(details?5:3),n=details?16:12;
  const low=new T.Color(hairDeep);
  function position(u,t){
    const [x,y,z,w,d,angle]=curve(rows,t);
    const phi=u*tau,dx=Math.max(.012,w)*Math.sin(phi),dz=Math.max(.015,d)*Math.cos(phi);
    return [x+dx*Math.cos(angle)+dz*Math.sin(angle),y,z+dz*Math.cos(angle)-dx*Math.sin(angle)];
  }
  const geo=grid(n,res,(u,v)=>position(u,1-v),true);
  const colors=[];
  for(let j=0;j<=res;j++)for(let i=0;i<n;i++){
    const phi=i/n*tau;
    const k=1-j/res;
    const f=(1-Math.cos(phi))*.26+.78*smooth(details===2?.43:.49,1,k);
    const c=new T.Color(col).lerp(low,clamp(f,0,.86));
    const accent=smooth(.1,.48,k)*(1-smooth(.5,.76,k))*.19;
    c.lerp(new T.Color('#afa2bf'),accent);
    colors.push(c);
  }
  geo.userData.tint=colors;
  b.add(geo,col,stroke);
  if(details){
    const lane=(u1,u2,t0,t1,w,c,flip=false)=>{
      const g=grid(2,14,(u,v)=>{
        const k=(lerp(u2,u1,v)+(u-.5)*Math.sin(v*Math.PI)**.62*w)*(flip?-1:1);
        const pt=position(k,lerp(t1,t0,v));
        const angle=curve(rows,lerp(t1,t0,v))[5]+k*tau;
        pt[0]+=.033*Math.sin(angle);pt[2]+=.034*Math.cos(angle);
        return pt;
      });
      b.add(g,c,0,true);
    };
    const dir=rows[2][0]>0;
    lane(.036,.15,.49,.96,.009,'#60557c',dir);
    if(details===1){
      lane(.08,.135,.15,.64,.012,'#9e95b4',!dir);
      lane(.118,.165,.56,.87,.008,'#584e70',!dir);
    }
    if(details===2)lane(.019,.106,.26,.77,.009,'#ada1bc',!dir);
  }
  return position;
}
function hairCap(head){
  const b=new Sculpt(head);
  b.rings(hairRows,hair,.106,56,true);
  for(let i=0;i<17;i++){
    const a=1.26+i*(tau-2.52)/16,sg=Math.sign(Math.sin(a));
    const vals=[[12.5,8.1,.21,.2],[8.21,11.72,1.68,.67],[3.11,13.13,2.29,.84],
      [-1.6,13.47,2.22,.92],[-6.58,12.98,2.27,.85],[-9.19,12.04,1.94,.75],
      [-11.77,10.61,1.37,.61],[-14.63+1.52*Math.sin(i*4.15),8.46,.025,.01]];
    const rows=vals.map(([y,r,w,d],j)=>{
      const k=a+.11*sg*(j/7)**2+.044*Math.sin((i+2*j)*.8);
      return [Math.sin(k)*r,y,Math.cos(k)*r-1.06,w,d,k];
    });
    lock(b,rows,[hair,'#746a8e','#74698c'][i%3],.049);
  }
  // Centre part and a short V-shaped fringe. The crests stay above the brows.
  function bang(list,col,zoff=0){
    const rows=list.map(([x,y,w,d],j)=>{
      const z=skinDepth(hairRows,x,Math.max(y,-1.3))-Math.max(-y-.5,0)*.16;
      return [x,y,z+zoff,w,d,Math.asin(clamp(x/14,-.96,.96))*.96];
    });
    return lock(b,rows,col,.064,1);
  }
  bang([[-.68,15.04,.1,.04],[-4.59,12.67,3.26,.92],[-7.81,8.42,3.67,1.04],[-9.3,4.03,2.13,.74],[-10.65,1.84,1.11,.51],[-11.65,-1.61,.01,.02]],hair,.21);
  bang([[1.41,15.21,.06,.08],[4.06,13.5,2.5,.61],[7.41,9.8,3.34,.92],[9.25,6,3.51,.92],[9.77,3.72,2.3,.81],[10.49,1.34,1.17,.55],[11.17,-1.72,.03,.02]],hair,.26);
  const l=bang([[-.5,15.28,.12,.09],[-2.2,13.42,2.1,.85],[-4.53,9.35,3.24,.87],[-5.59,6.49,2.79,.86],[-6.7,3.24,1.73,.62],[-7.9,1.26,.79,.43],[-9.51,-.67,.01,.01]],hair,.52);
  const r=bang([[1.01,15.18,.26,.11],[3.7,13.37,2.33,.66],[4.98,9.75,3.18,.78],[5.58,6.98,2.83,.89],[6.61,4.27,1.87,.73],[7.86,2.57,.93,.41],[9.61,.35,.012,.01]],hair,.59);
  const m=bang([[.12,15.13,.16,.11],[-1.14,13.86,1.68,.7],[-2.13,10.74,2.61,.91],[-2.67,7.52,2.71,.84],[-2.73,4.36,2.2,.59],[-2.5,1.75,1.69,.48],[-1.88,-.07,1.09,.41],[-.3,-2.27,.016,.012]],'#817698',.92);
  const n=bang([[.71,15.4,.06,.06],[2.4,13.48,1.65,.67],[3.24,10.27,2.15,.83],[3.49,6.75,2.14,.85],[3.09,3.83,1.85,.63],[2.04,1.08,1.1,.41],[.02,-1.98,.03,.02]],'#766889',.81);
  const p=bang([[-.24,15,.08,.08],[.33,13.05,1.49,.57],[.64,9.32,2.06,.79],[.58,5.84,2.11,.88],[.2,2.18,1.46,.57],[-.12,.12,.87,.31],[.29,-2.48,.014,.02]],'#887c9b',1.07);
  // Painted accents that hug each lock instead of floating discs.
  function gloss(fn,u,t,w,h){
    const g=grid(4,7,(x,y)=>{
      const k=u+(x-.5)*w*(.2+.8*Math.sin(Math.PI*y)**.44);
      const pt=fn(k,t+(y-.5)*h+.006*Math.sin(6*x));
      pt[2]+=.048;return pt;
    });
    b.add(g,'#dfbfd0',0,true);
  }
  gloss(l,-.084,.424,.052,.046);gloss(l,-.009,.43,.023,.021);
  gloss(m,-.019,.448,.037,.059);gloss(p,-.021,.444,.063,.044);gloss(p,.052,.448,.028,.023);
  gloss(n,.026,.468,.029,.037);gloss(r,.031,.466,.047,.058);gloss(r,.091,.463,.027,.028);
  b.finish();
}
export function makeHead(neck){
  const head=group(neck,'Head',0,14.9,1.71),expression=face(head);
  const ears=new Sculpt(group(head,'Ears',0,-.16,-1.47));
  for(const s of [-1,1]){
    ears.ball(10.48*s,-6.65,4.84,1.72,2.97,1.53,skin,.067,-s*.52)
      .ball(10.75*s,-6.69,6.06,1.05,2.15,.45,'#f3b9af',0,-s*.54)
      .path([[9.92*s,-7.53,6.55],[11.14*s,-6.94,6.47],[11.3*s,-5.69,6.41],[10.84*s,-5.35,6.43]],.124,'#d08c80')
      .ball(10.44*s,-7.12,6.45,.57,.78,.28,skin,0,-s*.4);
  }
  ears.ball(9.95,-8.88,5.92,.49,.49,.47,'#93cbef',.068)
    .path([[9.95,-9.05,5.91],[9.94,-9.97,5.93]],.098,'#ebc689')
    .ball(9.94,-10.38,5.95,.49,.56,.51,'#9485d4',.064)
    .ball(9.77,-10.15,6.44,.13,.16,.1,'#ffffff',0);
  ears.finish();
  const cap=group(head,'Hair');hairCap(cap);
  const locks=[];
  for(const s of [-1,1]){
    const fringe=group(head,'SideHair'+s,0,0,0);locks.push(fringe);
    const b=new Sculpt(fringe);
    if(s===-1){
      lock(b,[[-4.13,13.76,4.26,.05,.08],[-8.1,10.56,7.5,2.4,.98,-.53],[-9.53,6.66,8.57,1.95,1.09,-.52],
        [-10.48,1.08,8.1,1.56,1,-.57],[-10.62,-5.71,7.65,1.22,.81,-.53],[-10.1,-10.91,6.91,.84,.63,-.46],
        [-8.46,-14.75,5.94,.03,.05,-.35]],hairLit,.067,2);
      lock(b,[[-9.06,7.85,7.28,.021,.03],[-9.09,3.1,8.66,.83,.62,-.28],[-9.29,-2.91,8.21,.73,.39,-.4],
        [-9.34,-7.75,7.86,.44,.24,-.22],[-8.34,-11.83,7.38,.05,.03]],'#777092',.055,1);
    }else{
      lock(b,[[3.4,14.2,5.22,.04,.07],[6.37,11.18,7.75,2.4,1,.41],[8.54,7.13,9.23,2.25,1.04,.59],
        [9.55,3.33,8.79,1.52,.82,.47],[10.09,-.37,8.07,1.19,.72,.44],[10.19,-3.2,7.02,.83,.61,.39],
        [9.02,-5.82,6.67,.035,.05,.36]],hair,.06,2);
    }
    lock(b,[[s*.48,15.12,-1.2,.08,.05],[s*6.11,13.05,2.91,2.47,1.14,s*.67],
      [s*10.02,9.8,3.04,2.74,1.22,s*.93],[s*12.41,4.52,3.55,2.58,1.41,s*1.1],
      [s*13.65,-1.51,2.51,2.47,1.44,s*1.28],[s*13.55,-6.06,1.82,1.93,1.12,s*1.23],
      [s*12.81,-9.02,.98,1.37,.69,s*.83],[s*10.51,-13.01,.71,.02,.02]],hair,.068,2);
    lock(b,[[s*6.48,11.54,2.16,.09,.07],[s*10.95,8.31,1.62,2.26,.77,s*1.2],[s*13.65,3.5,.83,1.5,.97,s*1.25],
      [s*15.03,-2.63,.3,.99,.67,s*1.19],[s*15.32,-5.92,.37,.81,.46,s*1.21],[s*14.21,-8.03,.3,.04,.03]],'#827898',.059,1);
    lock(b,[[s*11.17,6.02,4.96,.07,.09],[s*12.15,3.43,5.97,1.79,.88,s*1.16],[s*12.73,-2.06,5.1,1.32,1.1,s*1.07],
      [s*12.99,-6.97,3.6,1.11,.75,s*1.2],[s*12.01,-10.95,2.36,.67,.38,s*.76],[s*10.86,-12.12,1.51,.02,.04]],hair,.069,1);
    lock(b,[[s*11.21,-2.93,3.5,.15,.07],[s*11.58,-7.32,2.48,1.35,.78,s*.6],[s*10.89,-10.21,2.94,1.08,.61,s*.3],[s*9.16,-12.63,2.21,.05,.07]],hairDeep,.048);
    b.finish();
  }
  expression(0,0,'calm');
  return {head,cap,locks,expression};
}

import * as T from 'three';
import {group, Sculpt, grid, around, skinDepth, rowsAt, lerp, pi, tau, vec} from './geometry.js';
import {makeHead} from './head.js';

const skin='#ffe2d4',shadow='#efbfb9',blue='#587ba2',blueDeep='#324868',stripe='#a3b7d0', lining='#425a82',
 white='#fffcf7',denim='#686e78',seam='#474763',gold='#f8d594',sock='#404461',lace='#fcf2e9',shoe='#e5c3a3';
export const femur=37.5, shin=36.65, ankle=9, upper=24.25, lower=22.8;
const coat=[
  [-4.7,15.66,10.43,0,-.35,.394,.89],[-3.9,15.95,10.65,0,-.34,.39,.89],[.63,16.12,10.74,0,-.33,.382,.91],
  [1.13,16.39,10.95,0,-.43,.383,.94],[2.34,16.8,11.36,0,-.43,.384,.95],[5.62,17.02,11.94,0,-.55,.37,.98],
  [11.43,16.15,11.12,0,-.3,.337,.95],[17.9,14.63,10.44,0,-.26,.338,.96],[21.87,13.68,10.35,0,-.13,.309,.98],
  [23.54,14.13,10.66,0,-.4,.300,.98],[28.43,13.22,11.47,0,-.21,.254,.96],[32.67,13.63,11.88,0,-.35,.235,.95],
  [37.65,13.49,10.95,0,-.53,.22,.96],[41.15,13.81,9.34,0,-.53,.224,.94],[43.45,12.43,7.97,0,-.73,.175,.95],
  [45.65,7.55,6.32,0,-.56,.10,.97],[46,6.9,5.8,0,-.73,.08,1]
];
// Clear the thighs when the knees flex and the jacket swings forward.
for(const row of coat){
  const p=Math.max(0,Math.min(1,(19-row[0])/18));
  row[1]+=p*1.04;row[2]+=p*2.08;row[4]+=p*.62;row[5]-=p*.148;row[6]-=p*.165;
}
const shirt=[
  [19.4,10.8,8.2,0,.39,0,.88],[21.87,11.66,9.19,0,.38,0,.9],[23.9,11.65,9.03,0,.56,0,.9],
  [27.9,11.69,9.49,0,.79,0,.88],[32.36,12.04,10.31,0,.63,0,.87],[37.76,11.31,9.77,0,.23,0,.9],
  [41.5,11.44,8.12,0,-.09,0,.92],[44.8,8.01,6.87,0,-.04,0,.97],[46,5.55,5.68,0,0,0,1]
];
function band(shape,y0,y1,add=.08){
  return [rowsAt(shape,y0),rowsAt(shape,y1)].map(([y,w,d,...props])=>[y,w+add,d+add,...props]);
}
function front(rows,x,y,extra=0){return [x,y,skinDepth(rows,x,y)+extra]}
function jacket(torso){
  const b=new Sculpt(torso);
  b.rings([[42,4.72,4.68],[45,4.33,4.45],[50,3.57,4.29,0,1],[55,4.14,4.87,0,1.2]],skin)
   .rings([[47.57,4.08,4.24,0,.8],[50.85,3.87,4.6,0,1.18],[52,3.86,4.62,0,1.45]],shadow,0)
   .rings(shirt,white);
  for(const x of [-.83,.83])b.path(shirt.slice(1,-1).map(r=>front(shirt,x,r[0],.08)),.058,'#c8b9c1');
  for(const y of [25,30,35,40])b.ball(...front(shirt,0,y,.05),.32,.32,.18,'#e4dbe1',.04);
  b.rings(coat.slice(2),blue,.127,48,true).rings(coat.slice(0,3),blueDeep,.104,48,true);
  for(const y of [-3.35,-.05])b.rings(band(coat,y,y+.34,.13),stripe,0,48,true);
  // Each edge of the open front has a rib and inset piping.
  for(const s of [-1,1]){
    const edge=(row,offset,ex=.14)=>{
      const side=around(row,offset);
      side[0]*=s;side[2]+=ex;return side;
    };
    b.path(coat.map(r=>edge(r,.001)),.127,blueDeep)
      .path(coat.slice(0,15).map(r=>edge(r,.04)),.063,lining)
      .add(grid(4,14,(u,v,i,j)=>edge(coat[j],.039*u,.045)),'#6e86b2',0,true);
    for(const y of [-2.15,5.82,13.5,21.69,29.37,37.42]){
      const [x,,z]=edge(rowsAt(coat,y),.021,.12);
      b.ball(x,y,z,.65,.66,.32,'#3c4864',.038).ball(x,y,z+.218,.45,.46,.24,s===1?'#d4b292':'#a68f87',0)
        .ball(x-.03,y+.03,z+.42,.181,.186,.061,lining,0);
    }
    let pocket=[ [8.79,20.8],[11.32,19.74],[13.93,17.43] ].map(([x,y])=>front(coat,s*x,y,.24));
    b.path(pocket,.26,lining).path(pocket.map(([x,y,z])=>[x,y+.42,z+.04]),.115,stripe);
    b.path([front(coat,s*9.15,20.59,.21),front(coat,s*9.33,21.54,.32),front(coat,s*9.13,23.45,.22)],.086,lining);
    b.path([front(coat,s*6.5,35.9,.11),front(coat,s*6.82,38.85,.18),front(coat,s*7.13,40.63,.14)],.066,lining);
    b.sheet([[0,43.64,8.59],[s*4.17,47.11,6.7],[s*5.45,43.67,8.61],[s*2.78,40.77,9.71]],'#f2e9ea')
     .path([[0,43.64,8.63],[s*2.78,40.77,9.8],[s*5.45,43.67,8.61]],.085,'#ae9297');
  }
  b.ball(0,43.93,8.38,.31,.31,.22,gold,.039);
  const collar=[[40.35,8.84,10.19,0,-.48,.63],[42.32,9.26,9.5,0,-.55,.72],[45.2,8.92,7.78,0,-.25,.78],
    [47.93,7.35,6.48,0,-.3,.78],[48.25,6.74,6.22,0,-.37,.86]];
  b.rings(collar,blueDeep,.087,36,true);
  for(const y of [44.53,46.01])b.rings(band(collar,y,y+.44,.11),stripe,0,36,true);
  b.finish();
}
function lowerBody(root){
  const b=new Sculpt(root);
  const pants=[
    [-5.15,12.71,7.78,0,.52,0,.92],[-1.42,14.52,8.9,0,.27,0,.81],[2,14.92,9.84,0,-.23,0,.82],
    [8.07,14.69,9.26,0,-.26,0,.85],[13.92,12.97,9.22,0,-.18,0,.91],[19.73,11.48,8.39,0,.22,0,.98],
    [21.04,11.07,8.38,0,.26,0,.98]
  ];
  b.rings(pants,denim,.106,36).rings(band(pants,16.3,19.82,.28),'#b6966e',.08);
  for(let s of [-1,1]){
    const x=s*4.61;
    b.path([front(pants,x,15.44,.18),front(pants,x,17.95,.63),front(pants,x,20.61,.2)],.65,denim);
    b.path([front(pants,s*.33,15.72,.13),front(pants,s*.22,11.31,.1),front(pants,s*.08,4.77,.18)],.063,seam);
  }
  b.path([front(pants,3.25,15.72,.11),front(pants,3,9.74,.18),front(pants,.05,6.51,.18)],.079,seam);
  b.path([[-2,16.48,9.45],[-2,19.69,9.46],[1.75,19.69,9.51],[2.64,18.05,9.56],[1.82,16.48,9.51],[-2,16.48,9.45]],.35,gold,.06)
   .path([[.03,17.98,9.6],[2.62,17.99,9.8]],.16,'#8e6447');b.finish();
}
function leg(root,s){
  const thigh=group(root,'Thigh'+s),calf=group(root,'Shin'+s),foot=group(root,'Shoe'+s);
  const b=new Sculpt(thigh);
  b.rings([[-femur-3.78,.03,.1,0,.18],[-femur-2.99,2.44,2.68],[-femur-1.27,3.58,3.96],
     [-femur,3.95,4.21],[-34.63,4.03,4.32],[-29,4.51,4.86],[-21.04,5.47,5.93],[-11.96,6.32,6.83],
     [-4,6.56,7.14],[1,6.32,6.69]],skin,.103);
  b.rings([[-20.7,5.66,6.05],[-16.65,6.16,6.64],[-10,6.57,7.25]],shadow,0);
  const legRows=[[-16.47,7.11,7.43,0,.48,0,.88],[-15.55,7.29,7.62,0,.39,0,.86],[-8.35,7.38,7.74,0,.1,0,.84],
    [-3.48,7.47,7.68,0,.09,0,.86],[.27,7.21,7.41,0,.18,0,.86],[2.66,6.39,6.87,0,0,0,.94]];
  b.rings(legRows,denim,.103).rings(band(legRows,-16.52,-15.33,.14),'#7b8595',.069)
   .path([[s*6.92,-15.15,2.42],[s*7.19,-6.26,2.53],[s*6.66,.06,2.8]],.088,seam);
  b.finish();
  const c=new Sculpt(calf);
  c.rings([[-36.88,2.99,3.37],[-31.73,2.82,3.18],[-25.67,3.02,3.76,0,-.48],[-17.15,3.86,4.27,0,-.94],
    [-12.43,4.12,4.49,-.11*s,-.98],[-7.82,3.87,4.16,-.11*s,-.36],[-3.48,3.46,3.79,0,-.11],[0,3.86,4.06],
    [1.87,3.35,3.64],[3.38,.2,.32]],skin,.098);
  const socks=[[-38,3.36,3.95],[-34.16,3.31,3.67],[-30.71,3.19,3.58],[-28.48,3.24,3.89,0,-.26],[-28.19,3.17,3.69,0,-.31]];
  c.rings(socks,sock,.09).rings(band(socks,-29.77,-29.22,.08),'#d5bfab',0);c.finish();
  const d=new Sculpt(foot);
  const shoeRows=[[-9,4.04,9.83,0,5.16,0,.8],[-8.43,4.66,10.37,0,5.17,0,.77],[-6.74,4.73,10.48,0,5.28,0,.76],
    [-5.41,4.72,10.43,0,5.22,0,.75],[-4.63,4.69,10.34,0,5.28,0,.77],[-3.32,4.56,9.71,0,4.86,0,.79],[-2.31,4.44,8.35,0,3.51,0,.82],
    [-1.32,4.27,6.57,0,1.98,0,.85],[1.25,4.17,5.04,0,.13,0,.85],[1.78,4.04,4.46,0,.23,0,.87]];
  d.rings(shoeRows.slice(0,4),lace,.102)
   .rings(band(shoeRows,-8.12,-7.46,.1),blueDeep,0)
   .rings(shoeRows.slice(3),shoe,.114)
   .rings(band(shoeRows,.56,1.46,.05),'#f6cdab',0)
   .ball(0,-5.41,11.21,4.39,2.03,4.45,'#eabe95',.068);
  for(let i=0;i<4;i++){
    const z=4.07+i*1.94,y=1.73-i*1.28;
    d.path([[-2.3,y+.2,z+.6],[0,y+.27,z+1],[2.33,y-.55,z+1.53]],.32,lace,.048);
    d.path([[2.38,y+.13,z+.38],[0,y+.13,z+.92],[-2.34,y-.46,z+1.52]],.3,white,.04);
  }
  d.path([[s*4.12,-1.32,-1],[s*4.77,-3.44,3.7],[s*4.49,-3.8,9.44]],.52,lace,.062)
   .path([[s*4.28,-1.58,-1.2],[s*4.77,-2.19,2.86],[s*4.44,-2.3,5.33]],.33,blueDeep);
  d.finish();
  return {thigh,calf,foot,s};
}
function arm(root,s){
  const sleeve=group(root,'UpperArm'+s),fore=group(root,'Forearm'+s),hand=group(root,'Hand'+s);
  const b=new Sculpt(sleeve);
  const top=[[-11,6.73,6.59],[-8.38,6.71,6.77],[-3.14,6.47,6.49],[.74,5.88,5.88],[2.74,4.86,4.94],[4.49,3.04,3.01],[5.25,.06,.06]];
  b.rings(top,blue,.112,24)
   .rings([[-upper-4.89,.07,.07],[-upper-4.12,3.71,3.61],[-upper-1.89,5.8,5.74],[-upper+.44,6.48,6.21],
     [-21.94,6.33,6.5],[-19.01,6.32,6.59],[-17.69,6.75,6.94],[-16.85,6.97,7.17],[-15.46,6.39,6.29],
     [-10.02,6.89,6.86],[-9.51,6.73,6.79]],white,.103,24)
   .rings(band(top,-9.72,-9.41,.14),'#b1c2db',0,24);
  b.path([[-s*5.11,-15.2,3.88],[-s*.06,-16.82,7.16],[s*3.15,-16.77,6.52]],.079,'#c4b6c0');
  b.finish();
  const c=new Sculpt(fore);
  c.rings([[-18.89,4.2,4.24],[-17.56,5.75,5.94],[-16.56,6.41,6.62],[-13.88,6.23,6.21],
    [-8.15,6.34,6.51],[-3.55,6.42,6.53],[.13,6.3,6.46],[2.98,5.46,5.67],[4.79,3.9,4.04],[5.77,.12,.11]],white,.103,24);
  const cuff=[[-22.96,3.79,3.98],[-22.29,4.25,4.25],[-18.37,4.61,4.83],[-17.61,4.66,4.77]];
  c.rings(cuff,blueDeep,.099,24);
  for(let y of [-21.6,-20.44])c.rings(band(cuff,y,y+.31,.07),stripe,0,24);
  c.rings([[-24.8,2.48,2.61],[-22.52,2.73,2.88],[-21.85,2.98,3.02]],skin,.082,18);
  c.finish();
  const fist=group(hand,'Fist'+s),open=group(hand,'Palm'+s);
  const d=new Sculpt(fist);
  d.ball(s*.16,.12,-.58,3.26,3.94,2.75,skin,.081);
  for(let i=0;i<4;i++){
    const y=2.5-i*1.57;
    d.ball(.08*s,y,.93,3.15-i*.1,1.06,1.6,skin,.066,-.058*s);
  }
  d.ball(-s*2.44,1.06,1.48,1.2,2.59,1.23,skin,.081,-.4*s)
   .ball(-s*1.53,2.72,1.91,1.68,1.1,1.04,skin,.076,-.41*s);
  d.finish();
  const e=new Sculpt(open);
  e.ball(s*.04,.45,.31,1.33,4.16,3.01,skin,.077);
  for(let j=0;j<4;j++){
    const len=[3.32,3.88,3.48,2.81][j],z=-1.73+j*1.27;
    e.ball(s*(.03*j),2.14+len*.81,z,.81,len,.73,skin,.052,-s*.011,.101*(j-1.35));
  }
  e.ball(s*.34,1.7,-2.7,1.02,2.99,1.14,skin,.074,.15*s,-.49);
  e.finish();
  const stick=group(hand,'Penlight'+s,0,0,.33);
  const h=new Sculpt(stick);
  h.rings([[-8.02,1.22,1.22],[-7.64,1.52,1.52],[-5.9,1.29,1.29],[3.91,1.32,1.32],[4.36,1.92,1.92],[5.66,1.95,1.95]],'#28395a',.084,20)
   .rings([[4.46,2,2],[5.18,2,2]],'#e7e4fc',.056,20)
   .rings([[-7.25,1.52,1.52],[-6.69,1.44,1.44]],'#b0efff',0,20);
  h.finish();
  const tube=new T.Mesh(new T.CylinderGeometry(1.83,1.79,19,20),new T.MeshBasicMaterial({color:'#96f6ff'}));
  tube.name='Glow'+s;tube.position.y=15;stick.add(tube);
  const cap=new T.Mesh(new T.SphereGeometry(1.83,20,10),tube.material);
  cap.scale.y=.38;cap.position.y=24.45;cap.name='Cap'+s;stick.add(cap);
  return {s,sleeve,fore,hand,fist,open,stick,tube};
}

export function makeCharacter(){
  const actor=group(null,'Tomori'),torso=group(actor,'Torso'),hip=group(actor,'Hips'),neck=group(torso,'Neck',0,47.75,.08);
  lowerBody(hip);jacket(torso);
  const face=makeHead(neck);
  return {actor,torso,hip,neck,face,legs:[leg(actor,-1),leg(actor,1)],arms:[arm(actor,-1),arm(actor,1)]};
}

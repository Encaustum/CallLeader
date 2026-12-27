import * as T from "three";

export const vec = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const up = vec(0,1), tau = Math.PI*2, pi = Math.PI;
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)), lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{ const f=clamp((x-a)/(b-a)); return f*f*(3-2*f); };
export function group(parent, name, x=0,y=0,z=0){
  const g=new T.Group(); g.name=name; g.position.set(x,y,z);parent?.add(g);return g;
}

// A soft step for shadow shapes and a cool rim drawn in view space.
function paint(double=false) {
  const mat = new T.MeshBasicMaterial({vertexColors:true, side:double?T.DoubleSide:T.FrontSide});
  mat.onBeforeCompile = shader=>{
    shader.vertexShader = "varying vec3 vN;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nvN=normalize(normalMatrix*normal);");
    shader.fragmentShader = "varying vec3 vN;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 fn=normalize(vN);
      if (!gl_FrontFacing) fn=-fn;
      float light=dot(fn,normalize(vec3(-.35,.68,.72)));
      vec3 shade=mix(vec3(.53,.49,.62), vec3(.90,.91,.97),smoothstep(-.14,-.03,light));
      shade+=vec3(.16,.135,.10)*smoothstep(.42,.97,light);
      shade+=vec3(.05,.07,.13)*max(-fn.y,0.);
      float edge=pow(1.-abs(fn.z),3.)*(.06+.51*max(0.,fn.x*.84+fn.y*.45));
      outgoingLight=outgoingLight*shade+vec3(.20,.65,1.)*edge;
      #include <opaque_fragment>`);
  };
  mat.userData.paint=true;
  return mat;
}
const shaders=[paint(),paint(true)];
const outlineMaterials={};
function ink(thickness){
  if(!outlineMaterials[thickness]){
    const m=new T.MeshBasicMaterial({color:'#281f38',side:T.BackSide});
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed=position+normal*${thickness.toFixed(4)};`)};
    m.customProgramCacheKey=()=>String(thickness);
    m.userData.ink=true;
    outlineMaterials[thickness]=m;
  }
  return outlineMaterials[thickness];
}

// Collapse static parts on the same joint into indexed, vertex-coloured meshes.
export class Sculpt {
  constructor(parent){this.node=parent;this.batches=new Map();}
  add(g,colour,stroke=.105,double=false){
    const k=stroke+'_'+Number(double);
    if(!this.batches.has(k))this.batches.set(k,{v:[],n:[],i:[],c:[],stroke,double});
    const b=this.batches.get(k),len=b.v.length/3;
    if(!g.attributes.normal)g.computeVertexNormals();
    const p=g.attributes.position,n=g.attributes.normal;
    const c=new T.Color(colour);
    for(let j=0;j<p.count;j++){
      b.v.push(p.getX(j),p.getY(j),p.getZ(j));
      b.n.push(n.getX(j),n.getY(j),n.getZ(j));
      if(g.userData.tint){const v=g.userData.tint[j];b.c.push(v.r,v.g,v.b)}else b.c.push(c.r,c.g,c.b);
    }
    if(g.index){for(const j of g.index.array)b.i.push(j+len)}
    else for(let j=0;j<p.count;j++)b.i.push(j+len);
    g.dispose();return this;
  }
  finish(){
    for(const b of this.batches.values()){
      const g=new T.BufferGeometry();
      for(const [name,data] of [['position',b.v],['normal',b.n],['color',b.c]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,3));
      g.setIndex(b.i);
      const mesh=new T.Mesh(g,shaders[Number(b.double)]);
      mesh.name=this.node.name+'_surface';this.node.add(mesh);
      if(b.stroke>0){
        const o=new T.Mesh(g,ink(b.stroke));o.name='line';o.renderOrder=1;this.node.add(o);
      }
    }
    this.batches.clear();return this.node;
  }
  ball(x,y,z,rx,ry,rz,col,stroke=.105,rzRot=0,rxRot=0,sides=16){
    return this.add(new T.SphereGeometry(1,sides,Math.max(6,sides>>1)).scale(rx,ry,rz).rotateX(rxRot).rotateZ(rzRot).translate(x,y,z),col,stroke);
  }
  path(pts,r,col,stroke=0,steps=0){
    const points=pts.map(p=>vec(...p));
    const curve=pts.length===2?new T.LineCurve3(...points):new T.CatmullRomCurve3(points);
    return this.add(new T.TubeGeometry(curve,steps||Math.max(2,(pts.length-1)*4),r,7,false),col,stroke);
  }
  // rows from the bottom up. Each row is [y, half-width, depth, x, z, opening, superellipse exponent].
  rings(rows,col,stroke=.105,sides=28,open=false){
    return this.add(ringShape(rows,sides,open),col,stroke,open);
  }
  sheet(points,color,stroke=0){
    const g=new T.BufferGeometry().setFromPoints(points.map(p=>vec(...p)));
    const idx=[];for(let j=2;j<points.length;j++)idx.push(0,j-1,j);
    g.setIndex(idx);return this.add(g,color,stroke,true);
  }
}
export function grid(w,h,pt,wrap=false,flip=false){
  const pos=[],idx=[],uv=[],n=wrap?w:w+1;
  for(let j=0;j<=h;j++){
    for(let i=0;i<n;i++){
      const p=pt(i/w,j/h,i,j);
      pos.push(...p);uv.push(i/w,j/h);
      if(j<h&&i<w){
        const a=j*n+i,b=j*n+(i+1)%n;
        if(flip)idx.push(a,a+n,b,b,a+n,b+n);
        else idx.push(a,b,a+n,b,b+n,a+n);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
export const spow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
export function around(row,u){
  const [y,w,d,x=0,z=0,gap=0,e=1]=row, a=lerp(gap,tau-gap,u);
  return [x+w*spow(Math.sin(a),e),y,z+d*spow(Math.cos(a),e)];
}
export function ringShape(rows,sides=28,open=false){
  return grid(sides,rows.length-1,(u,v,i,j)=>around(rows[j],u),!open);
}
export function rowsAt(rows,y){
  let i=1;
  while(i<rows.length-1 && rows[i][0]<y)i++;
  const a=rows[i-1],b=rows[i],t=clamp((y-a[0])/(b[0]-a[0]));
  return a.map((n,k)=>lerp(n,b[k]??n,t));
}
export function skinDepth(rows,x,y){
  const [,w,d,,z=0,,e=1]=rowsAt(rows,y);
  return z+d*Math.pow(1-Math.min(1,Math.pow(Math.abs(x/w),2/e)),e*.5);
}
export function disposeTree(root){
  root.traverse(o=>{o.geometry?.dispose(); if(o.material?.map)o.material.map.dispose();o.material?.dispose();});
}

import * as T from 'three';
export const {sin,cos,sqrt,abs,min,max,exp,PI:pi,pow}=Math, tau=2*pi;
export const clamp=(n,a=0,b=1)=>max(a,min(b,n)), mix=(a,b,t)=>a+(b-a)*t;
export const ease=t=>clamp(t)**2*(3-2*clamp(t));
export const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const vec=a=>new T.Vector3(a[0],a[1],a[2]);
export const plus=(a,b)=>a.map((x,i)=>x+b[i]);
export const rnd=(seed)=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const rgb=c=>typeof c==='number'?[(c>>16)/255,(c>>8&255)/255,(c&255)/255]:c;
export const tint=(c,k)=>rgb(c).map(n=>n*k);
export const paint=(a,b,t)=>lerp(rgb(a),rgb(b),t);
export const PLASTER=0, SKIN=1, CLOTH=2, HAIR=3, METAL=4, SKY=5, FAR=6, WOOD=7, LINEN=8, GLASS=9, WEAVE=10, INK=11, POT=12, TILE=13;
let compact=false;
export function compactMeshes(on){compact=on}

// Cardinal interpolation, including the radius fields on a path.
export function spline(rows,t){
  const n=rows.length-1, i=min(n-1,Math.floor(t*n)), f=t*n-i;
  const a=rows[max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[min(n,i+2)];
  return b.map((p,j)=>p+.5*f*((c[j]-a[j])+f*((2*a[j]-5*p+4*c[j]-d[j])+f*(3*(p-c[j])+d[j]-a[j]))));
}
export function basis(dir,ref=[0,0,1]){
  const y=vec(dir).normalize();
  let x=y.clone().cross(vec(ref));
  if(x.lengthSq()<.0001)x=y.clone().cross(new T.Vector3(1,0,0));
  x.normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));
}
export const rotation=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));

export class Form {
  constructor(){
    this.p=[];this.c=[];this.idx=[];this.uv=[];this.seams=[];
    this.o=new T.Vector3();this.q=new T.Quaternion();this.scale=new T.Vector3(1,1,1);
    this.tmp=new T.Vector3();
  }
  at(pos,rot,fn,scale=[1,1,1]){
    let o=this.o,q=this.q,s=this.scale;
    this.o=vec(pos).multiply(s).applyQuaternion(q).add(o);
    this.q=q.clone().multiply(rot?.isQuaternion?rot:rotation(...(rot||[])));
    this.scale=vec(scale).multiply(s);
    fn(this);this.o=o;this.q=q;this.scale=s;
  }
  point(p,c,k,u,v){
    const t=this.tmp.set(p[0],p[1],p[2]).multiply(this.scale).applyQuaternion(this.q).add(this.o);
    this.p.push(t.x,t.y,t.z);
    const s=p[3]??1,f=p[4]||c;
    this.c.push(f[0]*s,f[1]*s,f[2]*s,k);this.uv.push(u,v);
  }
  grid(n,m,col,k,fn,wrap=false){
    if(compact&&k===CLOTH&&n>24&&fn.length<3){
      n=Math.ceil(n*.68);if(m>7)m=Math.ceil(m*.66);
    }
    let c=rgb(col),id=this.p.length/3;
    for(let j=0;j<=m;j++){
      if(wrap)this.seams.push(id,id+n);
      for(let i=0;i<=n;i++,id++){
        this.point(fn(i/n,j/m,i,j),c,k,i/n,j/m);
        if(i&&j) this.idx.push(id-n-2,id-n-1,id-1,id-1,id-n-1,id);
      }
    }
  }
  // Body of revolution, each row carries height, two radii and an optional offset.
  loft(rows,c,k=0,n=20,deform=null){
    this.grid(n,rows.length-1,c,k,(u,v,i,j)=>{
      const [y,rx,rz=rx,x=0,z=0,l=1]=rows[j],a=tau*u;
      const p=[x+rx*sin(a),y,z+rz*cos(a),l];
      return deform?deform(p,a,v,j):p;
    },true);
  }
  ball(p,r,c,k=0,n=12,m=8,rot){
    if(rot)return this.at(p,rot,()=>this.ball([0,0,0],r,c,k,n,m));
    if(compact){n=min(n,max(5,Math.round(n*.72)));m=min(m,max(4,Math.round(m*.72)))}
    if(typeof r==='number')r=[r,r,r];
    this.grid(n,m,c,k,(u,v)=>{
      let a=tau*u,b=pi*(v-.5),f=max(.0001,cos(b));
      return [p[0]+sin(a)*f*r[0],p[1]+sin(b)*r[1],p[2]+cos(a)*f*r[2]];
    },true);
  }
  // Rotate a cross-section along a space curve by parallel transport.
  cord(rows,c,k=0,n=8,steps=(rows.length-1)*3,opt={}){
    if(compact){
      n=min(n,max(4,Math.round(n*.72)));
      steps=min(steps,max(rows.length-1,Math.round(steps*.62)));
    }
    let frame=vec(opt.ref||[0,0,1]),centres=[],axis1=[],axis2=[];
    for(let j=0;j<=steps;j++)centres.push(spline(rows,j/steps));
    for(let j=0;j<=steps;j++){
      let axis=vec(centres[min(j+1,steps)]).sub(vec(centres[max(0,j-1)])).normalize();
      if(abs(axis.dot(frame))>.999)frame=vec(abs(axis.y)>.9?[1,0,0]:[0,1,0]);
      const sideways=axis.clone().cross(frame).normalize();
      frame=sideways.clone().cross(axis).normalize();
      axis1.push(sideways);axis2.push(frame);
    }
    this.grid(n,steps,c,k,(u,v,i,j)=>{
      let [x,y,z,rx,rz=rx,l=1]=centres[j],a=u*tau;
      let scale=opt.fold?opt.fold(a,v):1;
      let v1=sin(a)*rx*scale,v2=cos(a)*rz*scale;
      let b=axis1[j],f=axis2[j],shade=opt.shade?opt.shade(a,v):1;
      return [x+b.x*v1+f.x*v2,y+b.y*v1+f.y*v2,z+b.z*v1+f.z*v2,l*shade];
    },true);
  }
  line(a,b,r,c,k=0,n=7){this.cord([[...a,r],[...b,r]],c,k,n,1)}
  box(center,size,c,k=0,rot){
    if(rot)return this.at(center,rot,()=>this.box([0,0,0],size,c,k));
    for(let i=0;i<3;i++)for(let d of [-1,1]){
      const a=(i+1)%3,b=(i+2)%3;
      this.grid(1,1,c,k,(u,v)=>{
        let p=center.slice();p[i]+=.5*d*size[i];p[a]+=(u-.5)*size[a]*d;p[b]+=(v-.5)*size[b];return p;
      });
    }
  }
  geo(){
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('pigment',new T.Float32BufferAttribute(this.c,4));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    let a=g.attributes.normal.array;
    for(let i=0;i<this.seams.length;i+=2){
      let j=this.seams[i]*3,l=this.seams[i+1]*3;
      for(let k=0;k<3;k++)a[j+k]=a[l+k]=(a[j+k]+a[l+k])*.5;
    }
    g.computeBoundingSphere();
    return g;
  }
  mesh(parent,mat){
    const mesh=new T.Mesh(this.geo(),mat);parent.add(mesh);return mesh;
  }
}

import * as T from 'three';
import {Form,ease,mix,pi,sin,cos} from './form.js';
import {GROUND} from './stones.js';

export const jarBase=[6.336,GROUND+1.158,-37.357];
export const vesselSize=1.16;
const beam=17,water=24;
export function waterRig(parent,mat){
  const rig=new T.Group();rig.position.set(5.61,GROUND,-36.5);parent.add(rig);
  const hanger=new T.Group();rig.add(hanger);
  const x=-.145,z=-.285;
  const mouth=new T.Vector3(jarBase[0]-5.61,1.158+.835*vesselSize,jarBase[2]+36.5);
  hanger.rotation.y=Math.atan2(mouth.x-x,mouth.z-z);
  const add=(b,at=rig)=>{const m=b.mesh(at,mat);m.layers.set(2);return m};
  let b=new Form();
  b.loft([[-.253,.001],[-.253,.226],[.174,.271],[.179,.241],[-.214,.196],[-.214,.001]],0x89532d,beam,24,
    (p,a,v)=>[p[0],p[1],p[2],.93+.13*sin(12*a+.64)]);
  for(let y of [-.203,.118]){
    const r=.259+y*.096;
    b.loft([[y,r],[y+.044,r+.006]],0x51483c,beam,24);
  }
  let bail=[];
  for(let i=0;i<13;i++)bail.push([.265*cos(i*pi/12),.123+.235*sin(i*pi/12),0,.017]);
  b.cord(bail,0x705237,beam,7,17);
  add(b,hanger);
  b=new Form();b.loft([[0,.001],[0,.232]],0x99aeba,water,20);const surface=add(b,hanger);
  b=new Form();b.line([0,0,0],[0,1,0],.033,0xca9e58,beam,9);
  const rope=add(b),axis=new T.Vector3(0,1,0),hook=new T.Vector3();
  rope.position.set(-.147,2.818,-.155);
  b=new Form();b.grid(9,14,0x98c1cb,water,(u,t)=>[cos(u*2*pi),sin(u*2*pi),t]);
  const stream=add(b);stream.frustumCulled=false;
  const positions=stream.geometry.attributes.position,top=new T.Vector3();
  let prev=-1;
  function set(f){
    if(f===prev)return;
    prev=f;
    const rise=ease(f/.469)*(1-ease((f-.831)/.169));
    const tilt=ease((f-.395)/.231)*(1-ease((f-.742)/.157));
    hanger.position.set(x,mix(1.014,2.439,rise)+tilt*.115,z);
    hanger.rotation.x=tilt*1.231;
    hanger.updateMatrix();
    hook.set(0,.353,0).applyMatrix4(hanger.matrix).sub(rope.position);
    rope.scale.y=hook.length();rope.quaternion.setFromUnitVectors(axis,hook.normalize());
    surface.position.y=.114-.295*ease((f-.491)/.28);
    surface.rotation.x=-tilt*.38;
    surface.scale.setScalar(1-.245*tilt);
    stream.visible=f>.506&&f<.817;
    if(stream.visible){
      top.set(0,.158,.258).applyMatrix4(hanger.matrix);
      const volume=ease((f-.506)/.056)*(1-ease((f-.737)/.08));
      for(let j=0;j<=14;j++)for(let i=0;i<10;i++){
        const t=j/14,a=i*2*pi/9,r=(.042-.017*t)*volume;
        positions.setXYZ(j*10+i,mix(top.x,mouth.x,t)+r*cos(a),
          mix(top.y,mouth.y,t)+.043*t*(1-t)*4,
          mix(top.z,mouth.z,t)+r*sin(a));
      }
      positions.needsUpdate=true;
    }
  }
  set(0);return set;
}

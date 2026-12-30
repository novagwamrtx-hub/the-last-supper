import * as T from 'three';
import {Form,pi,tau,abs,cos,sin,exp,max,mix,ease,clamp,tint,paint,plus,lerp,vec,rnd,SKIN,CLOTH,METAL,WOOD} from './form.js';
import {portrait,flesh} from './portraits.js';
import {pose,cloth} from './poses.js';
import {hand} from './hands.js';

const swatch=[0.99,1,.95,1.02,1.04,.93,1.1,.93,1.015,.96,.96,.96,1.01];
const trim=0xe6bf78;
const robeFold=(a,v,i)=>sin(a*9+v*1.6+i)+.63*sin(a*16-v*2.7+i)+.36*cos(a*25+v*4.4);
const ridge=x=>Math.exp(-x*x);
function upper(id,P){
  const skin=flesh(id),[clothA,clothB,side]=cloth(id),b=new Form();
  const {head,chest,pelvis,q,limbs}=P,weight=swatch[id];
  const neckEnd=plus(head,vec([0,-.17,-.023]).applyQuaternion(P.angle).toArray());
  const neckBase=plus(chest,[0,-.214,0]);
  b.cord([[...neckBase,.217,.196],[...lerp(neckBase,neckEnd,.41),.157,.143],[...neckEnd,.149,.143],[...plus(neckEnd,[0,.104,0]),.116,.132]],tint(skin,.91),SKIN,20,9);
  function drape(a,t,extra=0){
    const upper=ease((t-.76)/.24),shoulder=ease((t-.802)/.198);
    const center=lerp(pelvis,chest,ease(t)*.16+t*.84);
    const s=sin(a),c=cos(a),f=robeFold(a,t,id);
    let r=.42+.053*sin(t*pi*.79)+.035*upper;
    r=mix(r,.153,shoulder);
    let h=mix(.308+.013*cos(8*t),.143,shoulder);
    let pleats=.018*f*(1-shoulder)+extra;
    let x=s*(r*weight+pleats),z=c*(h+pleats);
    let y=-.065*abs(s)**2*upper-.074*max(c,0)**3*upper+.045*(1-c)*upper;
    y+=.011*f+.063*(1-t)*sin(a*2+id);
    let p=vec([x,y,z]).applyQuaternion(q);
    let ans=plus(center,p.toArray());
    return [...ans,.974+.053*f-.098*ridge((t-.32)*12)];
  }
  b.grid(60,33,clothA,CLOTH,(u,t)=>drape(tau*u,t),true);
  b.grid(58,5,paint(0xffedc3,clothA,.21),CLOTH,(u,t)=>drape(tau*u,.957+.043*t,.008),true);
  b.grid(58,2,trim,METAL,(u,t)=>drape(tau*u,.953+.009*t,.014),true);
  // One-piece mantle crossing from one shoulder to the opposite hip.
  function shawl(u,v){
    let diag=(id===6||id===5?.63:.26)+.08*cos(4*id);
    let start=mix(-1.32,diag,v)+.24*sin(v*4+id)*sin(v*pi);
    if(id===0||id===11||id===2) start-=.45*sin(pi*v);
    let a=side*mix(start,3.8,u);
    let phase=19*(v-.34*u+.059*sin(10*u-2.7*v+id))+.8*sin(9*v+2*u);
    let fold=.029*sin(phase)+.014*sin(phase*1.94)+.009*cos(3*phase+.3);
    const lifted=.077*exp(-u*22);
    const v1=v*.953+.022*cos(4*u)*sin(v*pi);
    let p=drape(a,v1,.058+fold+lifted);
    p[1]+=.046*sin(v*pi)*sin(a+id)-.041*cos(phase)*sin(pi*v)+.06*v**7;
    p[3]=(.951+.092*sin(phase)+.054*sin(phase*1.94))*(.84+.16*ease((1-u)*7));
    return p;
  }
  b.grid(46,45,clothB,CLOTH,shawl);
  let edge=[];
  for(let j=0;j<=32;j++)edge.push([...shawl(0,j/32).slice(0,3),.015]);
  b.cord(edge,paint(clothB,trim,.29),CLOTH,6,40);
  if([2,4,6,9,12].includes(id)){
    let thread=[];
    for(let j=0;j<=32;j++){
      const p=shawl(.019,j/32);
      thread.push([p[0],p[1],p[2]+.024,.006]);
    }
    b.cord(thread,paint(clothB,trim,.83),METAL,5,40);
  }
  for(let j=0;j<2;j++){
    const s=j*2-1;
    const {shoulder:A,elbow:E,wrist:W,angle}=limbs[j];
    let col=(s===side&&![2,9,10,12,0].includes(id))?clothB:clothA;
    let start=lerp(chest,A,.49);
    start[1]-=.084;
    const bendPoint=lerp(lerp(A,W,.5),E,1.027);
    let cuff=lerp(E,W,.87);
    const path=[
      [...start,.083,.117],[...A,.133,.188],
      [...lerp(A,E,.24),.163,.184],[...lerp(A,E,.67),.161,.178],
      [...bendPoint,.162,.178],[...lerp(E,W,.36),.138,.156],
      [...lerp(E,W,.71),.128,.134],[...cuff,.112,.129],
      [...lerp(E,W,.926),.105,.113],[...lerp(E,W,.944),.073,.081]
    ];
    const phase=(a,v)=>8.4*v+1.86*cos(2*a+v*7+id)+.55*sin(6*a-5*v);
    const crease=(a,v)=>{
      let vertical=.051*robeFold(a,v,j);
      let h=phase(a,v)*4;
      return vertical+.079*sin(h)*(.18+.82*sin(pi*v))+.05*sin(h*1.77)*ridge((v-.59)*6);
    };
    b.cord(path,col,CLOTH,30,39,{fold:(a,v)=>1+crease(a,v),shade:(a,v)=>.972+crease(a,v)*.62});
    // Tape and undersleeve terminating at the moving wrist.
    let below=plus(W,vec([0,.021,0]).applyQuaternion(angle).toArray());
    b.cord([[...lerp(E,W,.776),.074],[...W,.069],[...below,.063]],skin,SKIN,12,6);
    b.cord([[...lerp(E,W,.89),.104],[...lerp(E,W,.923),.117],[...lerp(E,W,.96),.105],[...lerp(E,W,.967),.076]],paint(col,0xffedc3,id===6?.35:.68),CLOTH,20,7,{fold:(a,v)=>1+.037*sin(a*9)});
    b.cord([[...lerp(E,W,.899),.116],[...lerp(E,W,.914),.119]],paint(col,trim,.57),CLOTH,20,2);
  }
  return b.geo();
}
function seated(b,id,P){
  const [col,drape,sgn]=cloth(id),skin=flesh(id);
  const [x,y,z]=P.pelvis,h=sin(id*38.1),f=rnd(18+id);
  b.at([x,-1.62,z+.044],[0,h*.134,0],()=>{
    for(let s of [-1,1]){
      const footX=.19*s+.174*h,footZ=.81+f()*.73;
      const t=s===sgn?drape:col;
      const knee=[s*.201,-.22,.694];
      const hem=[footX,-1.135,footZ-.136];
      b.cord([[s*.14,.33,-.055,.282],[s*.17,-.082,.1,.326],[...knee,.304],[...lerp(knee,hem,.41),.255],[...hem,.264],[footX,-1.216,footZ-.16,.157]],tint(t,.82),CLOTH,24,18,{fold:(a,v)=>1+.076*robeFold(a,v*2,id),shade:(a,v)=>.94+.045*robeFold(a,v*2,id)});
      b.at([footX,-1.26,footZ],[-.12,s*.22+h*.25,0],()=>{
        b.ball([0,.11,-.048],[.096,.195,.112],skin,SKIN);
        b.ball([0,.009,.052],[.135,.083,.192],skin,SKIN);
        b.ball([0,-.056,.08],[.14,.033,.246],0x6a3d20,WOOD);
        for(let i=0;i<5;i++){
          let r=.032-.002*i;
          b.ball([s*(i-2)*.049,-.003,.266-.0135*i],[r,r*1.14,r*1.78],skin,SKIN,8,6);
        }
        b.cord([[-.134,-.026,.156,.016],[-.086,.053,.166,.024],[.049,.067,.178,.026],[.126,-.028,.137,.018]],0x89542d,WOOD,8,10);
      });
    }
  });
}
export function figures(scene,mat){
  let people=[];
  for(let id=0;id<13;id++){
    let goal=pose(id,0),body=upper(id,goal);
    let base=new Form();seated(base,id,goal);const legs=base.mesh(scene,mat);
    const robe=new T.Mesh(body,mat);body.boundingSphere.radius+=1.38;scene.add(robe);
    const head=portrait(id).mesh(scene,mat);
    const hands=goal.limbs.map((l,i)=>hand(id,2*i-1,l.shape).mesh(scene,mat));
    // Keep only the two buffers changed by a pose. The cloth's indexed topology
    // and painted material survive scrubbing in either direction.
    const save=g=>[g.attributes.position.array.slice(),g.attributes.normal.array.slice()];
    const target=save(body);
    const frames=[null,{pose:goal,data:target},null];
    function prepare(s){
      const i=1+Math.sign(s);
      if(!frames[i]){
        const p=pose(id,s);
        frames[i]={pose:p,data:save(upper(id,p))};
      }
      return frames[i];
    }
    let t=10,lastBreath=0,lastTurn=0;
    function set(value,seconds=0,waiting=0){
      if(id===6)waiting=0;
      const breath=waiting*.0118*sin(seconds*(1.37+.22*cos(id))+id*4.297);
      const glance=seconds-.83-.21*(id%5);
      const turn=waiting*(id<6?1:-1)*(.112+.044*sin(id*3))
        *ease(glance/.41)*(1-ease((glance-.684)/.486));
      const moving=Math.abs(value-t)>.00001;
      if(!moving&&lastBreath===breath&&lastTurn===turn)return false;
      lastBreath=breath;lastTurn=turn;
      t=value;const frame=prepare(Math.sign(t)),f=abs(t),P=frame.pose;
      head.position.fromArray(lerp(goal.head,P.head,f));
      head.quaternion.slerpQuaternions(goal.angle,P.angle,f);
      robe.scale.y=1+breath/1.49;robe.position.y=breath;
      head.position.y+=breath*.91;head.rotateX(.77*breath-.39*abs(turn));head.rotateY(turn);
      if(!moving)return true;
      hands.forEach((h,i)=>{
        const a=goal.limbs[i],b=P.limbs[i];
        h.position.fromArray(lerp(a.wrist,b.wrist,f));h.quaternion.slerpQuaternions(a.angle,b.angle,f);
      });
      [body.attributes.position,body.attributes.normal].forEach((a,i)=>{
        let b=target[i],c=frame.data[i],buf=a.array;
        for(let j=0;j<b.length;j++)buf[j]=b[j]+(c[j]-b[j])*f;
        a.needsUpdate=true;
      });
      return true;
    }
    set(0);
    people.push({id,set,prepare,head,hands,robe,goal,legs,get value(){return t}});
  }
  return people;
}

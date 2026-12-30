import * as T from 'three';
import {Form,clamp,sin,cos,ease,mix,pi,tau,abs,max,min,tint,basis,plus,lerp,vec,SKIN,CLOTH,HAIR,WOOD} from './form.js';
import {flesh,portrait} from './portraits.js';
import {hand} from './hands.js';
import {cloth} from './poses.js';
import {GROUND,pot} from './stones.js';
import {jarBase,vesselSize} from './water.js';

// The travelers and their seated counterparts share the portrait geometries.
export function traveler(parent,mat,cast,id,role='passer',variant=0){
  const root=new T.Group();parent.add(root);
  const known=id>=0,carrier=role==='carrier';
  const skin=known?flesh(id):[0xc08453,0xab6942,0xd19364,0xab6641][variant%4];
  const neutral=[0xe4cda2,0xd2a977,0x956044,0x7e8d8a,0xb36a45,0xb6a37d,0xac824c];
  const wraps=[0x94462d,0x715235,0x6a7645,0xab8050,0x8e5732,0x546577,0xc8986b];
  let [tunic,mantle]=known?cloth(id):carrier?[0xf8d9ad,0x2d6875]:[neutral[variant%7],wraps[(variant*2+3)%7]];
  let b=new Form();
  const mass=known?1:carrier?.99:.938+.051*sin(variant*5);
  const segment=(r,c,n=22)=>b.loft(r,c,CLOTH,n,(p,a,v)=>{
    const f=1+.075*sin(a*8+2*v)+.031*sin(a*13-v*4);
    return [p[0]*f,p[1]+.027*cos(4*a+v*5),p[2]*f,.94+.061*sin(8*a+v*2)];
  });
  const body=new T.Group();root.add(body);
  const add=(b,at=body)=>{const mesh=b.mesh(at,mat);mesh.layers.set(2);return mesh};
  segment([[.294,.441,.358],[.389,.459,.386],[.975,.412,.312],[1.461,.327,.258],[1.736,.337,.255],[2.12,.387,.301],[2.279,.378,.262],[2.38,.157,.142]],tunic);
  segment([[1.387,.352,.291],[1.541,.347,.279],[1.585,.343,.285]],tint(mantle,.71));
  b.grid(27,30,mantle,CLOTH,(u,v)=>{
    let a=(id===6?1:variant%3===2?-1:1)*(.46+u*3.598-1.6*(1-v)+.122*sin(8*v));
    let f=.021*sin(31*u+v*4)+.026*sin(13*v+u*7);
    let r=.569+f-.084*ease(v*2.34)-.272*v**24;
    return [r*sin(a),.476+1.877*v+.044*sin(a*4+v*6),(.466+f-.071*ease(v*2)-.218*v**21)*cos(a),.883+.085*sin(v*13+u*7)];
  });
  b.line([0,2.27,0],[0,2.589,-.01],.138,skin,SKIN,14);
  add(b);
  let head;
  if(known&&role!=='small'){
    head=new T.Mesh(cast[id].head.geometry,mat);body.add(head);head.layers.set(2);
  }else{
    b=new Form();
    b.ball([0,.007,0],[.204,.281,.223],skin,SKIN,14,10);
    b.ball([0,-.045,.21],[.035,.069,.061],skin,SKIN,8,6,[.304,0,0]);
    for(let s of [-1,1]){
      b.ball([s*.081,.014,.194],[.042,.009,.012],0x3e221a,HAIR,8,4);
      b.ball([s*.082,.037,.19],[.058,.012,.014],0x553229,HAIR,8,4,[0,.19*s,s*.148]);
    }
    const scarf=carrier?0xc77731:tint(mantle,1.08);
    if(variant%3!==1){
      b.ball([0,-.178,.086],[.181,.162,.137],0x4c3021,HAIR,12,8);
      b.ball([0,-.15,.222],[.057,.011,.008],0x9b6244,SKIN,9,6);
    }
    let veil=carrier||variant%3!==0;
    b.ball([0,.161,-.023],[.251,.178,.254],veil?scarf:0x493122,veil?CLOTH:HAIR,18,8);
    if(veil){
      b.grid(17,9,scarf,CLOTH,(u,v)=>{
        let a=u*3.96+1.161;
        let r=.223+.119*v+.019*sin(31*u+5*v);
        return [r*sin(a),.194-.696*v,.95*r*cos(a)-.027*(1+v),.87+.108*sin(31*u+5*v)];
      });
      b.loft([[.102,.247,.249],[.144,.269,.268],[.208,.241,.255]],tint(scarf,1.29),CLOTH,20,(p,a,v)=>[p[0],p[1]+.04*sin(2*a+.41*v),p[2]]);
    }
    head=add(b);
  }
  head.position.set(0,2.631,.042);
  const arms=[],legs=[],elbows=[],hands=[];
  for(let s of [-1,1]){
    let arm=new T.Group(),leg=new T.Group();body.add(arm);root.add(leg);
    arm.position.set(s*.353,2.192,0);leg.position.set(s*.172,1.347,0);
    arms.push(arm);legs.push(leg);
    b=new Form();
    const carrying=carrier&&s===-1;
    const points=carrying?[[0,.049,0,.151],[-.186,-.228,.17,.148],[-.341,-.356,.372,.121],[-.388,-.076,.465,.092]]:
      [[0,.091,0,.095],[s*.04,-.076,.008,.155],[s*.068,-.32,.031,.146],[s*.089,-.495,.056,.136]];
    const col=id===6&&s===1?mantle:tunic;
    b.cord(points,col,CLOTH,14,16,{fold:(a,v)=>1+.051*sin(5*a+v*26)});
    b.ball([0,.021,0],[.153,.138,.169],col,CLOTH,12,8);
    add(b,arm);
    const joint=new T.Group();arm.add(joint);elbows.push(joint);
    if(!carrying)joint.position.set(s*.089,-.495,.056);
    b=new Form();
    if(!carrying){
      b.ball([0,.008,0],[.141,.135,.142],col,CLOTH);
      b.cord([[0,.022,0,.134],[s*.018,-.22,.012,.124],[s*.043,-.402,.048,.114],[s*.051,-.436,.061,.099]],col,CLOTH,13,13,{fold:(a,v)=>1+.045*cos(6*a-v*21)});
      b.line([s*.048,-.404,.06],[s*.052,-.441,.067],.115,tint(col,1.34),CLOTH,13);
    }
    const wrist=carrying?[-.349,.18,.469]:[s*.048,-.522,.077];
    b.line(carrying?points[3].slice(0,3):[s*.051,-.363,.045],wrist,.075,skin,SKIN,9);
    if(known&&role!=='small'||carrier){
      let palm=add(hand(id<0?2:id,s,carrying?'cup':'rest'),joint);
      palm.position.fromArray(wrist);palm.scale.setScalar(.85);
      palm.quaternion.copy(basis(carrying?[.11,1,-.35]:[.022,-1,.145],[-s,0,0]));
      hands.push(palm);
    }else b.ball([wrist[0],wrist[1]-.069,wrist[2]],[.082,.139,.071],skin,SKIN,10,7,[-.17,0,.064*s]);
    add(b,joint);
    b=new Form();
    b.cord([[0,0,0,.169],[0,-.462,.026,.162],[0,-.77,.066,.132],[0,-1.188,.02,.087]],tint(tunic,.873),CLOTH,10,8);
    b.line([0,-.984,0],[0,-1.259,.034],.091,skin,SKIN);
    b.ball([0,-1.249,.121],[.112,.077,.221],skin,SKIN,10,5);
    b.ball([0,-1.292,.124],[.124,.043,.229],0x513524,WOOD,10,5);
    b.box([0,-1.189,.129],[.208,.027,.063],0x915c35,WOOD);
    add(b,leg);
  }
  let vessel,water;
  if(carrier){
    b=new Form();pot(b,0,0,0,vesselSize,0xb04f29);vessel=add(b);
    b=new Form();b.loft([[0,.001],[0,.091]],0x608491,24,16);
    water=add(b,vessel);
  }
  function liftJar(t){
    const lift=ease((t-.054)/.009);
    body.rotation.x+=.155*(1-lift);
    const bottom=body.worldToLocal(new T.Vector3(...jarBase));
    const handle=body.worldToLocal(new T.Vector3(...jarBase).add(new T.Vector3(.268,.774,0)));
    arms[0].quaternion.setFromUnitVectors(new T.Vector3(-.349,.18,.469).normalize(),
      handle.clone().sub(arms[0].position).normalize()).slerp(new T.Quaternion(),lift);
    const reach=handle.sub(arms[0].position).applyQuaternion(arms[0].quaternion.clone().invert()).sub(hands[0].position);
    if(reach.lengthSq()>.0001)hands[0].quaternion.copy(basis(reach.toArray(),[0,1,0])).slerp(basis([.11,1,-.35],[1,0,0]),lift);
    vessel.position.copy(bottom).lerp(new T.Vector3(-.506,2.11,.267),lift);
    vessel.quaternion.copy(body.getWorldQuaternion(new T.Quaternion()).invert())
      .slerp(new T.Quaternion().setFromEuler(new T.Euler(.204,0,.19)),lift);
    water.position.y=vesselSize*(.728+.083*ease((t-.048)/.005));
  }
  root.scale.setScalar(mass);
  const praying=id===6?new T.Group():null;
  if(praying){
    root.add(praying);b=new Form();
    for(let s of [-1,1]){
      b.cord([[s*.191,.73,-.227,.224],[s*.219,.844,.129,.232],[s*.211,.764,.46,.236],[s*.226,.722,.713,.141],[s*.226,.721,.736,.004]],s>0?mantle:tunic,CLOTH,18,16,{fold:(a,v)=>1+.07*sin(8*a+v*5)});
    }
    add(b,praying);
  }
  let folded;
  function put(pos,angle,step=0,speed=0,look=0,bend=0){
    root.visible=true;
    if(folded)folded.visible=false;
    root.userData.step=step;root.userData.pace=speed;
    const swing=sin(step)*speed, lift=.082*speed*abs(sin(step));
    root.position.fromArray(pos);root.rotation.y=angle;
    root.position.y+=lift*.47;
    body.position.set(0,-lift*.54,0);
    body.rotation.set(.041*speed+.08*bend,.075*swing,.018*swing);
    head.rotation.set(.102+.047*cos(step*2)*speed+bend,.092*swing+look,.021*swing);
    legs[0].rotation.x=.417*swing;legs[1].rotation.x=-.417*swing;
    legs[0].position.y=1.347+max(0,cos(step))*.095*speed;
    legs[1].position.y=1.347+max(0,-cos(step))*.095*speed;
    arms[0].rotation.set(carrier?0:-.29*swing-.021,0,0);arms[1].rotation.set(.29*swing-.046,0,0);
    elbows[0].rotation.set(carrier?0:-.176,0,0);elbows[1].rotation.set(-.214,0,0);
    legs.forEach(l=>{l.visible=true;l.position.z=0});
    if(folded)hands.forEach((h,j)=>h.quaternion.copy(basis([.022,-1,.145],[1-2*j,0,0])));
    if(praying)kneel(0);
  }
  function kneel(k){
    praying.visible=k>.035;
    if(praying.visible)praying.scale.set(1,1,k);
    for(let j=0;j<2;j++){
      const s=j*2-1;
      arms[j].rotation.x-=.491*k;
      arms[j].rotation.z=-s*.096*k;
      elbows[j].rotation.set(-.183-1.446*k,-s*.868*k,0,'YXZ');
      let base=basis([.02,-1,.141],[-s,0,0]);
      if(k>0){
        const sum=arms[j].quaternion.clone().multiply(elbows[j].quaternion).invert();
        const aim=sum.multiply(basis([s*.018,.942,.266],[-s,0,0]));
        base.slerp(aim,k);
      }
      hands[j].quaternion.copy(base);
    }
  }
  // The weight rests on the hips. The upper body pivots there, independently
  // of the bent legs, and the two forearms reach their own knees.
  function rest(k,lift,style){
    if(k<=0)return;
    const side=style%2?1:-1;
    const lap=[
      [[-.225,.86,.514], [.331,.466,.513]],
      [[-.351,.447,.443],[.199,.758,.584]],
      [[-.292,.589,.533],[.298,.636,.598]],
      [[-.298,.531,.632],[.22,.843,.48]]
    ][style];
    if(!folded){
      folded=new T.Group();root.add(folded);b=new Form();
      const pleat=(a,u)=>1+.053*sin(7*a+u*5)+.035*cos(14*a-u*7);
      for(let j=0;j<2;j++){
        const s=j*2-1;
        const [x,y,z]=lap[j];
        let foot=[s*(style===2?.196:.128),.139,.96+.178*(j===1)-.07*style];
        if(y<.6)foot=[-s*.285,.142,.74+j*.257];
        const clothColor=s===1?mantle:tunic;
        b.cord([[s*.141,.266,-.15,.282,.259],[s*.213,.361,.129,.288,.296],
          [x*.984,y*.916,.77*z,.263,.258],[x,y,z,.221,.239],
          [x*.86,y*.693,z+.153,.205,.211],[foot[0],.17,foot[2],.143,.127]],
          clothColor,CLOTH,22,25,{fold:pleat});
        b.ball([foot[0],foot[1]-.038,foot[2]+.071],[.123,.082,.231],skin,SKIN,10,6,[0,s*.369,0]);
        b.ball([foot[0],foot[1]-.081,foot[2]+.085],[.137,.045,.243],0x64371c,WOOD,12,5,[0,s*.369,0]);
        b.box([foot[0]+s*.065,.18,foot[2]+.157],[.197,.028,.071],0x916238,WOOD,[0,s*.369,0]);
      }
      b.loft([[.009,.489,.526,0,-.071],[.065,.568,.577,0,-.056],[.24,.507,.429],[.45,.38,.333]],
        mantle,CLOTH,23,(p,a,u)=>[p[0]*pleat(a,u),p[1],p[2]*pleat(a,u)]);
      add(b,folded);
    }
    folded.visible=true;
    folded.scale.set(.81+.19*k,.4+.6*k,k);
    legs.forEach(l=>{l.visible=k<.7;l.position.z=k*.21;l.position.y-=.973*k;l.rotation.x-=.796*k});
    const lean=[.216,.425,.309,.28][style]-.112*lift;
    body.rotation.set(mix(body.rotation.x,lean,k),.099*side*k,side*(.139-lift*.085)*k);
    const pelvis=vec([0,1.34,0]).applyQuaternion(body.quaternion);
    body.position.lerp(vec([0,1.34,0]).sub(pelvis),k);body.position.y-=k*.991;
    head.rotation.x=mix(head.rotation.x,.568+.069*style-.661*lift,k);
    head.rotation.y=mix(head.rotation.y,-side*(.219-.14*lift),k);
    head.rotation.z=side*k*(.226+.027*style)*(1-lift*.871);
    for(let j=0;j<2;j++){
      const s=2*j-1,[x,y,z]=lap[j],arm=arms[j],joint=elbows[j],wrist=hands[j];
      const pin=vec([x-s*.194,y+.216,z+.106]);
      if(style===2){
        pin.set(-s*.082,.875+(j?.114:0),.802-j*.07);
      }
      const a=arm.position,b=joint.position,h=wrist.position;
      const target=pin.sub(body.position).applyQuaternion(body.quaternion.clone().invert()).sub(a);
      const length=clamp(target.length(),.082,b.length()+h.length()-.001);
      const d=target.normalize(),axis=vec([s*.672,-1,.314]);
      axis.addScaledVector(d,-d.dot(axis)).normalize();
      let forward=(b.lengthSq()-h.lengthSq()+length*length)/(2*length);
      let reach=d.clone().multiplyScalar(forward).addScaledVector(axis,Math.sqrt(max(0,b.lengthSq()-forward*forward)));
      const upper=new T.Quaternion().setFromUnitVectors(b.clone().normalize(),reach.clone().normalize());
      const down=d.multiplyScalar(length).sub(reach).normalize().applyQuaternion(upper.clone().invert());
      const lower=new T.Quaternion().setFromUnitVectors(h.clone().normalize(),down);
      arm.quaternion.slerp(upper,k);joint.quaternion.slerp(lower,k);
      const turn=body.quaternion.clone().multiply(upper).multiply(lower).invert();
      wrist.quaternion.slerp(turn.multiply(basis([-s*.66,-.41,.4],[0,-1,.1])),k);
    }
  }
  const hide=()=>{root.visible=false};
  return {root,head,arms,body,put,hide,kneel,liftJar,rest};
}
export const procession=[6,4,5,8,7,3,2,9,1,10,11,0,12];
export const distanceOnStairs=(t,i)=>(t-.317)*289+6.49-Math.floor((i+1)/2)*1.686;
export function company(scene,mat,cast){
  const world=new T.Group();scene.add(world);
  const travelerAt=(id,role,v)=>traveler(world,mat,cast,id,role,v);
  const guide=travelerAt(-1,'carrier',0);
  const party=procession.map((id,i)=>travelerAt(id,'apostle',i));
  const porters=[travelerAt(4,'small',4),travelerAt(5,'small',7)];
  const crowd=Array.from({length:19},(_,i)=>travelerAt(-1,'passer',i+3));
  const heights=z=>ease((z+16.29)*2)*clamp((z+16.11)/12.48)*5.7;
  const path=(n,dx=0)=>{
      let z=-36.49+min(n,44.1),x=8.161+.909*ease(n/5)+dx;
    if(n>42.5){
      let turn=ease((n-42.5)/2.13);
      x-=max(0,n-43.4)+turn*dx;
      z-=.069*max(0,n-43.5)-turn*dx;
    }
    return [x,GROUND+.038+heights(z),z];
  };
  const sleepers=[party[1],party[3],party[2]];
  const closed=[];
  // x, z, turn toward the group, resting pose. The three nearest are Peter,
  // John and James. The other disciples stop short of the clearing.
  const places=[null,[74.06,-21.877,2.218,0],[73.73,-26.632,1.514,2],
    [71.74,-24.29,1.951,1],[68.61,-22.95,2.07,3],null,[66.71,-27.76,.937,2],
    [62.71,-21.47,2.74,2],[63.63,-28.43,.67,0],[61.93,-23.89,2.226,2],
    [59.24,-27.162,1.31,-1],[58.97,-22.35,2.61,1],[56.91,-26.88,1.152,2]];
  function update(t,lift=[0,0,0]){
    world.visible=t<.525||t>.628;
    if(!world.visible)return;
    for(let p of [guide,...party,...porters,...crowd])p.hide();
    if(t<.296){
      const f=clamp((t-.061)/.198,0,1.22),n=f*48.5;
      if(n<54){
        const leave=ease((t-.057)/.012);
        const loc=lerp([7.51,GROUND+.038,-37.62],path(n),leave);
        guide.put(loc,-1.364*(1-leave)-1.568*ease((n-42.831)/2.132),n*2.83,ease(f*22),.145*(1-leave),.223*(1-leave));
        guide.liftJar(t);
      }
      for(let i=0;i<2;i++){
        let dist=n-3.1-i*1.72;
        if(dist<53.1)porters[i].put(path(dist,1.434-i*1.684+1.74*(1-ease(f*5))),-.44*(1-ease(f*11))-1.55*ease((dist-42.71)*.54),dist*2.72,ease(f*16));
      }
    }
    if(t<.442){
      let stalls=[[2.57,-22.62,1.57],[2.48,-28.63,1.57],[13.88,-33.16,-1.57],[13.86,-38.73,-1.57],[20.76,-31.49,0],[30.4,-31.52,0],[4.32,-34.16,2.88],[3.166,-33.761,1.87],[11.28,-38.49,1.67],[5.01,-28.3,-1.58],[17.71,-27.536,-2.36],[5.44,-24.12,-1.81]];
      stalls.forEach(([x,z,a],i)=>crowd[i].put([x,GROUND+.017,z],a,0,0,.23*sin(t*24+i),.085+.08*sin(41*t+i)));
      for(let i=12;i<19;i++){
        let dir=i%2===0?1:-1;
        const dist=t*(24+i*.893)+i*4.838;
        let x=dir>0?16.06+dist%17.3:35.1-dist%19.32;
        crowd[i].put([x,GROUND,-25+sin(i*3.25)*2.12],dir*pi/2,dist*2.74,1);
      }
    }
    if(t>.316&&t<.516){
      party.forEach((p,i)=>{
        const d=distanceOnStairs(t,i);
        if(d>50.7)return;
        let offset=i?(i%2?.695:-.784):0;
        p.put(path(d,offset),-1.56*ease((d-42.6)*.52),d*2.79+i*.38,1,.154*sin(3.21*i+t*57),.048*cos(i+t*36));
      });
    }
    if(t>.637&&t<.809){
      let d=(t-.641)*266-3.66;
      const pos=path(44-d);
      const turn=ease((d-29.75)/3.12);
      if(d>30.59){
        pos[0]+=d-30.59;pos[2]=max(-25.08,pos[2]);
      }
      party[5].put(pos,pi-.5*pi*turn-.5*pi*(1-ease((d-.08)/1.992)),d*2.92,1,-.101,.118);
    }
    if(t>.803){
      const f=clamp((t-.802)/.18),a=(1-(1-f)**1.39);
      party.forEach((p,i)=>{
        if(i===5)return;
        let lane=i===0?0:(i%2?1.18:-1.31);
        let x=27.22+48.19*a-i*1.643;
        if(x<12.5)return;
        const kneel=i===0?ease((t-.967)/.033):0;
        let z=-25.3+lane+.36*sin(i+4*a);
        const arrive=i?ease((t-.895)/.079):0;
        const aim=places[i];
        if(aim){x=mix(x,aim[0],arrive);z=mix(z,aim[1],arrive)}
        const speed=i?1-ease((t-.948)/.026):1-ease((f-.826)/.174);
        const h=GROUND+.036+ease((x-69.79)*1.8)*.32;
        p.put([x,h-.548*kneel,z],mix(pi/2+.24*a,aim?.[2]||0,arrive),x*2.89,speed,.095*sin(i),.094+.485*kneel);
        if(kneel>0){p.body.rotation.x=.205*kneel;p.kneel(kneel)}
        if(i>3&&arrive>0){
          const settle=ease((t-.955-.0021*(i%4))/.026);
          if(aim[3]>=0)p.rest(settle,0,aim[3]);
          else {
            p.head.rotation.x+=.281*settle;p.body.rotation.z+=.139*settle;
            p.arms[0].rotation.x-=.72*settle;p.arms[1].rotation.x-=.45*settle;
            p.arms[0].rotation.z+=.31*settle;p.arms[1].rotation.z-=.36*settle;
          }
        }
      });
      sleepers.forEach((p,i)=>{
        const id=[4,8,5][i],k=ease((t-.961-.002*i)/.028),r=lift[i];
        const fold=k*(1-r);
        p.rest(k,r,i);
        if(fold>.74&&id!==5){
          if(!closed[i])closed[i]=portrait(id,true).geo();
          p.head.geometry=closed[i];
        }else p.head.geometry=cast[id].head.geometry;
      });
    }else if(closed.length){
      sleepers.forEach((p,i)=>p.head.geometry=cast[[4,8,5][i]].head.geometry);
    }
  }
  return {world,update,sleepers};
}

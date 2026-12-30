import * as T from 'three';
import {atelier} from './paint.js';
import {room} from './room.js';
import {figures} from './figures.js';
import {daylight} from './daylight.js';
import {buildTown} from './stones.js';
import {company,procession,distanceOnStairs} from './walk.js';
import {cameraRig,actionValue} from './journey.js';
import {waterRig} from './water.js';
import {Form,clamp,sin,cos,ease,rnd,pi,POT,METAL} from './form.js';

function salter(parent,mat){
  const b=new Form(),s=new Form(),random=rnd(588);
  b.loft([[0,.001],[0,.06],[.016,.057],[.06,.04],[.099,.074],[.122,.079],[.13,.061],[.109,.054],[.094,.008]],0xd9d3bb,POT,22);
  b.loft([[.117,.079],[.127,.081],[.13,.075]],0xe3c68a,METAL,22);
  const dish=b.mesh(parent,mat);
  const seeds=[];
  for(let i=0;i<64;i++){
    let a=random()*2*pi,r=random()**1.72;
    const dest=[-2.14+.165*r*cos(a)+r*.14,-1.303+.006*random(),1.72+.112*r*sin(a)];
    seeds.push([s.p.length/3,random()*.58,dest]);
    s.ball([0,0,0],.0042+.006*random(),0xfff8d8,POT,5,3);
  }
  const salt=s.mesh(parent,mat);salt.frustumCulled=false;
  const p=salt.geometry.attributes.position,rest=p.array.slice();
  function tip(t){
    dish.position.set(-2.431+.171*t,-1.312+.064*t+.032*sin(t*pi),1.455+.231*t);
    dish.rotation.set(.89*t,0,-1.99*t);
    salt.visible=t>.03;
    if(!salt.visible)return;
    for(let i=0;i<seeds.length;i++){
      const [a,start,pos]=seeds[i],end=seeds[i+1]?.[0]??p.count;
      let u=clamp((t-start)/(1-start));
      for(let j=a;j<end;j++){
        p.array[j*3]=rest[j*3]+pos[0]-(pos[0]+2.327)*(1-u);
        p.array[j*3+1]=rest[j*3+1]+pos[1]+(1-u)*.123+.054*sin(u*pi);
        p.array[j*3+2]=rest[j*3+2]+pos[2]-(pos[2]-1.598)*(1-u);
      }
    }
    p.needsUpdate=true;
  }
  return tip;
}
export function stage(canvas){
  const art=atelier(canvas),{scene,mat,camera}=art,rig=cameraRig(art);
  const sun=daylight(art);
  art.prepare(sun.stone);
  const chamber=new T.Group(),tableau=new T.Group(),town=new T.Group();
  scene.add(chamber,town);chamber.add(tableau);
  const table=room(chamber,mat);
  const cast=figures(tableau,mat),salt=salter(chamber,mat);
  const sky=buildTown(town,sun.stone),well=waterRig(town,sun.stone);
  let villagers=null,changed=true,wasTime=null;
  function travelers(){
    if(!villagers)villagers=company(town,sun.stone,cast);
    return villagers;
  }
  function show(actors,t=.565){
    if(actors!==tableau.visible)changed=true;
    tableau.visible=actors;
    for(let p of cast){
      const visible=(p.id!==3||t<.637)&&distanceOnStairs(t,procession.indexOf(p.id))>50.7;
      if(p.head.visible===visible)continue;
      for(let piece of [p.head,p.robe,p.legs,...p.hands])piece.visible=visible;
      changed=true;
    }
  }
  function draw(poses,frame,selected=-1,alpha=1,finish=0,others=[],reaction=0){
    rig.view(frame);
    well(0);
    changed=table.prepare(1)||changed;
    show(true);if(villagers)villagers.world.visible=false;
    sky.position.copy(camera.position);
    sun.set(.565,true,wasTime!==null);
    wasTime=null;
    for(let p of cast){
      const v=poses[p.id]||0;
      changed=p.set(v,reaction-1.7,reaction?ease(-v):0)||changed;
    }
    if(changed){salt(ease(((poses[3]||0)+.58)/.49));table.project(cast,true)}
    art.draw(changed,finish,cast[selected],alpha,others.map(i=>cast[i]));changed=false;
  }
  function time(t,lx=0,ly=0,lift){
    rig.time(t,lx,ly);
    const seated=t>.472&&t<.689;
    show(seated,t);
    const towncast=travelers();
    well(actionValue(t,0));
    changed=table.prepare(actionValue(t,1))||changed;
    if(t!==wasTime||lift)towncast.update(t,lift);
    const inRoom=t>.505&&t<.624;
    sky.position.copy(camera.position);sun.set(t,inRoom,wasTime===null);
    if(seated){
      for(let p of cast){
        const wait=.521+Math.abs(p.id-6)*.0035;
        let f=p.id===6?0:-1+ease((t-wait)/.021);
        changed=p.set(f,(t-.484)*84,ease(-f))||changed;
      }
    }
    if(t!==wasTime&&(seated||wasTime===null)){salt(ease((t-.539)/.013));changed=true}
    if(changed)table.project(cast,seated);
    art.draw(changed);changed=false;wasTime=t;
  }
  function point(index){return rig.screen(cast[index].head.position)}
  function sleepers(){
    return travelers().sleepers.map(p=>rig.screen(p.head.getWorldPosition(new T.Vector3())));
  }
  function laps(){
    return travelers().sleepers.map(p=>rig.screen(p.root.localToWorld(new T.Vector3(0,.39,.39))));
  }
  function reset(){
    changed=true;
  }
  return {draw,time,point,rig,cast,reset,art,travelers,sleepers,laps};
}

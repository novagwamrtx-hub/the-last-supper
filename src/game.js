import * as T from 'three';
import {clamp,ease,mix,pi} from './form.js';
import {names} from './poses.js';
import {chapters,shift,closestUnfinished,locked,atRest} from './puzzle.js';
import {stops,supper,duration,atStop,actions,actionAt} from './journey.js';
import {foley} from './sound.js';

const el=id=>document.getElementById(id);
const tabs=Array.from(document.querySelectorAll('[data-slot]'));
const ids={home:'opening',solve:'puzzle',day:'day',finish:'ending',explore:'explore'};
const all=Array(13).fill(0);
const isPortrait=()=>innerHeight>innerWidth;
const cold=()=>all.map((_,i)=>i===6?0:-1);

export function play(stage){
  const sound=foley(),canvas=el('view'),overlay=el('overlay'),scrub=el('scrub'),guide=el('guide');
  const {rig}=stage;
  let mode='home',current=0,poses=all.slice(),values=[],which=0,study=false;
  let dirty=true,animation=null,time=0,running=false,fromDay=false,completed=false;
  let drag=null,keyboard=null,returnMode=null,explore=null,manual=false,last=0;
  let hintTime=0,holdTimer=0,keyset=new Set(),save=null,lastStop=-1;
  let frame=rig.wide();
  const nods=Array.from({length:3},()=>({age:3,height:0,base:0,peak:0,settled:true}));
  function resetNods(){
    for(const n of nods){n.age=3;n.height=n.base=n.peak=0;n.settled=true}
  }
  let gardenChoice=0;
  const moment=()=>mode==='day'&&!running?actionAt(time):undefined;
  const span=()=>Math.min(innerWidth*.36,442);
  const chapter=()=>chapters[current],active=()=>chapter().ids[which];
  const unit=()=>clamp(innerWidth*.205,78,344);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let quick=false,pressure=0,clearAt=0;
  const timed=(seconds)=>reduce?seconds*.25:seconds;
  const mark=()=>{dirty=true};
  function show(next){
    study=false;keyboard=null;drag=null;mode=next;
    overlay.dataset.mode=next;
    for(let id in ids)el(ids[id]).hidden=id!==mode;
    canvas.style.cursor=mode==='solve'?'ew-resize':mode==='day'||mode==='explore'?'grab':'default';
    el('play').textContent=save?'Resume the painting':'Play the painting';
    el('home').title=fromDay&&next==='solve'?'Back to timeline (Esc)':'Main menu (Esc)';
    el('home').setAttribute('aria-label',el('home').title.split(' (')[0]);
    el('audio').dataset.muted=String(sound.muted);
    el('audio').setAttribute('aria-label',sound.muted?'Unmute sound':'Mute sound');
    el('hold').setAttribute('aria-pressed','false');
    if(next==='solve')sync();
    if(next==='day'){lastStop=-1;updateDay()}
    mark();
  }
  function sync(){
    const c=chapter();
    el('count').textContent='Group '+c.name+' of IV';
    const name=names[active()];
    let words;
    if(study)words='Release to return to your poses.';
    else if(locked(values))words='';
    else if(!current)words=atRest(values[which])?'':'Drag '+name+(values[which]<0?' right':' left')+' to match the sketch.';
    else if(atRest(values[which]))words='Choose another disciple by face or name.';
    else if(current===1)words='Arrows show who moves with whom. Choose who goes first.';
    else if(current===2)words='The first two gestures move each other.';
    else words='Match all three. Each gesture moves a neighbor.';
    el('prompt').textContent=words;
    tabs.forEach((tab,i)=>{
      const label=names[c.ids[i]];
      tab.textContent=label;tab.dataset.ok=atRest(values[i]);
      tab.setAttribute('aria-label',label+(atRest(values[i])?', matched':''));
      tab.setAttribute('aria-pressed',String(i===which));
    });
    for(const [i,key] of ['linkA','linkB'].entries()){
      el(key).textContent=c.links[i][i+1]?(c.links[i+1][i]?'↔':'→'):(c.links[i+1][i]?'←':'');
      el(key).classList.toggle('linked',Math.abs(c.links[which][i+(which===i?1:0)])>0&&(which===i||which===i+1));
    }
    mark();
  }
  function updateDay(){
    const i=atStop(time),event=moment();
    if(lastStop!==i){
      el('stop').textContent=stops[i].name;
      el('place').textContent=i===5?'Gethsemane':'Jerusalem';
      [...el('events').children].forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));
      lastStop=i;
    }
    let caption=event?.prompt||stops[i].caption;
    if(el('caption').textContent!==caption)el('caption').textContent=caption;
    canvas.style.cursor=event?'ew-resize':'grab';
    el('dayPuzzle').hidden=!(i===3&&!running);
    el('dayPuzzle').textContent=save?'Resume the painting':'Play the painting';
    el('pause').dataset.play=String(running);
    el('pause').setAttribute('aria-label',running?'Pause timeline':time===1?'Replay timeline':'Play timeline');
    scrub.value=Math.round(time*10000);scrub.setAttribute('aria-valuetext',stops[i].name);
    scrub.style.setProperty('--progress',time*100+'%');
    const tip=event?'':running?'Drag through time':'Choose a moment or press play';
    el('pause').title=event&&time<1?'Skip this action (Space)':time===1?'Replay timeline':'Play or pause (Space)';
    if(el('timeTip').textContent!==tip)el('timeTip').textContent=tip;
    mark();
  }
  function seek(t,start=false){
    if(t<1&&time===1)resetNods();
    time=clamp(t);running=start&&time<1;updateDay();
  }
  function pass(t,run){
    if((time<.042&&t>=.042)||(time<.0458&&t>=.0458)||(time>.0458&&t<=.0458)||(time>.042&&t<=.042))sound.creak(-.16);
    if(time<.0486&&t>=.0486)sound.pour();
    if(time<.286&&t>=.286)sound.cloth(.85,0);
    for(let i=0;i<5;i++){
      const p=.2887+.00413*i;
      if(time<p&&t>=p){
        const pan=(i-2)*.34;
        if(i%2===0)sound.dish(.72,pan);
        else sound.bread(.75,pan);
        break;
      }
    }
    seek(t,run);
  }
  function sleeperAt(x,y){
    let best=Infinity,index=-1;
    const lap=stage.laps();
    stage.sleepers().forEach(([a,b],i)=>{
      const dx=lap[i][0]-a,dy=lap[i][1]-b,len=dx*dx+dy*dy;
      const h=clamp(((x-a)*dx+(y-b)*dy)/Math.max(1,len));
      const delta=Math.hypot(a+dx*h-x,b+dy*h-y);
      if(delta<best&&delta<Math.max(26,Math.sqrt(len)*.507)){
        index=i;best=delta;
      }
    });
    return index;
  }
  function stir(i,height,first){
    const n=nods[i];
    if(first){
      n.age=0;n.base=n.peak=n.height;n.settled=false;sound.wake((i-1)*.36);
    }
    if(n.age<1.29)n.peak=Math.max(n.peak,clamp(height));
    mark();
  }
  function day(t=0,start=true){
    sound.open();animation=null;fromDay=true;time=t;running=start;
    resetNods();
    show('day');
  }
  function toggleTime(){
    if(time>=1)seek(0,true);
    else seek(time,!running);
  }
  function transition(seconds,step,done){
    animation={elapsed:0,duration:timed(seconds),step,done};
    show('move');step(0);
  }
  function returnHome(){
    running=false;animation=null;poses=all.slice();frame=rig.wide();keyset.clear();
    if(fromDay&&(mode==='solve'||mode==='move'||mode==='finish')){day(supper,false);return}
    fromDay=false;
    show('home');
  }
  function forGroup(n,v){
    let target=cold();
    for(let j=0;j<n;j++)for(let id of chapters[j].ids)target[id]=0;
    chapters[n].ids.forEach((id,i)=>target[id]=v[i]);return target;
  }
  function record(){
    save={current,values:values.slice(),which};
  }
  function arrive(n,v,selected=0){
    current=n;which=selected;values=v.slice();poses=forGroup(n,values);holdTimer=0;
    frame=rig.group(chapter());show('solve');record();
  }
  function begin(resume=true){
    sound.open();sound.click();
    fromDay=mode==='day';running=false;
    const saved=resume?save:null;
    const n=saved?.current??0,goal=chapters[n],v=saved?.values||goal.start;
    arrive(n,v,saved?.which||0);
    draw();
  }
  function absCenter(i){return Math.abs(i-6)}
  function reset(){
    if(mode!=='solve')return;
    sound.click();arrive(current,chapter().start);
  }
  function celebrate(){
    const n=current+1;
    const a=rig.group(chapter()),start=poses.slice();
    save=null;
    if(n===4){
      completed=true;
      transition(9.43,progress=>{
        const t=Math.min(1,progress*9.43/5.58);
        frame=rig.between(a,rig.wide(),ease((t-.085)/.345));
        if(t<.407)poses=all.slice();
        else poses=all.map((_,i)=>{
          if(i===6)return 0;
          const lead=absCenter(i)*.0205;
          return -ease((t-.417)/.147)+ease((t-.604-lead)/.159);
        });
      },()=>{poses=all.slice();frame=rig.wide();show('finish')});
      animation.reaction=true;
    }else{
      sound.turn();
      const goal=chapters[n],b=rig.group(goal),target=forGroup(n,goal.start);
      const far=Math.abs(a.x-b.x)>4;
      transition(far?2.54:1.881,t=>{
        let f=ease((t-.253)/.747);
        frame=rig.between(a,b,f);
        const mid=Math.sin(pi*f);
        frame.base+=mid*(far?5.84:1.59);frame.height+=mid*(far?2.76:.698);frame.z+=mid*(far?2.1:1.07);
        poses=start.map((x,i)=>mix(x,target[i],ease((t-.54)/.41)));
      },()=>arrive(n,goal.start));
    }
  }
  function choose(i){
    if(mode!=='solve'||i<0||i>2)return;
    study=false;which=i;keyboard=null;holdTimer=0;
    el('hold').setAttribute('aria-pressed','false');record();sync();
  }
  function change(base,dx,end){
    const was=atRest(values[which]);
    const v=shift(current,base,which,dx,end);
    if(!was&&atRest(v[which]))sound.seat();
    if(current===0&&which===0&&values[0]<-.35&&v[0]>=-.35)sound.spill();
    values=v;poses=forGroup(current,v);
    sync();
    if(!end)return;
    record();
    if(locked(values)){celebrate();return}
    if(!current&&atRest(values[which]))holdTimer=.327;
  }
  function restore(){
    study=false;el('hold').setAttribute('aria-pressed','false');if(mode==='solve')sync();
  }
  function studyOn(){
    if(mode!=='solve'||drag)return;
    sound.tick();
    study=true;el('hold').setAttribute('aria-pressed','true');sync();
  }
  function nearest(x,y){
    let dist=Infinity,index=which;
    for(let i=0;i<3;i++){
      const id=chapter().ids[i],p=stage.point(id);
      const radius=Math.min(innerWidth*.105,innerHeight*.168);
      let d=Math.hypot(p[0]-x,p[1]-y);
      if(d<radius&&d<dist){dist=d;index=i}
    }
    return index;
  }
  function press(e){
    if(e.button!==0||guide.open)return;
    sound.open();canvas.focus({preventScroll:true});
    const {clientX:x,clientY:y}=e;
    if(mode==='solve'){
      if(study||drag)return;
      choose(nearest(x,y));
      drag={x,y,base:values.slice(),dx:0,id:e.pointerId};
    }else if(mode==='day'){
      const was=running,event=moment();
      seek(time,false);
      drag={x,y,time,was,id:e.pointerId,event};
      if(event?.id==='garden'){
        drag.sleeper=sleeperAt(x,y);
      }
    }else if(mode==='explore'){
      if(drag&&e.pointerType==='touch'){
        drag.second=e.pointerId;drag.x2=x;drag.y2=y;
        drag.pinch=Math.hypot(drag.px-x,drag.py-y);drag.zoom=explore.zoom;
      }else drag={id:e.pointerId,x,y,px:x,py:y,yaw:explore.yaw,pitch:explore.pitch};
    }else if(mode==='finish'||mode==='home'){
      drag={x,y,wait:true,id:e.pointerId};
    }else return;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor=mode==='solve'?'ew-resize':'grabbing';
  }
  function move(e){
    if(!drag||(e.pointerId!==drag.id&&e.pointerId!==drag.second))return;
    const x=e.clientX,y=e.clientY;
    if(drag.wait&&Math.hypot(x-drag.x,y-drag.y)>6){
      const o=drag;
      enterExplore();
      drag={x:o.x,y:o.y,px:x,py:y,yaw:explore.yaw,pitch:explore.pitch,id:e.pointerId};
    }
    if(mode==='solve'){
      let dx=(x-drag.x)/unit();
      if(Math.abs(x-drag.x)<2&&!drag.moved)return;
      drag.moved=true;
      sound.rub(Math.abs(dx-drag.dx)*38);drag.dx=dx;change(drag.base,dx,false);
    }else if(mode==='day'){
      let d=x-drag.x,dy=y-drag.y;
      const a=drag.event;
      if(a?.id==='well'&&Math.abs(dy)>Math.abs(d))d=Math.abs(dy);
      if(a?.id==='garden'){
        const distance=Math.hypot(d,dy);
        if(distance>3&&drag.sleeper>=0){
          const first=!drag.moved;
          drag.moved=true;
          stir(drag.sleeper,.142+distance/(span()*.662),first);
        }
        return;
      }
      if(Math.abs(d)<3&&!drag.moved)return;
      drag.moved=true;
      if(a){
        const pos=clamp(drag.time+d/span()*(a.end-a.start),a.start,a.end);
        if(time!==pos)sound.rub(Math.min(.67,Math.abs(pos-time)*1276));
        pass(pos,false);
      }else seek(drag.time+d/innerWidth*.42,false);
    }else if(mode==='explore'){
      if(drag.second!==undefined){
        if(e.pointerId===drag.second){drag.x2=x;drag.y2=y}
        else {drag.px=x;drag.py=y}
        explore.zoom=clamp(drag.zoom*Math.hypot(drag.px-drag.x2,drag.py-drag.y2)/Math.max(1,drag.pinch),.87,4);
      }else{
        drag.px=x;drag.py=y;
        explore.yaw=drag.yaw+(x-drag.x)/innerWidth*(explore.street?3.11:1.66)/explore.zoom;
        explore.pitch=clamp(drag.pitch+(y-drag.y)/innerHeight*(explore.street?2.2:1.02)/explore.zoom,-1.34,1.34);
        if(!explore.street)explore.yaw=clamp(explore.yaw,-1.18,1.18);
      }
      mark();
    }
  }
  function release(e,cancel=false){
    if(!drag||(e.pointerId!==drag.id&&e.pointerId!==drag.second))return;
    const d=drag;drag=null;
    if(mode==='solve'){
      if(cancel)change(d.base,0,false);
      else if(d.moved)change(d.base,d.dx,true);
    }else if(mode==='day'){
      if(d.event){
        if(d.event.id!=='garden'){
          const a=d.event;
          if(cancel)seek(d.time);
          else if((time-a.start)/(a.end-a.start)>.94)pass(a.end,true);
        }
      }else if(!d.moved&&!cancel&&time!==1)seek(time,!d.was);
      canvas.style.cursor=moment()?'ew-resize':'grab';
    }else if(mode==='explore'){
      canvas.style.cursor='grab';
    }else if(mode==='home'||mode==='finish')canvas.style.cursor='default';
  }

  function enterExplore(){
    if(mode==='explore'){leaveExplore();return}
    if(!['home','finish','day'].includes(mode))return;
    returnMode=mode;const c=stage.art.camera;
    const street=mode==='day',was=running;
    running=false;
    explore={street,was,yaw:0,pitch:0,zoom:1,base:c.quaternion.clone(),pos:c.position.clone(),fov:c.fov,offset:c.view?.enabled?c.view.offsetY/innerHeight:0};
    hintTime=4.2;
    el('exploreTip').textContent=street?(isPortrait()?'Drag to look around · Pinch to zoom':'Drag to look · WASD to move · Q / E to rise and fall'):(isPortrait()?'Drag to turn · Pinch to zoom':'Drag to turn · Scroll to zoom');
    el('exploreTip').hidden=false;show('explore');
  }
  function leaveExplore(){
    if(mode!=='explore')return;
    running=explore.was;explore=null;keyset.clear();show(returnMode);
  }
  function look(){
    const c=stage.art.camera,v=explore;
    c.clearViewOffset();
    if(v.street){
      c.position.copy(v.pos);c.quaternion.copy(v.base);
      c.rotateY(v.yaw);c.rotateX(v.pitch);
      c.fov=2*Math.atan(Math.tan(Math.PI*v.fov/360)/v.zoom)*180/pi;
    }else{
      const zoom=Math.max(1,v.zoom),r=9.25/Math.min(1.31,zoom);
      const x=-v.yaw*4.05;
      c.position.set(x,clamp(v.pitch*2.36,-1.034,2.61),r);
      c.lookAt(x*1.29,-.415+v.pitch*2.25,0);
      const span=Math.max(13.58,6.858*c.aspect)/zoom;
      c.fov=2*Math.atan(span/(2*r*c.aspect))*180/pi;
    }
    c.updateProjectionMatrix();c.updateMatrixWorld(true);
    stage.art.draw(false);
  }
  function full(){
    if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
    else document.documentElement.requestFullscreen?.().catch(()=>{});
  }
  function mute(){
    sound.toggle();el('audio').dataset.muted=String(sound.muted);
    el('audio').setAttribute('aria-label',sound.muted?'Unmute sound':'Mute sound');
  }
  function help(){keyset.clear();guide.showModal()}
  function keydown(e){
    if(guide.open||e.altKey||e.ctrlKey||e.metaKey)return;
    const code=e.code;
    if(code==='Tab')return;
    if(e.target instanceof HTMLButtonElement&&(code==='Space'||code==='Enter'))return;
    if(e.target===scrub&&code.startsWith('Arrow'))return;
    if(e.repeat){if(code==='Space'||code.startsWith('Arrow'))e.preventDefault();return}
    sound.open();
    if(code==='Escape'){
      if(document.fullscreenElement){full();return}
      if(mode==='explore')leaveExplore();else returnHome();return
    }
    if(mode==='explore'&&['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
      e.preventDefault();keyset.add(code);return;
    }
    if(code==='KeyF')return full();
    if(code==='KeyM')return mute();
    if(code==='KeyI')return enterExplore();
    if(code==='Slash'||code==='KeyH')return help();
    if(code==='Space'||code==='Enter'){
      e.preventDefault();
      if(mode==='home')begin();
      else if(mode==='finish')day(supper,true);
      else if(mode==='day')toggleTime();
      else if(mode==='solve')studyOn();
      return;
    }
    if(mode==='solve'){
      if(code==='KeyR'){reset();return}
      if(code==='Digit1'||code==='Digit2'||code==='Digit3'){sound.tick();return choose(Number(code.at(-1))-1)}
      if(code==='ArrowUp'||code==='ArrowDown'){e.preventDefault();sound.tick();return choose((which+(code==='ArrowUp'?2:1))%3)}
      if(!drag&&!study&&(code==='ArrowLeft'||code==='ArrowRight')){
        e.preventDefault();holdTimer=0;
        keyboard={code,base:values.slice(),dx:0,d:code==='ArrowLeft'?-1:1};
        keyboard.dx=.042*keyboard.d;change(keyboard.base,keyboard.dx,false);
      }
    }else if(mode==='day'){
      const a=moment();
      if(a?.id==='garden'&&['ArrowUp','ArrowDown','ArrowRight'].includes(code)){
        e.preventDefault();
        if(code==='ArrowRight')stir(gardenChoice,1,true);
        else gardenChoice=(gardenChoice+(code==='ArrowUp'?2:1))%3;
        return;
      }
      if(code==='ArrowLeft'||code==='ArrowRight'){
        e.preventDefault();keyset.add(code);
        if(a&&code==='ArrowRight')pass(Math.min(a.end,time+.0014),false);
        else seek(time+(code==='ArrowRight'?1:-1)*.005);
      }
      if(code.startsWith('Digit')&&stops[Number(code.at(-1))-1])seek(stops[Number(code.at(-1))-1].t);
    }
  }
  function keyup(e){
    keyset.delete(e.code);
    if(e.code==='Space'||e.code==='Enter')restore();
    if(keyboard?.code===e.code&&mode==='solve'){
      const k=keyboard;keyboard=null;change(k.base,k.dx,true);
    }
  }

  function advance(dt){
    if(guide.open)return;
    if(animation){
      const a=animation;
      a.elapsed+=dt;
      let u=clamp(a.elapsed/a.duration);
      if(!a.reaction||u<.55||!a.still){
        a.step(u);mark();a.still=a.reaction&&u>=.55;
      }
      if(u===1){animation=null;a.done()}
    }else if(mode==='solve'){
      if(keyboard){
        let k=keyboard;
        k.dx+=k.d*dt*.976;
        const before=values[which];change(k.base,k.dx,false);
        if(!atRest(before)&&atRest(values[which])){keyboard=null;change(k.base,k.dx,true)}
      }else if(holdTimer>0&&!study){
        holdTimer-=dt;
        if(holdTimer<=0)choose(closestUnfinished(values,which));
      }
    }else if(mode==='day'){
      if(running){
        let then=time,t=time+dt/duration;
        let next=actions.find(a=>then<a.start&&t>=a.start);
        if(next)seek(next.start);
        else if(then<supper&&t>=supper&&!completed){
          seek(supper);
        }else pass(t,true);
      }else if(keyset.has('ArrowLeft')||keyset.has('ArrowRight')){
        const a=moment();
        if(a&&time<1&&keyset.has('ArrowRight')){
          const u=Math.min(a.end,time+dt*(a.end-a.start)*.81);
          pass(u,u===a.end);
        }else seek(time+.083*dt*(keyset.has('ArrowLeft')?-1:1));
      }
      if(time===1)for(let i=0;i<nods.length;i++){
        const n=nods[i];
        if(n.age>=2.38)continue;
        n.age=Math.min(2.38,n.age+dt);
        if(!n.settled&&n.age>=1.18&&n.peak>.12){n.settled=true;sound.settle((i-1)*.36)}
        n.height=mix(n.base,n.peak,ease(n.age/.215))*(1-ease((n.age-.97)/1.4));
        mark();
      }
    }else if(mode==='explore'){
      hintTime-=dt;
      if(hintTime<0)el('exploreTip').hidden=true;
      if(keyset.size){
        const d=dt*7.9;
        for(let code of keyset){
          if(explore.street){
            const c=stage.art.camera;
            const forward=c.getWorldDirection(new T.Vector3()),side=new T.Vector3(1,0,0).applyQuaternion(c.quaternion);
            if(code==='KeyW'||code==='ArrowUp')explore.pos.addScaledVector(forward,d);
            if(code==='KeyS'||code==='ArrowDown')explore.pos.addScaledVector(forward,-d);
            if(code==='KeyD'||code==='ArrowRight')explore.pos.addScaledVector(side,d);
            if(code==='KeyA'||code==='ArrowLeft')explore.pos.addScaledVector(side,-d);
            if(code==='KeyQ')explore.pos.y+=d;
            if(code==='KeyE')explore.pos.y-=d;
            explore.pos.clamp(new T.Vector3(-65,-7.75,-73),new T.Vector3(87,31,46));
          }else{
            if(code==='KeyW'||code==='ArrowUp')explore.zoom=clamp(explore.zoom+dt,1,4);
            if(code==='KeyS'||code==='ArrowDown')explore.zoom=clamp(explore.zoom-dt,1,4);
            if(code==='KeyD'||code==='ArrowRight')explore.yaw=clamp(explore.yaw-dt,-1.18,1.18);
            if(code==='KeyA'||code==='ArrowLeft')explore.yaw=clamp(explore.yaw+dt,-1.18,1.18);
          }
        }
        mark();
      }
    }
  }
  function draw(){
    if(!dirty)return;
    dirty=false;
    const activeMotion=!!(drag||keyboard||animation&&!animation.still||running||keyset.size);
    const nextQuick=activeMotion&&(stage.art.software||pressure>3.5)&&!manual;
    if(quick!==nextQuick){quick=nextQuick;stage.art.quality(quick)}
    if(mode==='explore'){look();return}
    if(mode==='day'){stage.time(time,0,0,time===1?nods.map(n=>n.height):undefined);return}
    let target=-1,view=poses;
    if(mode==='solve'){
      if(study)view=forGroup(current,[0,0,0]);
      else if(!atRest(values[which]))target=active();
    }
    const others=mode==='solve'&&!study&&current>0?chapter().ids.filter((id,i)=>!atRest(values[i])&&id!==target):[];
    stage.draw(view,frame,target,.96,mode==='finish'?1:0,others,animation?.reaction?animation.elapsed:0);
  }
  function listen(){
    const active=!document.hidden&&!guide.open;
    const tour=active&&mode==='day';
    const scene=tour?(running?'walk':time===1?'garden':moment()?'act':'pause'):active&&mode==='solve'?'room':'quiet';
    sound.scene(scene,time,tour?stage.travelers().world:null,stage.art.camera);
  }
  function loop(now){
    const dt=last?Math.min(stage.art.software?.67:.19,(now-last)/1000):0;
    last=now;
    if(!manual&&!document.hidden)advance(dt);
    if(dirty&&dt>0){
      pressure=clamp(pressure+(dt>.033?1.52:dt<.021?-.098:0),0,13);
      clearAt=now+120;
    }
    if(quick&&!dirty&&now>clearAt&&!animation&&!running&&!keyboard&&!keyset.size){
      pressure=Math.min(3.21,pressure);mark();
    }
    draw();listen();requestAnimationFrame(loop);
  }
  function resize(){
    rig.size(innerWidth,innerHeight);
    stage.reset();mark();
  }
  function bind(id,fn){
    el(id).addEventListener('click',e=>{if(e.detail) e.currentTarget.blur();fn(e)});
  }
  bind('play',()=>begin());bind('again',()=>begin(false));
  bind('home',returnHome);bind('audio',mute);bind('help',help);bind('fullscreen',full);
  bind('follow',()=>{sound.open();sound.click();day()});bind('continue',()=>{sound.open();sound.click();day(supper,true)});
  bind('inspect',()=>{sound.open();sound.tick();enterExplore()});bind('leave',()=>{sound.tick();leaveExplore()});
  bind('reset',reset);bind('timeline',()=>{sound.open();sound.tick();day(supper,false)});
  bind('dayPuzzle',()=>begin());bind('pause',()=>{sound.open();sound.tick();toggleTime()});
  tabs.forEach((b,i)=>b.addEventListener('click',e=>{if(e.detail)b.blur();sound.open();sound.tick();choose(i)}));
  // A swipe can suppress the next compatibility click. Dispatch once at the
  // end of a tap, keeping native keyboard clicks and range gestures intact.
  overlay.addEventListener('touchend',e=>{
    const b=e.target.closest('button');
    if(!b||b.id==='hold'||e.touches.length||!e.cancelable)return;
    const finger=e.changedTouches[0];
    if(!b.contains(document.elementFromPoint(finger.clientX,finger.clientY)))return;
    e.preventDefault();b.click();b.blur();
  },{passive:false});
  el('hold').addEventListener('pointerdown',e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);studyOn()});
  for(let event of ['pointerup','pointercancel','lostpointercapture'])el('hold').addEventListener(event,restore);
  el('hold').onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();studyOn()}};
  stops.forEach((s,i)=>{
    const b=document.createElement('button');b.textContent=s.name.replace(/^The /,'');
    b.dataset.mobile=['I','II','III','IV','V','VI'][i];b.setAttribute('aria-label',s.name);
    b.title=s.name;b.style.left=(s.t*100)+'%';
    b.onclick=e=>{if(e.detail)b.blur();sound.open();sound.tick();seek(s.t)};el('events').append(b);
  });
  scrub.onpointerdown=()=>seek(time);
  scrub.oninput=()=>seek(+scrub.value/10000);
  scrub.onchange=()=>seek(+scrub.value/10000);
  guide.addEventListener('click',e=>{if(e.target===guide){let r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()}});
  canvas.addEventListener('pointerdown',press);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',e=>release(e));
  canvas.addEventListener('pointercancel',e=>release(e,true));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(mode==='home'||mode==='finish')enterExplore();
    if(mode==='explore'){
      explore.zoom=clamp(explore.zoom*Math.exp(-e.deltaY*.0017),explore.street?.77:1,4);mark();
    }else if(mode==='day'){seek(time+e.deltaY*.00011)}
  },{passive:false});
  window.addEventListener('resize',resize);
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',keyup);
  window.addEventListener('blur',()=>{keyset.clear();keyboard=null;restore()});
  document.addEventListener('visibilitychange',()=>{last=0;listen()});
  document.addEventListener('fullscreenchange',resize);
  if(!document.fullscreenEnabled)el('fullscreen').hidden=true;
  window.advanceTime=ms=>{
    manual=true;
    let left=clamp(ms/1000,0,180);
    while(left>0){const dt=Math.min(1/60,left);advance(dt);left-=dt}
    draw();listen();last=performance.now();
  };
  window.render_game_to_text=()=>{
    const s={mode,coordinates:'CSS pixels from top left, x right y down',size:[innerWidth,innerHeight],
      help:guide.open,muted:sound.muted,finished:completed};
    if(mode==='home')Object.assign(s,{actions:['Play the painting','Follow the day','Look around'],resume:save?.current});
    if(mode==='move')s.remaining=+(animation.duration-animation.elapsed).toFixed(2);
    if(mode==='day')Object.assign(s,{time:+time.toFixed(5),playing:running,stop:stops[atStop(time)].name,stops:stops.map(s=>s.t),actions:'Drag to scrub, space to play/pause, I to explore'});
    if(moment()){
      const a=moment();
      s.interaction={id:a.id,prompt:a.prompt,dragPixels:span()};
      if(a.id==='garden')s.interaction.people=stage.sleepers().map((p,i)=>({name:names[[4,8,5][i]],at:p.map(Math.round),lift:+nods[i].height.toFixed(3)}));
      else s.interaction.progress=+((time-a.start)/(a.end-a.start)).toFixed(4);
    }
    if(mode==='solve'){
      Object.assign(s,{group:current+1,of:4,selected:names[active()],study,
        aim:'Drag to zero and release. A positive offset needs a left drag. Match all three.',unitPixels:unit(),
        people:chapter().ids.map((id,i)=>({name:names[id],at:stage.point(id).map(Math.round),offset:+values[i].toFixed(4),matched:atRest(values[i]),moves:chapter().links[i]}))});
    }
    if(mode==='explore')Object.assign(s,{zoom:explore.zoom,location:explore.street?'Jerusalem':'painting',pos:stage.art.camera.position.toArray()});
    return JSON.stringify(s);
  };
  resize();show('home');draw();
  overlay.hidden=false;el('loading').hidden=true;
  // Build each second and third pose only after the opening has painted.
  // A click can take control at any point during this work.
  const toPrepare=[-1,1].flatMap(sign=>chapters.flatMap(c=>c.ids.map(i=>()=>stage.cast[i].prepare(sign))));
  const idle=window.requestIdleCallback?.bind(window)||((fn)=>setTimeout(fn,32));
  function prepare(){
    if(drag||keyboard||running||animation){setTimeout(()=>idle(prepare),310);return}
    toPrepare.shift()?.();
    if(toPrepare.length)idle(prepare);
  }
  requestAnimationFrame(()=>idle(prepare));
  requestAnimationFrame(loop);
}

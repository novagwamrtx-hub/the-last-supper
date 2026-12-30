import * as T from 'three';
import {clamp,mix,ease,lerp,pi} from './form.js';
export const supper=.565;
export const actions=[
  {id:'well',start:.04,end:.057,prompt:'Drag right to draw water and fill the jar.'},
  {id:'table',start:.285,end:.306,prompt:'Drag right to set the bread and cups.'},
  {id:'garden',start:1,end:1,prompt:'Drag a disciple.'}
];
export const actionAt=t=>actions.find(a=>t>=a.start&&t<=a.end);
export const actionValue=(t,i)=>clamp((t-actions[i].start)/(actions[i].end-actions[i].start));
export const stops=[
  {t:actions[0].start,name:'The water carrier',caption:'Two disciples follow a man carrying a jar of water.'},
  {t:.285,name:'The upper room',caption:'They prepare the room for the Passover meal.'},
  {t:.402,name:'The arrival',caption:'In the evening, Jesus comes with the Twelve.'},
  {t:supper,name:'The supper',caption:'“One of you will betray me.”'},
  {t:.69,name:'The departure',caption:'Judas goes out into the night.'},
  {t:1,name:'The garden',caption:'Jesus and the disciples go to Gethsemane.'}
];
export const atStop=t=>t<.151?0:t<.338?1:t<.499?2:t<.634?3:t<.802?4:5;
export const duration=84;
const keys=[
 [0,[22,18,-50],[1,-3,-26],50],
 [.018,[12.24,2.38,-44.5],[5,-5.45,-34.5],52],
 [.034,[6.63,-5.23,-41.87],[6.06,-6.86,-36.6],43],
 [.04,[6.12,-5.74,-41.55],[5.98,-6.92,-36.76],43],
 [.057,[6.12,-5.74,-41.55],[5.98,-6.92,-36.76],43],
 [.066,[8.42,-5.467,-41.096],[7.42,-6.7,-35.62],49],
 [.082,[9.55,-4.83,-36.64],[8.95,-6.39,-30.47],52],
 [.105,[9.69,-4.34,-30.32],[9,-6.23,-21.39],54],
 [.139,[9.9,-4.76,-23.12],[9,-5.79,-13.93],55],
 [.163,[10.29,-4.4,-17.83],[8.86,-3.99,-9.41],53],
 [.19,[9.164,-1.543,-11.67],[9.12,-1.626,-2.62],54],
 [.22,[9.066,.526,-2.347],[9.21,-1.12,5.69],54],
 [.246,[9.68,.862,2.31],[7.96,-1.132,7.68],58],
 [.26,[9.57,.807,5.86],[5.16,-1.157,7.71],55],
 [.274,[5.954,.279,7.302],[.43,-.636,2.067],54],
 [.285,[0,3.231,6.42],[0,-1.23,1.167],48],
 [.306,[0,3.231,6.42],[0,-1.23,1.167],48],
 [.319,[-.39,1.068,2.621],[.02,-.442,-3.766],52],
 [.332,[-.14,.376,-7.77],[0,-.64,-23],57],
 [.348,[0,.372,-17.851],[3.864,-4.2,-28.05],58],
 [.362,[7.1,1.68,-17.91],[9.18,-5.87,-20.56],59],
 [.378,[10.39,-1.117,-7.868],[9.15,-5.327,-14.62],54],
 [.402,[8.128,-.258,.91],[9.085,-2.322,-6.417],48],
 [.422,[8.29,-.446,5.451],[9.26,-1.162,-.57],51],
 [.44,[8.92,-.648,9.938],[9.12,-1.324,4.382],51],
 [.455,[10.797,.18,9.88],[8.32,-1.26,6.47],55],
 [.479,[10.815,.45,9.399],[6.003,-1.09,7.211],56],
 [.494,[10.421,.298,8.231],[3.378,-.791,6.78],56],
 [.506,[5.497,.004,7.832],[1.421,-.714,1.31],50],
 [.531,[.976,.12,8.71],[.336,-.421,0],45],
 [.55,[0,0,9.25],[0,0,-1],43],
 [.587,[0,0,9.25],[0,0,-1],43],
 [.615,[-.59,.01,7.619],[-1.49,-.431,.02],38],
 [.635,[-1.386,.06,6.61],[3.218,-.74,2.898],54],
 [.651,[1.823,-.34,6.855],[7.314,-1.006,7.655],50],
 [.667,[6.735,-.484,7.704],[9.827,-1.137,4.485],54],
 [.689,[9.911,-.55,3.978],[9.12,-1.162,-2.959],49],
 [.718,[9.904,-.24,-3.812],[9,-3.776,-12.111],53],
 [.751,[7.64,-3.378,-11.935],[9.216,-6.55,-18.844],51],
 [.774,[8.786,-4.656,-18.286],[11.27,-6.22,-24.93],54],
 [.79,[11.583,-2.238,-23.576],[18.165,-6.39,-24.819],55],
 [.807,[29.381,8.269,-35.041],[40.183,-3.029,-24.943],49],
 [.817,[39.73,2.181,-29.128],[34.06,-6.525,-25.043],54],
 [.826,[40.285,-4.032,-25.43],[35.26,-6.516,-25.273],51],
 [.836,[44.157,-4.528,-25.198],[38.873,-6.698,-25.137],53],
 [.852,[50.946,-5.245,-25.76],[44.29,-6.468,-25.127],50],
 [.874,[58.64,-5.388,-28.16],[51.41,-6.88,-25.041],51],
 [.9,[66.84,-5.284,-27.269],[59.41,-6.69,-25.128],48],
 [.926,[73.16,-5.088,-28.478],[67.19,-6.468,-25.12],49],
 [.954,[77.97,-5.2,-28.357],[72.112,-6.656,-25.36],54],
 [.98,[78.962,-5.902,-28.823],[74.811,-6.739,-25.322],54],
 [1,[79.46,-5.973,-29.05],[75.56,-6.917,-25.362],47]
];
function route(t){
  let j=0;while(j<keys.length-2&&t>keys[j+1][0])j++;
  const b=keys[j],c=keys[j+1],a=keys[Math.max(0,j-1)],d=keys[Math.min(keys.length-1,j+2)];
  const dt=c[0]-b[0],u=clamp((t-b[0])/dt),s=u*u*(3-2*u);
  // Cubic Hermite with slopes expressed in timeline units. Keeps continuous
  // velocity when adjacent shots have different lengths.
  function part(k){
    return b[k].map((p,i)=>{
      let q=c[k][i],m0=(q-a[k][i])*dt/(c[0]-a[0]),m1=(d[k][i]-p)*dt/(d[0]-b[0]);
      if(b[0]===.04||b[0]===.285||b[0]===.55)m0=0;
      if(c[0]===.057||c[0]===.306||c[0]===.587)m1=0;
      if(a[k][i]===p)m0=0;
      if(d[k][i]===q)m1=0;
      return mix(p,q,s)+u*(1-u)*((1-u)*m0-u*m1);
    });
  }
  return {eye:part(1),target:part(2),angle:mix(b[3],c[3],s)};
}
export function cameraRig(art){
  const c=art.camera;
  let w=1,h=1;
  function size(width,height){
    w=width;h=height;
    art.resize(w,h);
  }
  function wide(){
    return {x:0,y:-.421,z:9.25,base:13.58,height:6.858,drift:0,high:0};
  }
  function group(chapter){
    return {x:chapter.x,y:-.483,z:6.9,base:chapter.span,height:2.924,drift:chapter.x*.45,high:.093};
  }
  function between(a,b,u){
    return Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],u)]));
  }
  function view(frame){
    c.clearViewOffset();c.rotation.set(0,0,0);
    const {x,y,z,base,height,drift,high}=frame;
    const span=Math.max(base,height*w/h);
    c.position.set(drift,high,z);
    c.fov=360/pi*Math.atan((span*h/w)/(2*z));
    c.setViewOffset(w,h,(x-drift)*w/span,(high-y)*w/span,w,h);
    c.updateProjectionMatrix();c.updateMatrixWorld(true);
  }
  function time(t,lookX=0,lookY=0){
    c.clearViewOffset();
    const {eye,target,angle}=route(t);
    if(w/h<1&&t>.272&&t<.319){
      const sweep=ease((t-.272)/.013)*(1-ease((t-.306)/.013));
      const dx=clamp((1-w/h)*2.1)*sweep*mix(-3.21,3.21,actionValue(t,1));
      eye[0]+=dx;target[0]+=dx;
    }
    if(t>.94){
      const shift=(.42-clamp((1.26-w/h)*1.32)*.179)*ease((t-.94)/.06);
      target[0]-=shift*.72;target[2]-=shift*.69;
    }
    const shutter=ease((t-.521)/.029)*(1-ease((t-.587)/.025));
    c.position.fromArray(eye);
    c.lookAt(...target);
    c.rotateY(-lookX);c.rotateX(lookY);
    let far=Math.min(88,Math.max(angle,360/pi*Math.atan(Math.tan(pi*angle/360)*1.48/(w/h))));
    c.fov=far;c.updateProjectionMatrix();
    if(shutter>0){
      const p=c.position.clone(),q=c.quaternion.clone();
      view(wide());
      let lens=c.fov,dy=c.view.offsetY;
      c.position.lerp(p,1-shutter);c.quaternion.slerp(q,1-shutter);
      c.fov=mix(far,lens,shutter);c.setViewOffset(w,h,0,dy*shutter,w,h);
    }
    c.updateProjectionMatrix();c.updateMatrixWorld(true);
  }
  function screen(position){
    const p=position.clone().project(c);
    return [(p.x+1)*w/2,(1-p.y)*h/2];
  }
  return {wide,group,between,view,time,size,screen};
}

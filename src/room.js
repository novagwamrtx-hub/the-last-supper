import * as T from 'three';
import {Form,pi,tau,sin,cos,rnd,abs,mix,clamp,ease,tint,paint,PLASTER,WOOD,WEAVE,SKY,FAR,TILE,LINEN,CLOTH,METAL,POT,GLASS,INK} from './form.js';

function beyond(b){
  const rand=rnd(1447);
  const sky=[[ -12,0xffd789],[-.5,0xffdf99],[.85,0xffebbe],[2.5,0xbdced4],[5.3,0x7295b9],[24,0x607a9c]];
  b.grid(1,sky.length-1,0,SKY,(u,v,i,j)=>[(u-.5)*68,sky[j][0],-49,1,tint(sky[j][1],1)]);
  for(let i=0;i<36;i++){
    let x=rand()*22-11,y=1+rand()*2.2;
    b.ball([x,y,-43],[.19+rand()*2,.012+rand()*.067,.065],paint(0xffebc4,0xc0cfd3,clamp((y-1)*.39)),FAR,11,4);
  }
  for(let j=0;j<7;j++){
    const far=-41+j*3.65,level=j===0?.37:-.13-j*.195;
    const c=[0x9993ad,0x737d99,0x788f93,0x899589,0x7f895d,0x919552,0x536d50][j];
    const y=x=>level+(.26+.09*sin(j))*(sin(x*1.12+j*4)+.48*cos(x*2.15+j*6)+.25*sin(x*5-j)+.118*cos(x*8.6+j))-.29*cos(x*.61);
    const irregular=Array.from({length:231},()=>rand()*.074);
    b.grid(230,2,c,FAR,(u,v,i,k)=>{
      const x=u*29-14.5;
      return [x,y(x)+irregular[i]-(k===0?8:k===1?.79:0),far+sin(x*.6)*.52,.88+.14*v+.05*sin(x)];
    });
    if(j==3||j==5){
      for(let k=0;k<74;k++){
        let x=rand()*18-9,w=.035+rand()*.29,h=.065+rand()*.23,z=far+.6,a=y(x)-.086;
        if(k%3===0){
          b.ball([x,a+.07,z],[w*.27,h*1.5,.075],tint(0x364e45,.7+rand()*.65),FAR,7,5);
        }else if(cos(x*2.8)>.06){
          let col=tint(rand()<.5?0xd4ac76:0xefcd9e,.77+rand()*.25);
          if(k%7===1)h*=2;
          b.box([x,a+h*.36,z],[w,h,.165],col,FAR);
          b.box([x,a+h*.93,z],[w+.03,.037,.19],0x914932,FAR);
          b.box([x-.02,a+h*.45,z+.09],[.026,.061,.01],0x62402d,FAR);
        }
      }
    }
  }
}

function window(b,x,w,central){
  const z=-16.25,y=1.94;
  for(let s of [-1,1]){
    const a=x+s*w/2;
    b.box([a,-.41,z-.2],[.19,4.82,.8],0xc59b64);
    b.box([a+s*.12,-.41,z+.2],[.15,4.8,.17],0x967144);
    b.box([a+s*.13,-.41,z+.306],[.055,4.8,.09],0xdbb87e);
    if(central){
      for(let i=0;i<4;i++)b.box([a+s*.08,1.71+i*.08,z+.29],[.31+i*.068,.082,.24+i*.04],i%2?0xa57a49:0xd9b575);
      b.ball([a+s*.18,1.74,z+.44],.103,0xd4ac68,PLASTER);
    }
  }
  b.box([x,y,z-.18],[w+.25,.23,.91],0xc59f6b);
  b.box([x,y+.12,z+.31],[w+.49,.115,.22],0x94613a);
  if(!central)return;
  for(let j=0;j<5;j++){
    let points=[];
    for(let i=0;i<=24;i++){
      const a=i/24*pi;
      points.push([x+(w*.5+.32+j*.058)*cos(a),2.18+(.75+j*.081)*sin(a),z+.29+j*.039,j%2?.052:.078]);
    }
    b.cord(points,[0xdbc38a,0x735235,0xb08959,0x735433,0xe6c37c][j],PLASTER,8,32);
    b.box([x,2.1+j*.05,z+.36],[w+.62+j*.121,.054,.25],j%2?0x684934:0xcfa864);
  }
}
function architecture(b){
  const lime=0x9b947d;
  for(let [a,t] of [[-6.2,-4.67],[-2.81,-1.69],[1.69,2.81],[4.67,6.2]]){
    b.box([(a+t)/2,1.24,-16.53],[t-a,8.52,.46],lime);
  }
  b.box([0,3.8,-16.53],[12.32,3.59,.46],lime);
  b.box([0,-2.36,-16.53],[12.35,1.33,.46],0x86765c);
  window(b,0,3.29,true);window(b,3.74,1.82);window(b,-3.74,1.82);
  for(let s of [-1,1]){
    const x=s*6.08;
    b.box([x+s*.1,1.26,-5.7],[.19,8.63,21.5],s==1?0xb7b9a2:0xb6ab95);
    for(let j=0;j<4;j++){
      const z=1.48-j*4.4;
      b.grid(36,12,s==1?0x52512b:0x59462b,WEAVE,(u,v)=>{
        let fold=.026*cos(u*tau*5+.6*sin(3*v))+.018*sin(u*51+v*1.1);
        return [s*(6-.046+fold),-2+v*5.58+.027*cos(u*21)*v,z-u*3.26,.94+.06*sin(u*24)];
      });
      for(let i of [0,1]){
        b.box([x-s*.16,.79,z-3.26*i],[.046,5.63,.068],0x433425,WOOD);
        b.box([x-s*.18,.79,z-3.26*i+.10*(2*i-1)],[.044,5.6,.025],0x9d8040);
        b.box([x-s*.16,-2+i*5.59,z-1.63],[.04,.071,3.32],0x473220,WOOD);
        b.box([x-s*.16,-1.917+i*5.42,z-1.63],[.03,.024,3.32],0xb58d55);
      }
    }
    for(let i=0;i<5;i++){
      b.box([x-s*.034*i,5.06+.084*i,-5.8],[.08+i*.062,.078,21.55],i%2?0x604731:0xd0b28a,WOOD);
      b.box([0,5.06+.084*i,-16.23+.053*i],[12.08,.078,.09+i*.07],i%2?0x604731:0xd0b28a,WOOD);
    }
    b.box([x-s*.064,-2.69,-5.8],[.16,.62,21.55],0x715741,WOOD);
  }
  b.box([0,5.53,-6.23],[12.32,.08,22.4],0x94846c);
  for(let i=0;i<=8;i++){
    const x=(i-4)*1.49;
    b.box([x,5.34,-5.54],[.177,.32,21.4],0x483729,WOOD);
    b.box([x,5.185,-5.54],[.242,.077,21.4],0x67513a,WOOD);
  }
  for(let i=0;i<=14;i++){
    const z=-16.2+i*1.48;
    b.box([0,5.35,z],[12.12,.25,.164],0x493828,WOOD);
    b.box([0,5.24,z],[12.12,.074,.211],0x69513a,WOOD);
    for(let j=0;j<8;j++){
      b.box([(j-3.5)*1.49,5.47,z+.74],[1.158,.085,1.14],0xaf9771,WOOD);
    }
  }
  b.box([0,-3.036,-4.5],[12.32,.07,24],0xad885f,TILE);
  for(let i=-2;i<=2;i++) b.box([i*3,-2.996,-4.45],[.162,.007,23.5],0xd4b990);
  for(let j=0;j<7;j++)b.box([0,-2.995,1.1-j*3.0],[12.23,.007,.13],0xd4b990);
}

function trestle(b,x){
  for(let z of [.565,1.78]){
    b.box([x,-1.59,z],[.64,.24,.25],0x694225,WOOD);
    b.box([x,-1.71,z],[.74,.055,.29],0xb98948,WOOD);
    for(let s of [-1,1]){
      b.box([x+s*.263,-2.34,z],[.16,1.4,.202],0x7c4523,WOOD,[0,0,.29*s]);
      b.box([x+s*.263,-2.34,z+.106],[.079,1.4,.025],0xc18946,WOOD,[0,0,.29*s]);
      b.box([x+s*.454,-2.944,z],[.221,.105,.25],0x734324,WOOD);
      b.cord([[x,-1.85,z+.09,.045],[x+s*.085,-2.022,z+.09,.057],[x+s*.28,-2.12,z+.09,.046],[x+s*.31,-2.27,z+.09,.023]],0xb48043,WOOD,7,11);
      b.ball([x+s*.116,-2.084,z+.127],.037,0xe1b35e,METAL,8,5);
    }
    b.ball([x,-1.95,z+.14],[.06,.143,.044],0xd59f54,WOOD);
  }
}
function linen(b){
  for(let x of [-3.76,-1.27,1.27,3.76])trestle(b,x);
  b.box([0,-1.434,1.158],[9.89,.16,1.643],0x684527,WOOD);
  const cloth=0xf9eedb;
  function folds(x,t){return .012*cos(13.45*x+.25*sin(5*t))+.005*sin(39*x-.7*t)+.028*Math.pow(Math.max(0,cos(13.45*x)),12)}
  // The top and fall share their entire edge. No light can pass between them.
  b.grid(344,91,cloth,LINEN,(u,v,i,j)=>{
    const x=(u-.5)*9.96;
    if(j<=55){
      const along=j/55,z=mix(.24,2.043,along);
      const y=-1.324+.003*sin(33*z+sin(7*x))-.003*folds(x,along)+.0045*cos(x*13.45)+.004*along**20;
      return [x,y,z,.99-.073*Math.pow(Math.max(0,cos(13.45*x)),23)];
    }
    const t=(j-55)/36;
    let y=-1.317-.646*t;
    let f=folds(x,t),z=2.052+f*Math.pow(t,.63)+.005*sin(25*t+f*10);
    y+=t*t*(.011*sin(6.6*x)-.027*(x/5)**4)-.016*abs(sin(t*pi*3));
    z+=.018*sin(pi*Math.pow(t,.3))+.026*t**18;
    return [x,y,z,.973+.04*cos(4*pi*t)-.088*f*13];
  });
  for(let s of [-1,1]){
    b.grid(48,22,cloth,LINEN,(u,v)=>{
      let z=.25+1.79*u,x=s*(4.97+.026*sin(30*u)*v+.043*v);
      return [x,-1.319-(.65+.24*sin(u*pi))*v,z];
    });
    let x=4.96*s;
    b.cord([[x,-1.355,2.04,.02],[x+s*.025,-1.71,2.064,.074],[x,-1.965,2.07,.049],[x+s*.031,-2.1,2.055,.052],[x+s*.066,-2.38,2.04,.064],[x+s*.104,-2.51,2.04,.008]],cloth,LINEN,24,27,{fold:(a,v)=>1+.19*sin(6*a+v*7)});
    b.ball([x,-2.014,2.06],[.093,.083,.086],cloth,LINEN);
  }
}

function dish(b,x,z,r,food,rand){
  b.at([x,-1.307,z],null,()=>{
    b.loft([[0,.001],[0,r*.64],[.027,r*.8],[.051,r],[.059,r],[.064,r*.963],[.052,r*.89],[.02,r*.74],[.017,.001]],0xc8c1ae,POT,32);
    b.loft([[.05,r*.986],[.059,r*1.009],[.065,r*.982],[.061,r*.952]],0x787263,METAL,32);
    b.loft([[.018,r*.738],[.027,r*.779]],0x8c8380,POT,32);
    if(food){
      b.ball([0,.021,0],[r*.723,.023,r*.69],food===1?0xbc7941:0x836534,POT,21,6);
      if(food===1){
        for(let i=0;i<4;i++) b.ball([(i-1.5)*r*.268,.049+rand()*.024,.003],[r*.124,.043,r*.54],tint(0xcc7332,.9+rand()*.28),CLOTH,12,6,[0,.36,0]);
      }else{
        for(let i=0;i<15;i++){
          let a=rand()*tau,d=rand()*r*.59;
          b.ball([d*cos(a),.058,d*sin(a)],[.042,.037,.055],rand()<.44?0x797334:0xbda354,POT,8,5);
        }
      }
    }
  });
}
function loaf(b,x,z,r,rand){
  const turn=(rand()-.5)*1.47, crust=tint(0xb07942,.8+rand()*.32);
  b.at([x,-1.32,z],[0,turn,0],()=>{
    const surface=(a,dist)=>{
      const q=1+.061*cos(3*a+turn*6)+.041*sin(5*a+3*x);
      const h=.68*Math.pow(Math.max(0,1-dist*dist),.61);
      return [1.32*dist*sin(a)*r*q,r*h*(1+.054*cos(a*4+x)*dist),.862*dist*cos(a)*r*q];
    };
    b.grid(28,11,crust,CLOTH,(u,v)=>{
      const a=u*tau,p=surface(a,1-v*.999);
      const light=.69+.39*Math.sqrt(v)+.10*sin(7*a+x)*sin(v*pi)+.067*cos(19*a+v*9);
      return [...p,light,paint(crust,0xe3bd81,v*v*.4)];
    },true);
    for(let j=-1;j<2;j++){
      b.grid(12,4,0xe2ba80,CLOTH,(u,v)=>{
        const m=(u-.5)*(1.43-.3*abs(j)),f=sin(pi*u);
        const l=j*.329+m*.33+(v-.5)*.136*f;
        const p=surface(Math.atan2(l,m),Math.hypot(l,m));
        p[1]+=.001+.005*f*(1-sin(pi*v));
        return [...p,.91+.15*v-.16*sin(2*pi*v)];
      });
    }
  });
}
function glass(b,x,z,r=.063){
  b.at([x,-1.317,z],null,()=>{
    b.loft([[.003,.002],[0,.049],[.017,.056],[.029,.041],[.064,.045],[.104,r],[.142,r*1.07],[.15,r*1.06],[.148,r*.97],[.12,r*.94]],0xb1a79a,GLASS,18);
    b.loft([[.056,.048],[.113,r*1.055],[.115,.001]],0x852d28,GLASS,18);
    b.loft([[.146,r*1.1],[.152,r*1.1],[.154,r*.95]],0xfff2d3,GLASS,18);
    b.line([-.032,.058,.041],[-.048,.142,.049],.006,0xfff9df,INK,5);
  });
}
// Soft contact on the horizontal cloth. A small plan of the settings is
// cheaper than a second shadow pass. Palm and finger contacts follow the pose.
function linenShadows(mat){
  const w=800,h=160,pixels=new Uint8Array(w*h),base=new Uint8Array(w*h);
  const tex=new T.DataTexture(pixels,w,h,T.RedFormat);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  mat.uniforms.contacts.value=tex;
  let items=[];
  function stamp(map,x,z,r,s,opacity){
    const cx=(x+5)*80,cz=(z-.2)*80,rx=r*80,rz=s*80;
    for(let j=Math.max(0,Math.floor(cz-rz));j<Math.min(h,cz+rz);j++){
      const y2=((j+.5-cz)/rz)**2;
      for(let i=Math.max(0,Math.floor(cx-rx));i<Math.min(w,cx+rx);i++){
        const k=i+w*j,d=1-y2-((i+.5-cx)/rx)**2;
        if(d>0)map[k]=Math.max(map[k],opacity*d*d);
      }
    }
  }
  function setting(x,z,r,s=r,mesh){
    if(mesh)items.push({x,z,r,s,mesh});
    else stamp(base,x+.01,z,r*1.69,s*1.69,133);
  }
  const p=new T.Vector3();
  function project(cast,seated){
    pixels.set(base);
    for(const {x,z,r,s,mesh} of items){
      if(!mesh.visible)continue;
      let a=clamp(1-mesh.position.y*5);
      stamp(pixels,x+mesh.position.x+.01,z+mesh.position.z,r*1.69,s*1.69,139*a);
    }
    if(seated)for(const person of cast)for(const hand of person.hands){
      if(!hand.visible)continue;
      for(let j=0;j<4;j++){
        p.set(0,.098*j,j>.5?.026:0).applyQuaternion(hand.quaternion).add(hand.position);
        let a=clamp(1-(p.y+1.278)*4.3);
        if(a>0){
          const r=.172+.105*(1-a);
          stamp(pixels,p.x+.019,p.z-.011,r,r,108*a);
        }
      }
    }
    tex.needsUpdate=true;
  }
  return {project,setting};
}
// All bread and cups occupy the same geometry after preparation. Sort the
// index ranges so a scrub need only reveal the part of the row already set.
function rowOfSettings(scene,mat,contacts){
  const form=new Form(),list=[];
  function add(x,z,r,s,fn){
    const item={x,z,position:new T.Vector3(),visible:true,first:form.p.length,index:form.idx.length};
    fn(form);
    item.last=form.p.length;item.end=form.idx.length;
    list.push(item);contacts.setting(x,z,r,s,item);
  }
  function finish(){
    list.sort((a,b)=>a.x-b.x);
    form.idx=list.flatMap(o=>form.idx.slice(o.index,o.end));
    const mesh=form.mesh(scene,mat),attr=mesh.geometry.attributes.position,rest=attr.array.slice();
    mesh.geometry.boundingSphere.radius+=2;
    let previous=1;
    return t=>{
      if(previous===t)return false;
      previous=t;
      let size=0;
      for(const o of list){
        const u=clamp((t-(o.x+4.42)*.095)/.136);
        o.visible=u>0;
        if(!o.visible)continue;
        size+=o.end-o.index;
        const reach=1-ease(u),z=(1.99-o.z)*reach;
        if(z===o.position.z)continue;
        o.position.set(-.062*reach,.18*reach+.023*sin(u*pi),z);
        for(let j=o.first;j<o.last;j+=3){
          attr.array[j]=rest[j]+o.position.x;
          attr.array[j+1]=rest[j+1]+o.position.y;
          attr.array[j+2]=rest[j+2]+o.position.z;
        }
      }
      mesh.geometry.setDrawRange(0,size);
      attr.needsUpdate=true;
      return true;
    };
  }
  return {add,finish};
}
export function room(scene,mat){
  const contacts=linenShadows(mat);
  const settings=rowOfSettings(scene,mat,contacts);
  const rand=rnd(3918);
  let b=new Form();
  b=new Form();architecture(b);b.mesh(scene,mat).layers.set(1);
  b=new Form();linen(b);b.mesh(scene,mat);
  b=new Form();
  for(let i of [-4.6,-3.85,-3.17,-2.07,-1.12,0,1.13,2.1,2.86,3.72,4.57]){
    dish(b,i,.809,.187,0,rand);contacts.setting(i,.809,.187);
  }
  for(let [x,z,r,f] of [[-4.55,1.55,.238,0],[-2.94,1.46,.346,1],[.019,1.6,.344,0],[2.76,1.44,.32,2],[4.05,1.54,.21,0]]){
    dish(b,x,z,r,f,rand);contacts.setting(x,z,r);
  }
  for(let [x,z] of [[-4.42,1.84],[-3.73,1.82],[-3.32,1.37],[-2.36,1.72],[-1.85,1.8],[-1.36,1.635],[-.84,1.812],[-.39,1.66],[.41,1.77],[.992,1.9],[1.24,1.679],[1.895,1.73],[2.51,1.93],[2.991,1.826],[3.58,1.126],[4.132,1.91],[4.55,1.263]]){
    const r=.084+rand()*.047;
    settings.add(x,z,r*1.32,r*.9,b=>{
      loaf(b,x,z,r,rand);
      for(let i=0;i<6;i++)b.ball([x+.292*(rand()-.5),-1.303,z+.22*(rand()-.5)],.005+.008*rand(),0xca8b42,WOOD,5,3);
    });
  }
  for(let [x,z] of [[-4.36,1.076],[-3.814,1.254],[-3.4,1.12],[-2.31,1.325],[-1.68,1.398],[-1.02,1.13],[.524,1.04],[1.004,1.07],[1.494,1.557],[2.187,1.161],[3.409,1.356],[3.91,1.084],[4.24,1.563],[4.64,1.732]]){
    settings.add(x,z,.073,.073,b=>glass(b,x,z));
  }
  for(let [x,z] of [[-3.57,1.186],[1.351,1.6],[3.26,1.067],[-4.159,1.321]]){
    contacts.setting(x,z,.084);
    b.at([x,-1.312,z],null,()=>{
      b.loft([[0,.001],[.009,.069],[.095,.084],[.143,.047],[.219,.025],[.232,.039],[.252,.026],[.241,.013]],0xd7d5be,GLASS,18);
      b.loft([[.007,.06],[.089,.088],[.097,.002]],0x6a2a27,GLASS,18);
    });
  }
  b.mesh(scene,mat);
  return {...contacts,prepare:settings.finish()};
}

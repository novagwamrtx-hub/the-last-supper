import {Form,rnd,tau,pi,sin,cos,abs,min,max,sqrt,mix,clamp,tint,paint,plus} from './form.js';
export const GROUND=-8.7;
const WALL=14,ROAD=15,BLOCK=16,BEAM=17,TERRA=18,LEAF=19,CLOTH=20,SKY=21,STRIPE=22,LIT=23,WATER=24,HILL=25;
const limestone=0xe6c79c,white=0xf5dfbb,shade=0x8c694d,ashlar=0xc89b72,umbria=0x543b2b,wood=0x825331,umber=0x33231e;
const masonry=[0xf1d3aa,0xeed6aa,0xe5bd91,0xf1d8b8,0xffe6be,0xe5c6a0,0xe8c5a6];
const dye=[0x80382a,0x457679,0xdfa33c,0xa5432d,0xdec493,0x385265,0x8e4d3d];
const pick=(rand,pool)=>pool[Math.floor(rand()*pool.length)];
function pot(b,x,y,z,s,c=0xb76139,handles=true){
  b.at([x,y,z],null,()=>{
    b.loft([[0,.176],[.06,.166],[.26,.267],[.49,.282],[.63,.196],[.715,.103],[.78,.094],[.795,.131],[.848,.129],[.84,.086],[.726,.066],[.704,.001]],c,TERRA,14);
    b.loft([[.69,.105],[.699,.13],[.709,.112]],tint(c,.69),TERRA,14);
    if(handles)for(let k of [-1,1]){
      b.cord([[k*.105,.724,0,.026],[k*.224,.744,0,.033],[k*.273,.658,0,.026],[k*.245,.535,0,.03]],c,TERRA,6,9);
    }
  },[s,s,s]);
}
export {pot};
function basket(b,x,y,z,s,produce,rand){
  b.at([x,y,z],null,()=>{
    b.loft([[0,.321],[.31,.418],[.424,.451],[.45,.42],[.4,.396],[.392,.001]],0xba8343,TERRA,18);
    for(let i=0;i<4;i++)b.loft([[i*.129,.33+i*.04],[i*.129+.035,.338+i*.04]],0x89572e,BEAM,16);
    for(let j=0;j<20;j++){
      const a=j*2.39,d=.329*sqrt(j/20);
      b.ball([d*cos(a),.426+.135*(1-d*2.75),d*sin(a)],[.083,.076,.085],tint(produce,.82+.31*rand()),LEAF,7,5);
    }
  },[s,s,s]);
}

function palm(b,x,z,h,rand){
  b.at([x,0,z],[0,rand()*tau,0],()=>{
    const k=rand()-.5;
    b.cord([[0,0,0,.266],[k*.52,h*.27,0,.199],[k,h*.64,.1,.152],[k,h,.15,.167]],0x7d5633,BEAM,8,14,{fold:(a,v)=>1+.084*cos(41*v)});
    for(let j=0;j<12;j++){
      let a=j*2.4,r=1.54+rand()*.84,y=1.63-r*.79+rand()*.79;
      const col=tint(0x687045,.65+rand()*.65);
      b.grid(4,17,col,LEAF,(u,t,i,l)=>{
        let w=(u-.5)*.81*sin(pi*t)**.54*(l%2?.66:1.);
        const f=t*r;
        return [k+f*cos(a)+w*sin(a),h+y*t+1.23*sin(pi*t)-.58*abs(w)-.58*t*t,.15+f*sin(a)-w*cos(a),.85+.22*t-.19*abs(w)];
      });
    }
  });
}
function cypress(b,x,z,h,rand){
  let a=rand()*.22;
  b.line([x,0,z],[x,h*.6,z],.085,wood,BEAM);
  b.at([x,0,z],null,()=>{
    b.loft([[.48,.04],[h*.26,.48],[h*.47,.55],[h*.73,.34],[h*.87,.18],[h,.012]],tint(0x314d37,.74+rand()*.59),LEAF,11,(p,t,v)=>[p[0]+a*v,p[1]+rand()*.18,p[2]+rand()*.08,.69+rand()*.37+.17*v]);
  });
}
export function olive(b,x,z,h,rand,full=true){
  b.at([x,0,z],[0,rand()*tau,0],()=>{
    const bark=0x604733;
    b.cord([[0,-.12,0,.516],[.19,.55,.084,.331],[-.079,1.31,.15,.268],[-.26,1.73,.056,.195],[.042,2.4,.103,.071]],bark,BEAM,10,12,{fold:(a,t)=>1+.16*sin(a*5+t*4)});
    for(let j=0;j<(full?7:4);j++){
      const a=j*2.4,d=.83+rand()*1.23,X=cos(a)*d,Z=sin(a)*d,Y=3+rand()*1.02-d*.254;
      let p=[X,Y,Z];
      b.cord([[0,1.02,.08,.173],[X*.48,1.65+rand()*.3,Z*.39,.117],[X*.59,2.12,Z*.63,.075],[X,Y,Z,.023]],tint(bark,.85+rand()*.27),BEAM,8,10);
      let color=pick(rand,[0x51673e,0x52613e,0x657040,0x73845a,0x595c38]);
      for(let m=0;m<(full?11:3);m++){
        let dx=rand()-.5,dz=rand()-.5;
        let r=m===0?.97:.34+.42*rand();
        const pos=[X+dx*1.61,Y+rand()*.743-.35,Z+dz*1.59];
        b.ball(pos,[r,r*(.44+rand()*.21),r*.74],tint(color,.75+.43*rand()),LEAF,8,5,[dx*.56,rand()*pi,dz*.61]);
        if(full) for(let j=0;j<12;j++){
          let s=rand()*tau;
          let A=plus(pos,[r*sin(s),.08+.31*rand(),.66*r*cos(s)]);
          b.grid(1,1,tint(0x879461,.66+.53*rand()),LEAF,(u,t)=>[A[0]+.23*t*sin(s)+.078*u*cos(s),A[1]+t*(.09+.19*dx)-.085*u,A[2]+.23*t*cos(s)-.078*u*sin(s)]);
        }
      }
    }
  },[h,h,h]);
}

function arch(b,x,y,z,w,h,d,c,detail=13){
  // Separate wedge-shaped voussoirs around a true opening.
  const r=w*.5,thick=w*.126;
  b.at([x,y,z],null,()=>{
    for(let s of [-1,1]){
      b.box([s*(r+thick*.5),h*.5,0],[thick,h,d],c,BLOCK);
      b.box([s*(r+thick*.5),h-.09,0],[thick+.12,.227,d+.17],tint(c,1.1),BLOCK);
      b.box([s*(r+thick*.5),.19,0],[thick+.14,.38,d+.114],tint(c,.86),BLOCK);
    }
    for(let i=0;i<detail;i++){
      const a=(i+.5)*pi/detail;
      const k=r+thick*.5;
      b.box([k*cos(a),h+k*sin(a),0],[thick*(i===(detail-1)/2?1.27:1),pi*(r+thick*.74)/detail,d+(i%2?.019:.05)],tint(c,.92+.09*sin(i*35)),BLOCK,[0,0,a]);
    }
  });
}
function lantern(b,x,y,z){
  b.box([x,y,z],[.226,.381,.237],0xffb551,LIT);
  for(let i of [-1,1])b.box([x,y+.205*i,z],[.291,.08,.291],umbria,BEAM);
  b.line([x,y+.216,z],[x,y+.576,z],.023,umber,BEAM);
}
function facade(b,w,h,rand,door,fine){
  const n=Math.max(1,Math.floor(w/2.26)),stories=Math.max(1,Math.round(h/3.76));
  for(let j=0;j<stories;j++){
    const a=rand()<.43;
    for(let i=0;i<n;i++){
      let u=w*((i+.5)/n-.5),y=(j+.563)*h/stories;
      if(!j&&door&&i===Math.floor(n/2)){
        b.box([u,1.38,.054],[1.68,2.803,.132],0x37221c,BEAM);
        for(let l=-3;l<=3;l++)b.box([u+.209*l,1.322,.121],[.207,2.661,.066],tint(wood,.77+.28*rand()),BEAM);
        for(let k of [-1,1]){
          b.box([u+k*.868,1.4,.13],[.231,2.8,.29],ashlar,BLOCK);
          b.box([u,1.32+k*.85,.169],[1.51,.115,.067],0x583827,BEAM);
        }
        b.box([u,2.826,.11],[2.12,.286,.39],limestone,BLOCK);
        b.box([u,.092,.35],[2.23,.186,.75],ashlar,BLOCK);
        if(fine&&a)lantern(b,u+1.1,2.2,.43);
        continue;
      }
      if(!j&&!door&&!a)continue;
      let width=.52+rand()*.351,H=width*(a?1.35:1.04);
      let light=rand()<.19;
      b.box([u,y,.03],[width,H,.101],light?0xffbe6e:0x271f1a,light?LIT:BEAM);
      b.box([u,y-H*.5,.087],[width+.22,.157,.301],limestone,BLOCK);
      if(fine){
        b.box([u,y+H*.5,.082],[width+.27,.166,.22],tint(wood,.85),BEAM);
        for(let s of [-1,1]){
          b.box([u+width*.29*s,y,.102],[.044,H,.043],0x64472c,BEAM);
          if(a)b.box([u+s*width*.748,y,.124],[width*.435,H,.072],0x86552e,BEAM,[0,-s*.174,0]);
        }
      }
    }
  }
}
function house(b,x,z,w,d,h,rand,fine=false){
  const c=pick(rand,masonry);
  b.at([x,0,z],null,()=>{
    b.box([0,h*.5,0],[w,h,d],c,WALL);
    b.box([0,h-.136,0],[w+.213,.32,d+.234],tint(c,.9),BLOCK);
    b.box([0,.374,0],[w+.17,.763,d+.179],tint(c,.76),BLOCK);
    for(let i=0;i<4;i++){
      let a=i*pi*.5,r=i%2?w*.5:d*.5,s=i%2?d:w;
      b.at([sin(a)*r,0,cos(a)*r],[0,a,0],()=>{
        b.box([0,h+.221,0],[s+.13,.53,.26],tint(c,.975),WALL);
        if(!fine&&rand()<.54)return;
        facade(b,s,h,rand,fine&&i%2===0,fine);
        if(fine&&rand()<.42){
          let y=h-1.024;
          for(let l=-3;l<=3;l++)b.box([s*.12*l,y,0],[.128,.128,.86],wood,BEAM);
          let col=pick(rand,dye),drop=1+rand()*1.5;
          b.grid(17,11,col,CLOTH,(u,t)=>[(u-.5)*1.46,h+.55-drop*t+.062*sin(u*6),.184+.045*cos(28*u)+.088*sin(t*4),t>.83&&t<.96?1.32:1]);
        }
      });
    }
    if(rand()<.52){
      let r=Math.min(w,d);
      b.box([-.13*w,h+.738,.1*d],[r*.477,1.541,r*.423],tint(c,.98),WALL);
      b.box([-.13*w,h+1.55,.1*d],[r*.501,.159,r*.457],tint(c,.88),BLOCK);
      b.box([-.13*w,h+.716,.1*d+r*.222],[.735,1.439,.08],umbria,BEAM);
    }
    if(fine){
      pot(b,w*.255,h+.051,.32*d,.79,0x9b5431);
      pot(b,w*.359,h+.046,.22*d,1.08,0xaa633c);
      let p=[w*.315,h+.126,-.25*d];
      b.box(p,[1.615,.18,1.9],pick(rand,dye),CLOTH);
    }
  });
}
function well(b){
  b.at([5.61,0,-36.5],null,()=>{
    b.loft([[.02,1.97],[.147,1.97],[.176,1.69],[.208,.001]],0xb19774,BLOCK,24);
    for(let j=0;j<3;j++)for(let i=0;i<16;i++){
      let a=(i+.5*(j%2))*tau/16;
      b.box([1.13*sin(a),.368+.321*j,1.13*cos(a)],[.473,j===2?.29:.324,j===2?.384:.312],tint(limestone,.79+.153*sin(i*13+j)),BLOCK,[0,a,0]);
    }
    b.loft([[.87,.001],[.873,1.03]],0x538294,WATER,28);
    for(let s of [-1,1]){
      b.box([s*1.39,1.89,0],[.204,3.8,.196],wood,BEAM);
      b.box([s*1.06,3.292,0],[.109,1.096,.154],umbria,BEAM,[0,0,s*.723]);
    }
    b.box([0,3.859,0],[3.46,.22,.266],umber,BEAM);
    b.line([-1.87,2.826,0],[1.57,2.826,0],.113,wood,BEAM,12);
    for(let i=-5;i<5;i++)b.line([i*.077,2.827,0],[i*.077+.061,2.827,0],.158,0xbe9359,BEAM,10);
    pot(b,-1.47,.12,-.67,1.21);pot(b,-1.52,.12,.317,.88,0x9b5836);
  });
}
function market(b,x,z,turn,rand,i){
  b.at([x,0,z],[0,turn,0],()=>{
    let color=dye[i%dye.length];
    for(let s of [-1,1]){
      b.line([s*2.28,0,1.76],[s*2.28,3.19,1.76],.066,wood,BEAM);
      b.line([s*2.28,0,-1.2],[s*2.28,3.7,-1.2],.067,wood,BEAM);
      b.line([s*2.28,3.07,1.85],[s*2.28,3.56,-1.259],.067,wood,BEAM);
    }
    b.line([-2.42,3.064,1.781],[2.42,3.064,1.781],.069,wood,BEAM);
    b.grid(48,15,color,STRIPE,(u,v)=>[4.64*(u-.5),3.64-.48*v-.293*sin(pi*v)-.182*sin(pi*u)+.065*cos(33*u),-1.25+3.156*v]);
    b.grid(48,3,color,STRIPE,(u,v)=>[4.64*(u-.5),3.16-.182*sin(pi*u)+.065*cos(33*u)-v*(.34+.076*sin(25*u)),1.9+.053*v]);
    b.box([0,.507,.837],[4.12,.968,1.27],0x835032,BEAM);
    b.box([0,1,.837],[4.323,.161,1.468],0xbb8143,BEAM);
    let list=[0xb54726,0x93a044,0xe6b346,0x443446,0xaa7140];
    for(let j=0;j<4;j++)basket(b,(j-1.5)*.983,1.07,.91,.98,list[(i+j)%list.length],rand);
    for(let j=0;j<4;j++)pot(b,-1.88+j*.49,.0,1.947,.7+rand()*.446,pick(rand,[0xb5613a,0xbb7448,0xc98a52]));
  });
}

// The upper story uses exactly the same origin as the thirteen figures.
function upperRoom(b){
  b.box([0,2.77,-2.62],[12.62,5.63,27.18],0xb99a70,BLOCK);
  b.box([0,5.552,-2.62],[12.84,.184,27.44],limestone,BLOCK);
  b.box([0,14.24,-2.62],[12.95,.392,27.76],0xefd6ae,BLOCK);
  b.box([0,10.03,11.06],[12.72,8.94,.39],0xe9c8a0,WALL);
  b.box([-6.347,10,-2.64],[.269,8.52,27.81],limestone,WALL);
  b.box([6.328,10,-5.665],[.262,8.52,21.73],0xd3ac84,WALL);
  b.box([6.249,10,10.47],[.341,8.52,1.31],limestone,WALL);
  b.box([6.249,12.126,7.503],[.34,4.173,4.821],limestone,WALL);
  b.box([0,5.661,8.05],[12.69,.048,5.77],0xb7946e,BLOCK);
  b.box([0,14.026,8.053],[12.69,.406,5.77],0x795431,BEAM);
  b.box([0,10,10.752],[12.11,8.79,.154],0xd6b289,WALL);
  b.box([-6.15,10,8],[.181,8.8,6.27],0xc3a17a,WALL);
  for(let i=0;i<5;i++){
    b.box([0,13.72,5.68+i*1.153],[12.26,.28,.279],0x593b2b,BEAM);
  }
  for(let s of [-1,1]){
    b.box([s*6.23,14.818,-2.64],[.352,.771,27.47],white,WALL);
    b.box([0,14.818,-2.64+s*13.583],[12.62,.771,.312],limestone,WALL);
  }
  for(let i=0;i<9;i++){
    let z=-14.62+i*2.35;
    b.box([6.418,11.01,z],[.09,1.13,.439],0x503624,BEAM);
    b.box([6.498,10.4,z],[.327,.16,.695],0xe9cba4,BLOCK);
  }
  b.at([6.39,5.7,7.52],[0,pi/2,0],()=>{
    for(let s of [-1,1]){
      b.box([s*2.29,2.13,0],[.318,4.32,.358],0xbd976c,BLOCK);
      b.box([s*2.12,2,-.12],[.18,4,1.457],0x77412b,BEAM,[0,-s*.287,0]);
    }
    b.box([0,4.286,0],[5.16,.33,.41],0x6a462c,BEAM);
    lantern(b,1.824,3.239,.447);
  });
  // Open loggia, with a continuous flight of 24 limestone steps.
  b.box([9.16,2.79,3.74],[5.87,5.613,14.75],ashlar,BLOCK);
  b.box([9.16,5.58,3.74],[6.02,.244,14.91],white,BLOCK);
  for(let i=0;i<24;i++){
    let h=5.7*(i+1)/24,z=-16.11+(i+.5)*.52;
    b.box([9.175,h/2,z],[5.73,h,.53],i%2?0xe1bb87:0xeac899,BLOCK);
    for(let s of [-1,1])b.box([9.175+s*2.665,h+.248,z],[.411,.612,.527],0xbc905e,BLOCK);
  }
  b.box([11.886,6.044,3.67],[.399,.711,14.747],limestone,BLOCK);
  for(let i=0;i<4;i++){
    const z=-3.257+i*4.63;
    b.box([11.76,8.12,z],[.439,4.91,.488],white,BLOCK);
    b.box([11.76,10.32,z],[.621,.173,.677],ashlar,BLOCK);
    b.box([9.239,10.51,z],[6.06,.24,.218],wood,BEAM);
  }
  for(let i=0;i<20;i++)b.box([9.2,10.709,-3.35+i*.751],[6.034,.215,.23],0x805831,BEAM);
  b.box([11.722,10.58,3.864],[.35,.206,15.1],0x734728,BEAM);
  pot(b,7.22,5.7,-2.1,1.68);pot(b,7.46,5.7,-1.2,1.03,0xac6c39);
  pot(b,7.63,5.7,4.4,1.32);pot(b,7.2,5.7,4.94,.773);
  pot(b,10.77,5.7,9.81,1.82);
  // Upper-story window reveals line up with the three openings inside.
  for(let [a,t] of [[-6.46,-4.67],[-2.81,-1.69],[1.69,2.81],[4.67,6.46]]){
    b.box([(a+t)/2,10.01,-16.773],[t-a,8.331,.162],limestone,WALL);
  }
  b.box([0,6.376,-16.773],[12.853,1.485,.162],ashlar,BLOCK);
  b.box([0,12.454,-16.773],[12.853,3.52,.162],limestone,WALL);
  b.box([0,7.066,-16.88],[12.941,.16,.454],0xbb8556,BLOCK);
  for(let i=0;i<6;i++)b.box([(i-2.5)*1.893,2.7,-16.298],[.683,1.49,.332],0x513121,BEAM);
}
function bastion(b,x,z,h){
  b.box([x,h/2,z],[6.13,h,6.62],0xcda77e,BLOCK);
  b.box([x,h-.355,z],[6.49,.619,7.02],limestone,BLOCK);
  for(let j=0;j<4;j++)b.at([x,h,z],[0,j*pi/2,0],()=>{
    for(let i=-1;i<2;i++){
      b.box([i*1.78,.498,3.1],[1.095,1.049,.77],limestone,BLOCK);
      b.box([i*1.78,-2.47,3.329],[.229,1.51,.114],0x5e493a,BEAM);
    }
  });
}
function fort(b){
  for(let [a,t] of [[-81,-28.19],[-21.81,54]]){
    b.box([44,4,(a+t)/2],[2.67,8,t-a],0xd2ae81,BLOCK);
    b.box([44,7.927,(a+t)/2],[3.16,.51,t-a],limestone,BLOCK);
    for(let k=a+.72;k<t;k+=2.34)b.box([45.03,8.521,k],[.92,1.112,1.23],ashlar,BLOCK);
  }
  for(let z of [-75,-52,-31.6,-18.4,1,25,50])bastion(b,44,z,12.8);
  b.at([44,0,-25],[0,pi/2,0],()=>{
    arch(b,0,0,0,5.42,3.81,4.84,0xebc99e,19);
    b.box([0,7.77,0],[7.493,1.226,4.57],ashlar,BLOCK);
    b.box([0,8.42,0],[7.603,.36,4.91],white,BLOCK);
    for(let s of [-1,1]){
      b.box([s*2.49,2.623,1.47],[.263,5.3,2.357],0x58341e,BEAM,[0,-s*.138,0]);
      b.box([s*2.478,2.644,2.411],[.29,.19,2.25],0x95623c,BEAM);
      lantern(b,s*2.173,3.497,-2.721);
    }
    for(let j=-5;j<=5;j++){
      let x=j*.25,y=5.982-abs(j)*.141;
      b.box([x,y+.494,-2.43],[.225,.918,.182],0x603826,BEAM);
    }
  });
  b.box([-17,4,-78],[122,8,2.87],limestone,BLOCK);
  b.box([-68,4,-11],[2.72,8,133],limestone,BLOCK);
  for(let i=-3;i<=2;i++)bastion(b,i*19.56,-78,10.35);
  b.box([-17,4,52],[122,8,2.84],ashlar,BLOCK);
}
function temple(b){
  b.at([-20.7,0,-58.225],null,()=>{
    b.box([0,2.773,0],[36.2,5.545,26.26],limestone,BLOCK);
    for(let s of [-1,1]){
      b.box([0,6.065,s*12.934],[36,1.081,.524],white,BLOCK);
      b.box([0,9.208,s*12.934],[36,.621,1.409],white,BLOCK);
      b.box([s*17.73,9.208,0],[1.35,.619,26.3],limestone,BLOCK);
      for(let i=-10;i<=10;i++)b.box([1.764*i,7.136,s*12.94],[.347,3.84,.347],white,BLOCK);
      for(let i=-7;i<=7;i++)b.box([17.743*s,7.136,i*1.76],[.343,3.84,.343],white,BLOCK);
    }
    for(let i=0;i<5;i++)b.box([0,5.62+i*.268,0],[17-i*1.07,.27,20-i*1.07],white,BLOCK);
    b.box([0,11.434,-.975],[10.61,10.07,12.28],white,WALL);
    b.box([0,12.355,4.967],[14.12,12.1,3.634],0xffedcd,BLOCK);
    for(let i=0;i<3;i++)b.box([0,18.16+i*.281,5.081],[14.338+i*.277,.261,3.77+i*.341],i===1?0xab7838:0xffe6c6,BLOCK);
    b.box([0,11.37,6.85],[4.521,8.37,.154],0x543329,BEAM);
    b.box([0,11,6.983],[3.319,7.618,.17],0xbc8546,BEAM);
    for(let i=-9;i<=9;i++)b.box([i*.737,19.237,6.52],[.134,.959,.128],0xddac58,BEAM);
    for(let c of [-1,1])b.box([c*2.44,11.71,7.07],[.472,8.817,.346],0xe0b05a,BLOCK);
  });
}
function garden(b,rand){
  for(let s of [-1,1]){
    b.box([63,.49,-25+s*4.97],[27.73,.941,.661],ashlar,BLOCK);
    for(let i=0;i<7;i++){
      let z=-25+s*(6.85+rand()*1.97+(s<0&&i>=5?3.07:0));
      olive(b,51.25+4.71*i,z,1.06+rand()*.65,rand,true);
    }
    b.box([79.63,.65,-25+s*6.54],[.58,1.232,9.72],limestone,WALL);
  }
  for(let i=0;i<24;i++)olive(b,51+rand()*36,rand()<.5?-40-rand()*12:-12+rand()*15,.72+.7*rand(),rand,false);
  b.box([77,.177,-25],[14.3,.331,10.04],0x7e7849,LEAF);
  olive(b,79.7,-23.48,1.912,rand,true);
  for(let i=0;i<20;i++){
    let a=rand()*tau,d=rand()*1.84;
    b.ball([77.22+d*cos(a),.507,-23.94+d*sin(a)],[.55,.29,.514],tint(0xccaf89,.74+.21*rand()),BLOCK,8,5);
  }
  for(let i=0;i<530;i++){
    let x=48+rand()*46,z=-25+(rand()<.5?-1:1)*(2.57+rand()*15);
    let r=.185+rand()*.47;
    b.ball([x,.129,z],[r,.174+rand()*.287,r*.79],pick(rand,[0x777e42,0x697044,0x778451,0x969462,0x6c7147]),LEAF,6,4);
  }
}
function hills(b,rand){
  for(let j=0;j<5;j++){
    const r=96+19*j,c=[0x868456,0x92905f,0x7a8171,0x86838c,0x707592][j];
    const heights=[];
    for(let i=0;i<=245;i++){
      const a=i/245*tau;
      heights.push(3+j*2.7+4.1*sin(6*a+j)+1.96*sin(17*a+j*.61)+1.05*cos(29*a+j)+rand()*.847);
    }
    heights[245]=heights[0];
    b.grid(245,5,c,HILL,(u,v,i)=>[(r-23*(1-v))*sin(tau*u),mix(-5,heights[i],v),(r-23*(1-v))*cos(tau*u),.85+.22*v+.032*cos(23*u)]);
  }
}
export function buildTown(parent,mat){
  const rand=rnd(291284);
  function block(fn,layer=2){
    let b=new Form();fn(b);let obj=b.mesh(parent,mat);obj.position.y=GROUND;obj.layers.set(layer);return obj;
  }
  const sky=block(b=>b.ball([0,0,0],224,0xcedace,SKY,39,22),3);
  block(b=>hills(b,rand),3);
  block(b=>{
    b.box([0,-.183,0],[246,.33,200],0xc39668,ROAD);
    b.box([65,-.164,-25],[41,.32,9.8],0xc6a074,ROAD);
    b.box([9,-.156,-26.223],[7.02,.318,22.26],0xe5c598,ROAD);
    b.box([24.11,-.167,-25],[27.99,.313,5.91],0xcaaa7e,ROAD);
    b.box([6,-.142,-37.4],[15,.314,10.37],0xd5b481,ROAD);
    fort(b);temple(b);upperRoom(b);
  });
  // Staggered insulae leave an open market street through the eastern gate.
  for(let j=0;j<12;j++){
    block(b=>{
      for(let i=0;i<10;i++){
        let x=i*10.64-59.7,z=j*10.4-70.5;
        if(x>-43&&x<3&&z<-40)continue;
        if(x>-10&&x<15&&z>-47&&z<19)continue;
        if(x>11&&z>-31.22&&z<-19.2)continue;
        if(x>36.9||z>47)continue;
        let h=4.31+rand()*4.688;
        const w=7.21+rand()*1.33,d=6.75+rand()*1.51;
        const fine=x>-25&&x<39&&z>-53&&z<20;
        house(b,x+rand()-.5,z+rand()-.5,w,d,h,rand,fine);
        if(x<-9&&rand()<.66)cypress(b,x+w*.53,z,4.83+rand()*4,rand);
        if(rand()<.21)palm(b,x-w*.45,z+d*.611,5.432+rand()*3.775,rand);
      }
    });
  }
  block(b=>{
    house(b,-4.664,-34.577,8.27,8.37,6.91,rand,true);
    house(b,-4.839,-23.822,8.63,7.867,4.781,rand,true);
    house(b,-4.191,-44.45,7.964,6.864,6.378,rand,true);
    house(b,5.91,-47.997,8.17,6.3,5.763,rand,true);
    palm(b,1.074,-38.06,6.78,rand);palm(b,16.3,-43.96,6.71,rand);
    cypress(b,1.09,-29.47,5.931,rand);cypress(b,-9.6,-20,7.39,rand);
    well(b);
    market(b,1.683,-22.61,pi*.5,rand,0);
    market(b,1.724,-28.277,pi*.5,rand,1);
    market(b,14.27,-32.58,-pi*.5,rand,2);
    market(b,14.15,-38.246,-pi*.5,rand,5);
    market(b,21.53,-31.885,0,rand,3);
    market(b,29.476,-31.933,0,rand,1);
    arch(b,9.147,0,-16.871,5.59,3.78,1.215,limestone,17);
    for(let s of [-1,1]){
      b.box([9.147+s*3.25,2.49,-16.877],[1,4.99,1.234],ashlar,BLOCK);
      pot(b,9+s*3.397,0,-18.19,1.44);
      lantern(b,9+s*2.443,3.312,-17.709);
    }
    for(let i=0;i<6;i++){
      let x=14.93+4.25*i;
      b.box([x,1.262,-20.47],[.359,2.63,.447],0xb28f65,BLOCK);
      b.box([x,2.736,-20.476],[.613,.237,.716],white,BLOCK);
      b.box([x,2.864,-20.47],[4.29,.136,.468],0x886141,BEAM);
      if(i%2===1)pot(b,x-.571,0,-21.04,1.787);
    }
  });
  block(b=>garden(b,rand));
  return sky;
}

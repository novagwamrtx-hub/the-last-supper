import {Form,pi,tau,sin,cos,sqrt,exp,abs,max,min,pow,mix,rnd,tint,paint,clamp,spline,SKIN,HAIR,INK} from './form.js';

// Hair length, beard length, hair, ochre, complexion, age, eyelid, brow,
// parted lips, iris direction, width, nose. All are in the same sculpt space.
const portraits=[
  [.06,.006,0x513020,0xa4764a,0xe9a475,.21,.76,.14,.006,.6,1.00,1.02],
  [.23,.12,0x9e5429,0xec9858,0xe6a075,.45,.96,.46,.022,.7,.95,1.07],
  [.02,.18,0xc0ad8e,0xffe6c1,0xe0a47c,.94,.86,.89,.014,.61,1.05,1.09],
  [.10,.063,0x301c19,0x77412a,0xb7784e,.45,.93,-.7,.008,.85,1.04,1.08],
  [.055,.131,0xb9ae9d,0xf6e2c6,0xe1a076,.9,.52,-.65,.017,.64,1.07,1.06],
  [.435,0,0x984f27,0xebaa65,0xf1ba8c,.05,.13,.53,.003,-.2,.96,.89],
  [.52,.112,0x68351f,0xb67646,0xe8a475,.23,.17,.13,.002,.11,.953,1.03],
  [.015,.071,0x532919,0xb56a37,0xf1ad70,.18,.99,.43,.024,-.75,.9,.99],
  [.238,.125,0x412b20,0xad875a,0xd39872,.71,.83,-.69,.019,-.79,1.086,1.12],
  [.17,0,0x986135,0xebaa62,0xf1b287,.085,.86,.57,.009,-.61,.934,.96],
  [.023,.005,0x482519,0x975132,0xe9a979,.25,.95,.58,.033,.81,.99,.97],
  [.23,.222,0x89502d,0xd19a62,0xdda17a,.73,.68,-.38,.011,.62,1.01,1.1],
  [.054,.149,0x74432c,0xbd8756,0xe7a277,.79,.91,.44,.026,-.77,1.058,1.05]
];
export const flesh=i=>portraits[i][4];
const G=(x,y)=>exp(-x*x-y*y);
const cap=(a,b,t)=>clamp((t-a)/(b-a));
export function portrait(id,sleeping=false){
  const [length,beard,hair,glint,skin,age,opening,brow,gap,look,width,nose]=portraits[id];
  const b=new Form(),rand=rnd(1321+id*1971);
  const lip=paint(skin,0x953828,.65),crease=paint(skin,0x743121,.66),root=tint(hair,.66);
  const old=age>.66, high=old&&(id===12||id===2||id===8);
  // Section through cranium, zygoma, cheek, jaw and chin.
  const rows=[
    [-.267,.026,.057,.118],[-.256,.064,.091,.100],[-.226,.095,.135,.064],
    [-.193,.128,.145,.041],[-.158,.148,.166,.024],[-.12,.161,.182,.008],
    [-.08,.177,.199,-.004],[-.045,.187,.209,-.009],[-.014,.182,.209,-.014],
    [.014,.181,.212,-.018],[.05,.187,.224,-.016],[.076,.19,.228,-.017],
    [.115,.193,.226,-.021],[.166,.19,.212,-.026],[.21,.171,.19,-.032],
    [.25,.133,.154,-.035],[.28,.074,.096,-.034],[.289,.008,.012,-.037]
  ];
  function surface(x,y,rx,r,z){
    if(rx==null){
      let j=0;while(j<rows.length-2&&rows[j+1][0]<y)j++;
      let a=rows[j],b=rows[j+1],f=cap(a[0],b[0],y);
      rx=mix(a[1],b[1],f);r=mix(a[2],b[2],f);z=mix(a[3],b[3],f);
    }
    const l=abs(x)/width,mid=clamp(l/rx);
    let front=z+r*sqrt(max(.0001,1-mid*mid));
    front+=.015*G((l-.106)/.058,(y+.057)/.045);
    front-=.025*G((l-.078)/.058,(y-.011)/.036);
    front+=.013*G((l-.074)/.068,(y-.054)/.031);
    front+=.018*G(l/.05,(y+.016)/.103);
    front+=.014*G(l/.077,(y+.143)/.046);
    front-=age*.009*G((l-.065+.52*(y+.157))/.018,(y+.129)/.052);
    front+=.005*G(l/.05,(y+.227)/.021);
    return front;
  }
  b.grid(52,rows.length-1,skin,SKIN,(u,v,i,j)=>{
    let [y,rx,r,z]=rows[j],a=tau*u,x=rx*width*sin(a),h=cos(a);
    let f=h>0?surface(x,y,rx,r,z):z+r*h;
    let eye=G((abs(x)-.082)/.061,y/.043),blush=G((abs(x)-.116)/.043,(y+.062)/.055);
    let col=paint(skin,0xbe5432,.26*blush+.31*eye+.09*G(x/.085,(y+.14)/.064));
    let value=.98-.21*eye-.10*G((abs(x)-.15)/.043,(y+.141)/.069)+.105*G(x/.11,(y-.111)/.073);
    return [x,y,f,value,col];
  },true);
  // Thin hooked bridge, plane of the nose, wings and nostrils.
  const profile=[[.069,.031,.003],[.034,.029,.015],[-.032,.029,.042],[-.079,.032,.068*nose],[-.096,.037,.071*nose],[-.109,.031,.057*nose],[-.118,.018,.021]];
  b.grid(12,profile.length-1,skin,SKIN,(u,v,i,j)=>{
    const [y,w,h]=profile[j],t=u*2-1,x=t*w;
    return [x,y,surface(x,y)+h*pow(max(0,1-t*t),.78)-.001,1.03-.19*v+.076*(1-abs(t)),paint(skin,0xba5933,.25*v)];
  });
  for(let s of [-1,1]){
    b.ball([s*.026,-.099,.209],[.021,.014,.021],paint(skin,0xba6641,.29),SKIN,10,7);
    b.ball([s*.026,-.109,.224],[.0115,.004,.009],0x623221,SKIN,8,4,[.38,s*.37,.1*s]);
    b.ball([s*.182*width,-.052,-.015],[.041,.079,.043],paint(skin,0xb65a36,.38),SKIN,12,8,[.12,0,-.17*s]);
    b.ball([s*.209*width,-.048,-.006],[.019,.048,.027],crease,SKIN,9,7,[0,0,-.2*s]);
    b.cord([[s*.194*width,-.096,.011,.006],[s*.213*width,-.065,.017,.009],[s*.221*width,.001,.006,.009],[s*.19*width,.017,-.008,.005]],skin,SKIN,6,9);
    // Upper lid hangs over a small almond. Clip the iris at both lids.
    const lowered=sleeping||id===5||id===6;
    const eyeX=t=>s*width*(lowered?.034+t*.096:.032+t*.094);
    const eyeY=t=>lowered
      ?-.005+.005*t-.009*sin(t*pi)
      :.0005+.006*t-.003*cos(t*tau)+.005*(1-opening);
    const irisT=.47+look*s*.172;
    function lid(t,h){
      const x=eyeX(t),arc=pow(max(0,sin(pi*t)),.87),y=eyeY(t)+(lowered?0:arc*(h-.41)*.0265*opening);
      return [x,y,surface(x,y)+.0045+.012*arc*(.84+.16*sin(h*pi))];
    }
    if(lowered){
      // The lowered lid covers the whole iris. Both lids share the same fold
      // and the same depth in the socket even when the head turns.
      b.grid(18,7,skin,SKIN,(u,h)=>{
        const t=s<0?1-u:u,r=sin(t*pi),x=eyeX(t),y=eyeY(t)+h*(.003+.039*r);
        const depth=.0045+.010*r;
        return [x,y,surface(x,y)+depth*(1-h*h)+.007*r*sin(pi*h)-.001,
          .92+.076*r-.11*h,paint(skin,crease,.22+.38*h)];
      });
    }else b.grid(14,4,0xf5dfc2,SKIN,(t,h)=>lid(t,h));
    if(!lowered){
      b.grid(12,6,0x523323,SKIN,(t,h)=>{
        let f=irisT+(t-.5)*.298,p=lid(f,.06+.94*h);
        let d=Math.hypot((t-.5)*2,(h-.51)*opening*1.72);
        return [p[0],p[1],p[2]+.0016,1,d>.99?tint(0xffe4bd,.91):d>.59?tint(0x563526,1):tint(0x261815,1)];
      });
      if(opening>.45){
        const p=lid(irisT-s*.04,.67);
        b.ball([p[0],p[1],p[2]+.0024],.0028,0xffefcf,INK,6,4);
      }
    }
    let top=[],bottom=[],arc=[],browpath=[];
    for(let i=0;i<7;i++){
      let t=i/6,r=sin(t*pi);
      top.push([...lid(t,1),.0015+(lowered?.0033:.0031)*r]);
      bottom.push([...lid(t,0),.0013+.0019*r]);
      let x=eyeX(t),y=eyeY(t)+(lowered?.005+.033*r:.008+.017*opening*r);
      arc.push([x,y,surface(x,y)+.005,.0004+.0018*r]);
      x=s*(.025+t*.121)*width;
      y=.045+.015*sin(pi*t)-.013*t+.022*brow*(1.1-1.6*t)+(lowered?0:.004*s*sin(2*id));
      browpath.push([x,y,surface(x,y)+.002,.0028+.009*pow(1-t,.56),.006]);
    }
    if(!lowered)b.cord(bottom,crease,SKIN,5,8);
    b.cord(top,0x4d291b,SKIN,6,10);
    b.cord(arc,paint(skin,crease,.63),SKIN,5,9);
    b.cord(browpath,paint(0x412519,hair,old?.61:.3),HAIR,7,10);
    if(age>.33){
      for(let j=0;j<2;j++){
        let marks=[];
        for(let i=0;i<=6;i++){
          let t=i/6,x=s*(.052+.087*t),y=-.022-.012*j-.009*sin(pi*t)+.017*t;
          marks.push([x,y,surface(x,y)+.001,.0002+(.0012+.00065*age)*sin(t*pi)]);
        }
        b.cord(marks,paint(skin,crease,age*.86),SKIN,5,7);
      }
    }
  }
  if(old){
    for(let j=0;j<3;j++){
      let marks=[];
      for(let i=0;i<=9;i++){
        let t=i/9,x=(t-.5)*.21,y=.087+.018*j+.004*sin(9*t+j);
        marks.push([x,y,surface(x,y)+.0005,.0001+.0018*sin(t*pi)]);
      }
      b.cord(marks,tint(skin,.81),SKIN,4,10);
    }
  }
  // The lips are two asymmetrical curved ribbons.
  for(let s of [0,-1,1]){
    b.grid(18,4,s===0?0x54211b:s===1?lip:paint(lip,skin,.3),SKIN,(u,v)=>{
      let t=u*2-1,x=t*.062,arc=1-t*t;
      let y=-.157+.002*t-.004*t*t-.002*cos(t*6);
      if(!s)y+=(v-.5)*gap*arc;
      else y+=s*(gap*.45+v*(s===1?.014-.004*cos(7*t):.017))*arc;
      const depth=.003+.011*arc*(s===0?.31:1-v*.77+.5*sin(v*pi));
      return [x,y,surface(x,y)+depth,.96-.11*abs(t)];
    });
  }

  // Mass of the hair, followed by separate tapering locks on the crown.
  function hairline(a){
    let h=cos(a);
    return mix(-.139-length*.3,.196-.015*age,cap(-.064,.82,h))-.041*pow(max(0,cos(a)),21)+(high?.097:0);
  }
  function scalp(a,v,offset=0){
    let t=mix(Math.asin(clamp((hairline(a)-.024)/.316,-.991,.99)),pi/2,v*.958);
    let e=cos(t)*(1+.026*sin(a*13+t*3));
    return [(.212*width+offset)*sin(a)*e,.023+(.306+offset)*sin(t),-.028+(.264+offset)*cos(a)*e];
  }
  b.grid(48,13,root,HAIR,(u,v)=>scalp(u*tau,v,.006),true);
  const long=length>.14;
  for(let s of [-1,1]){
    const count=long?18:15;
    for(let j=0;j<count;j++){
      const angle=(j+.26)*pi/count,flow=rand();
      const a=s*angle,dark=.72+.31*rand(),width=(.026+rand()*.024)*(high?.79:1);
      let path=[];
      for(let k=0;k<=7;k++){
        let t=k/7,v=.96-.96*t;
        let f=long?mix(.09,1,.48+abs(cos(angle))*.24):.49;
        const bend=long?-.46*sin(t*pi)*f:.25*sin((t+.26)*pi);
        let ang=a+s*bend+s*(.043*sin(t*tau*1.4+j)+.091*(j<3?1:0));
        if(long&&angle<1.37)ang+=s*(1-t)*(-angle*.59)+s*clamp((t-.49)*2)*max(0,.99-angle)*.96;
        if(high)ang+=s*.51*t*max(0,1-angle);
        const p=scalp(ang,v,.008);
        path.push([...p,k===0?.009:width*(.87+.22*sin(pi*t)),width*.67]);
      }
      let end=path[path.length-1],len=length*(.86+.25*flow);
      let isSide=angle>.7||long;
      if(isSide){
        const finalY=long?-.123-len:-.141-len*.38;
        const side=angle<1.36,z=side?.085-.22*(angle-.85):-.165+.065*cos(angle);
        let steps=long?9:4;
        for(let k=1;k<=steps;k++){
          let t=k/steps;
          let X=(side?.195+.023*flow:.205*sin(angle))+.019*sin(t*10+j*2)+(long?.038:0)*t;
          let Z=z+.034*cos(t*9+j*2)-.075*t;
          if(long&&angle<.41)Z+=.11*t;
          if(!long) {X=mix(X,end[0]*s*.92,.66);Z=mix(Z,end[2],.54)}
          path.push([mix(end[0],s*X,clamp(t*3)),mix(end[1],finalY,t),mix(end[2],Z,clamp(t*3)),width*(1-.86*t**3),width*.77*(1-.88*t**3)]);
        }
      }else{
        path.push([end[0]+s*.012,end[1]-.016,end[2]+.012,.003,.003]);
      }
      let col=tint(paint(hair,glint,.05+.25*flow+(id===8&&angle>1.3?.29:0)),dark);
      b.cord(path,col,HAIR,6,path.length+3,{fold:(a,v)=>1+.095*sin(4*a+v*6)});
      if(j%2===0||long){
        let fine=path.map(([x,y,z,r],i)=>[x+r*s*.46,y+r*.48,z+r*.56,i===0||i===path.length-1?.0003:.0027+rand()*.002]);
        b.cord(fine,paint(col,glint,.53),HAIR,3,path.length);
      }
    }
  }
  if([0,3,7,10].includes(id)){
    const height=id===7?.072:.045;
    for(let i=0;i<53;i++){
      const a=rand()*tau,t=.16+rand()*.73;
      const [x,y,z]=scalp(a,t,.036);
      const r=height*(.45+.56*rand());
      b.cord([[x-r,y,z,.011],[x,y+r*.73,z+.004,r*.61],[x+r*.72,y+.008,z+r*.48,r*.48],[x+.024,y-r*.55,z+r*.59,r*.33],[x,y-r*.38,z+r*.33,.002]],paint(hair,glint,rand()*.31),HAIR,5,7);
    }
  }
  if(!long&&!high){
    for(let j=-4;j<=4;j++){
      let x=j*.033,y=.194+rand()*.034,z=.197-x*x*2.7;
      b.cord([[x-.035,y+.028,z-.009,.027],[x,y,z,.033],[x+.037,y-.038,z+.017,.022],[x+.021,y-.051,z+.019,.003]],paint(hair,glint,rand()*.4),HAIR,8,10);
    }
  }
  if(beard>.01){
    // Slender curled beard locks fan out from the jaw. Keep the mouth clear.
    for(let j=-15;j<=15;j++){
      let t=j/15,a=abs(t),s=Math.sign(t),x=t*.177;
      const start=-.189+.123*pow(a,1.5)+rand()*.019;
      let l=beard*(.78+.32*rand()),w=.018+.009*rand(),z=surface(x,start)-.007;
      let end=-.235-l+.046*a+.052*a*a;
      if(id===8)end+=.062*a;
      let path=[
        [x,start+.014,z-.007,.007],
        [x,start,z+.006,w*.72],
        [x*.964,mix(start,end,.39),mix(z,.173-.09*a*a,.52)+.014,w*1.34],
        [x*.75+.009*s,mix(start,end,.71),.17-.048*a*a+.012*cos(j),w],
        [x*.56+.009*s,end,.154-.044*a*a+rand()*.017,.003]
      ];
      b.cord(path,tint(paint(hair,glint,rand()*.31),.83+rand()*.28),HAIR,5,8);
      if(j%3===0)b.cord(path.map(([x,y,z,r])=>[x,y,z+r*.93,.0021]),paint(hair,glint,.5),HAIR,3,6);
    }
    for(let s of [-1,1])for(let i=0;i<4;i++){
      let k=.006*i;
      b.cord([[s*.003,-.126,.223,.003],[s*.026,-.128-k*.46,.224,.009],[s*.064,-.15-k*.51,.198,.012],[s*.085,-.178-k,.175,.011],[s*.097,-.203-k,.149,.003]],paint(hair,glint,.32*rand()),HAIR,7,11);
    }
  }
  return b;
}

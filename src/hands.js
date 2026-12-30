import {Form,abs,sin,cos,pi,tint,paint,SKIN,METAL,WOOD,CLOTH} from './form.js';
import {flesh} from './portraits.js';

// Coordinates run from the carpus up the fingers. Local +Z is the palm.
export function hand(id,side,gesture){
  let b=new Form(),s=-side,c=flesh(id),nail=paint(c,0xffdac0,.49);
  const closed=gesture==='purse'||gesture==='knife',point=gesture==='point',spread=gesture==='spread';
  const skin=tint(c,.995);
  b.loft([[-.10,.061,.049],[-.016,.063,.046],[.022,.071,.047],[.076,.089,.047],[.143,.092,.04],[.18,.079,.031],[.19,.011,.014]],skin,SKIN,14,
    (p,a,v)=>[p[0],p[1]-.016*abs(p[0]/.09)*v,p[2]+.01*v+(p[0]/.09)**2*.012,p[3]]);
  b.ball([s*.048,.077,.034],[.048,.081,.029],c,SKIN,10,7,[0,.1,-s*.42]);
  const lengths=[.186,.204,.188,.146];
  for(let i=0;i<4;i++){
    let x=s*(.064-i*.042),y=.151-.008*abs(i-1),z=.003+.012*abs(i-1);
    let r=.022-i*.00105,L=lengths[i];
    let bend=closed?2.54:point&&i?2.32:gesture==='rest'?.32:gesture==='cup'?.82:gesture==='clasp'?.93:gesture==='chest'?.26:.24;
    bend+=.108*i+.124*sin(i*3+id);
    let fan=(1.34-i)*s*(spread?.157:point?.064:closed?.008:.085)+.032*sin(id+i*.7);
    let path=[[x,y-.031,z,r*.97],[x,y,z,r*1.065]];
    for(let j=0;j<3;j++){
      const a=bend*[closed?.23:.123,.652,1.04][j]-.112;
      const d=L*[.43,.317,.253][j];
      x+=sin(fan)*d;y+=cos(fan)*cos(a)*d;z+=sin(a)*d;
      path.push([x,y,z,r*[.98,.846,.703][j]]);
      if(j===2){
        b.ball([x,y,z],[r*.71,r*.85,r*.686],c,SKIN,8,5,[a,0,-fan]);
        b.ball([x,y-.009*cos(a)+.012*sin(a),z-.009*sin(a)-.012*cos(a)],[r*.54,r*.75,.0032],nail,SKIN,7,4,[a,0,-fan]);
      }
    }
    b.cord(path,c,SKIN,8,10);
    const base=path[1];
    b.cord([[s*(.026-.017*i),-.005,-.037,.001],[s*(.037-.023*i),.071,-.042,.0027],[base[0],base[1]-.009,-.023,.001]],tint(c,1.014),SKIN,5,5);
  }
  let thumb=closed?
    [[s*.044,.044,.024,.044],[s*.079,.091,.063,.037],[s*.081,.147,.106,.031],[s*.031,.182,.128,.023]]:
    [[s*.043,.042,.016,.045],[s*.083,.079,.046,.039],[s*(spread?.144:.119),.122,.067,.028],[s*(spread?.177:.137),.174,.081,.022]];
  b.cord(thumb,c,SKIN,10,12);b.ball(thumb[3],.022,c,SKIN,8,6);
  if(gesture==='knife'){
    b.at([0,.202,.085],[0,.02,1.52],()=>{
      b.line([0,-.17,0],[0,.172,0],.025,0x552c1a,WOOD,12);
      b.ball([0,-.162,0],.034,0xecc17b,METAL);
      b.ball([0,.133,0],[.056,.017,.041],0xcea362,METAL);
      b.loft([[.134,.028,.012],[.275,.038,.009],[.431,.034,.007,-.009],[.509,.002,.003,-.036]],0xdbded7,METAL,9);
    });
  }
  if(gesture==='purse'){
    b.at([0,.19,.11],[0,0,.05],()=>{
      b.loft([[-.337,.018],[-.318,.078,.073],[-.271,.112,.085],[-.194,.102,.069],[-.109,.061,.043],[-.037,.025,.023],[.072,.022,.021],[.129,.085,.044],[.173,.096,.051]],0x875024,CLOTH,30,(p,a,t)=>{
        let f=1+(.064+.12*t)*sin(a*7+2*t);
        return [p[0]*f,p[1]+.015*sin(5*a)*t,p[2]*f,.91+.11*sin(7*a+t)];
      });
      b.line([0,-.088,0],[0,-.055,0],.047,0xd4a657,CLOTH,12);
      b.loft([[.129,.072,.054],[.176,.083,.045],[.211,.064,.03],[.217,.007,.012]],0xdab886,CLOTH,20,(p,a,v)=>[p[0],p[1]+.014*sin(a*5),p[2],.91+.1*sin(a*5)]);
    });
  }
  return b;
}

import {plus,lerp,vec,rotation,basis} from './form.js';
export const names=['Bartholomew','James the Less','Andrew','Judas','Peter','John','Jesus','Thomas','James the Greater','Philip','Matthew','Thaddeus','Simon'];
// Coordinates of the final silhouettes in a 1280 by 640 study. Reproject
// each landmark at its own depth, maintaining the vanishing point at (640,276).
export const fromStudy=([x,y,z])=>[(x-640)*.01*(1-z/9.25),(276-y)*.01*(1-z/9.25),z];
const down=[0,-1,.19],front=[0,.03,1],up=[0,1,.21];
const arm=(elbow,wrist,forward,palm,shape)=>({elbow,wrist,forward,palm,shape});
const robes=[
  [0x638197,0x325635,-1],[0x9f4b39,0x84472e,1],[0xaf793d,0x315644,-1],
  [0x537b95,0x214737,1],[0x4a587b,0xa56a42,-1],[0x777e47,0x9a4933,1],
  [0xb44e37,0x3e608a,1],[0x355d5e,0x935335,-1],[0x788b51,0x476238,-1],
  [0x527f84,0xa46531,1],[0x426ba5,0x425f8b,1],[0x954328,0x613925,-1],[0xb5b6a1,0xb65046,1]
];
export const cloth=i=>robes[i];
// Head (position, pitch, yaw, roll), top of the breastbone and two arms.
// Elbows are authored independently so that the gestures interleave in depth.
const final=[
 [[151,268,-.13,.08,.91,-.21],[104,304,-.30,.76,-.28],
  arm([48,385,.33],[63,420,1.03],[.57,-.19,1],down,'spread'),
  arm([150,380,-.36],[172,405,.47],[.97,-.16,.52],down,'rest')],
 [[218,281,-.76,.04,.86,-.11],[196,318,-.86,.42,-.07],
  arm([175,387,-.32],[168,403,.56],[1,-.17,.52],down,'rest'),
  arm([279,301,-1.03],[314,300,-.64],[1,-.17,.19],down,'rest')],
 [[262,277,-.2,.03,.77,.081],[257,321,-.2,.14,.06],
  arm([200,395,.07],[222,363,.57],[.11,1,.051],front,'spread'),
  arm([292,390,-.082],[285,359,.31],[-.086,1,.054],front,'spread')],
 [[372,315,.12,-.16,.94,.23],[381,350,.04,.33,.13],
  arm([348,410,.79],[382,410,1.04],[.32,.97,0],[.12,.04,-1],'purse'),
  arm([437,389,.16],[466,407,.67],[1,-.17,.32],down,'rest')],
 [[403,289,-.59,.13,.95,-.22],[367,328,-.79,.49,-.29],
  arm([298,367,-.12],[319,407,.64],[-.19,.92,.09],[0,.01,1],'knife'),
  arm([407,349,-.50],[427,334,-.15],[.983,.12,.06],down,'point')],
 [[451,292,-.342,.23,-.55,.492],[480,331,-.34,-.39,.33],
  arm([439,385,-.17],[484,407,.65],[.95,.077,.47],[.04,.39,1],'clasp'),
  arm([533,386,.11],[523,404,.72],[-.98,.046,.09],[.04,-.83,-.67],'clasp')],
 [[645,279,-.08,.21,.279,-.247],[642,327,-.28,.018,.002],
  arm([579,383,.13],[561,407,.84],[-.79,-.23,.86],down,'spread'),
  arm([709,378,.24],[717,405,.98],[.67,-.32,.86],up,'spread')],
 [[754,278,-1.0,.019,-1.07,.26],[767,325,-1.08,-.43,.17],
  arm([746,361,-.62],[721,311,-.286],[-.18,1,-.022],[.63,0,.8],'point'),
  arm([823,382,-1.1],[820,405,-.788],[.82,-.1,.12],down,'rest')],
 [[784,293,-.064,.194,-.44,-.13],[784,332,-.11,-.13,-.04],
  arm([728,349,-.044],[706,330,.249],[-.55,.93,.013],[.81,.58,.84],'spread'),
  arm([843,380,.1],[847,402,.815],[.79,.537,.273],front,'spread')],
 [[838,257,-.714,.169,-.76,.39],[870,302,-.76,-.58,.242],
  arm([814,348,-.354],[830,318,-.093],[.98,.29,.025],down,'chest'),
  arm([918,351,-.21],[882,324,.11],[-.89,.43,.042],[0,0,-1],'chest')],
 [[1031,278,-.182,.091,1.07,-.113],[1003,316,-.255,.295,-.11],
  arm([938,339,.048],[888,348,.43],[-1,.11,.08],up,'spread'),
  arm([1057,376,.273],[998,369,.522],[-1,.22,.33],up,'cup')],
 [[1119,287,-.633,.025,.79,-.22],[1089,325,-.52,.539,-.24],
  arm([1079,382,.02],[1084,409,.701],[-.79,-.08,.34],up,'spread'),
  arm([1138,386,.095],[1105,363,.395],[-.7,.823,.055],front,'point')],
 [[1195,292,-.09,.11,-.928,.012],[1210,329,-.14,-.94,.04],
  arm([1178,389,-.207],[1120,370,.26],[-.977,-.031,.15],up,'spread'),
  arm([1220,394,.625],[1166,378,.759],[-1,.08,.173],up,'cup')]
];
// A seat, a neutral head and the furthest extent of the response.
// The painting is between these extremes, so a gesture can be rewound.
const seats=[
 [90,285,-.33,1.28,179,308,.58],[191,301,-.79,.32,193,248,1.20],
 [259,296,-.22,.42,300,256,-.11],[337,273,.012,.27,335,342,1.16],
 [443,271,-.87,-.08,429,240,.41],[511,290,-.31,.53,430,330,-.99],
 [645,279,-.08,.26,645,279,.26],[736,315,-1.13,-.12,723,247,-.57],
 [808,302,-.04,-.97,760,253,-1.15],[897,306,-.73,-.17,815,228,-.78],
 [1005,298,-.23,-.76,1061,302,.45],[1102,301,-.684,-.68,1143,270,-.04],
 [1202,312,-.11,-.27,1163,261,-1.29]
];
export function pose(id,stage){
  if(id===6)stage=0;
  let [h,m,...arms]=final[id];
  const [x,y,z,look,ex,ey,yaw]=seats[id];
  const end=stage>0,still=stage===0;
  const pelvis=fromStudy([x,451,Math.min(-.46,z-.25)]);
  const head=fromStudy(still?h:end?[ex,ey,h[2]+.025]:[x,y,z]);
  const angles=still?h.slice(3):end?[h[3]*.71-.18,yaw,h[5]*1.21+.15*Math.sin(id*4)]:[.21+Math.sin(id)*.102,look,.036*Math.cos(id)];
  angles[1]+=Math.atan2(-head[0],9.25-head[2])*.87;
  const chest=fromStudy(still?m:end?[m[0]+(ex-h[0])*.65,m[1]+(ey-h[1])*.69,m[2]]:[x,y+43,z-.23]);
  chest[1]=head[1]-(id===6?.33:.31);
  chest[0]+=(head[0]-chest[0])*.42;
  chest[2]=head[2]-.127;
  const turn=still?m[3]:end?m[3]+(yaw-h[4])*.41:look*.44;
  const lean=still?m[4]:end?m[4]*1.26:0;
  const q=rotation(.014,turn,lean*.71);
  const limbs=arms.map((a,j)=>{
    let side=j*2-1;
    let shoulder=plus(chest,vec([side*.368,-.17,-.026]).applyQuaternion(q).toArray());
    let elbow=fromStudy(a.elbow),wrist=fromStudy(a.wrist),dir=a.forward,palm=a.palm;
    if(!still&&!end){
      let raised=id===4&&j===0||id===3&&j===0;
      let ex=side*(.425+(id===12?-.067:.008));
      elbow=plus(chest,vec([ex,-.625,.197]).applyQuaternion(q).toArray());
      wrist=plus(chest,[side*.301,-.677,.82]);
      wrist[1]=Math.max(-1.153,wrist[1]);
      if(raised){wrist[1]=-.989;wrist[0]+=.074*side}
      dir=raised?[side*.32,.71,.56]:[-side*.65,-.25,.81];
      palm=raised?a.palm:down;
      if(id===7||id===4){elbow[2]-=.16;wrist[2]-=.165}
      if(id===7&&j===1){wrist[2]-=.51;dir=[.9,-.22,.04]}
    }else if(end){
      elbow=plus(elbow,[(ex-h[0])*.003,-.05+.153*Math.cos(id*3+j),.065]);
      wrist=plus(wrist,[.24*Math.sin(id*2+j*4),.28+.18*Math.cos(2.5*id+j),.068]);
      dir=plus(dir,[.27*side,.31,.16]);
      if(id===7&&j===1){wrist[2]-=.26;dir=[.84,-.14,.11]}
    }
    return {shoulder,elbow,wrist,angle:basis(dir,palm),shape:a.shape};
  });
  return {head,angle:rotation(...angles),pelvis,chest,q,limbs};
}
